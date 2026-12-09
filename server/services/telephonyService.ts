import fs from 'node:fs';
import path from 'node:path';
import type { IvrSessionState } from './slotEngine.js';
import { GovernmentIntegrationAdapter, type MockSMSLog } from './governmentAdapters.js';

export function loadDotEnv(): void {
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore .env load errors so server always starts
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizePhoneE164(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return digits;
  if (digits.length === 10) return `+91${digits}`;
  return `+${digits}`;
}

export function getTwilioSpeechConfig(session: IvrSessionState): {
  language: string;
  voice?: string;
  text: string;
} {
  if (session.step === 'LANGUAGE') {
    return {
      language: 'en-IN',
      text: session.phoneticPrompt || session.spokenPrompt,
    };
  }

  if (session.language === 'hi') {
    return {
      language: 'hi-IN',
      text: session.spokenPrompt,
    };
  }

  if (session.language === 'kn') {
    if (process.env.TWILIO_KANNADA_VOICE === 'google') {
      return {
        language: 'kn-IN',
        voice: 'Google.kn-IN-Standard-A',
        text: session.spokenPrompt,
      };
    }
    return {
      language: 'en-IN',
      text: session.phoneticPrompt || session.spokenPrompt,
    };
  }

  return {
    language: 'en-IN',
    text: session.spokenPrompt,
  };
}

export function buildTwimlGatherResponse(opts: {
  text: string;
  language: string;
  voice?: string;
  actionUrl: string;
  numDigits?: number;
}): string {
  const voiceAttr = opts.voice ? ` voice="${escapeXml(opts.voice)}"` : '';
  const numDigits = opts.numDigits ?? 1;
  const safeAction = escapeXml(opts.actionUrl);
  const safeText = escapeXml(opts.text);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `  <Gather input="dtmf" numDigits="${numDigits}" timeout="10" action="${safeAction}" method="POST">`,
    `    <Say language="${escapeXml(opts.language)}"${voiceAttr}>${safeText}</Say>`,
    '  </Gather>',
    '  <Say language="en-IN">We did not receive any input. Please try again.</Say>',
    `  <Redirect method="POST">${safeAction}</Redirect>`,
    '</Response>',
  ].join('\n');
}

export function buildTwimlHangupResponse(opts: {
  text: string;
  language: string;
  voice?: string;
}): string {
  const voiceAttr = opts.voice ? ` voice="${escapeXml(opts.voice)}"` : '';
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Response>',
    `  <Say language="${escapeXml(opts.language)}"${voiceAttr}>${escapeXml(opts.text)}</Say>`,
    '  <Hangup/>',
    '</Response>',
  ].join('\n');
}

export function isTwilioConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  );
}

export function getTelephonyStatus() {
  const configured = isTwilioConfigured();
  const rawPhone = process.env.TWILIO_PHONE_NUMBER || '';
  const maskedPhone = rawPhone
    ? `${rawPhone.slice(0, 4)}****${rawPhone.slice(-4)}`
    : null;

  return {
    configured,
    provider: configured ? 'TWILIO' : 'MOCK_FALLBACK',
    phoneNumber: rawPhone || null,
    maskedPhone,
    publicBaseUrl: process.env.PUBLIC_BASE_URL || null,
    webhookPath: '/api/telephony/twilio/voice',
    statusCallbackPath: '/api/telephony/twilio/status',
    genericWebhookPath: '/api/telephony/webhook/step',
  };
}

async function postTwilioMessage(
  sid: string,
  token: string,
  from: string,
  to: string,
  bodyText: string
): Promise<{ ok: true; sid?: string } | { ok: false; error: string }> {
  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
  const body = new URLSearchParams({ To: to, From: from, Body: bodyText });
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    }
  );

  const data = (await response.json()) as { sid?: string; message?: string };
  if (!response.ok) {
    return { ok: false, error: data?.message || `Twilio SMS HTTP ${response.status}` };
  }
  return { ok: true, sid: data.sid };
}

export async function dispatchSms(
  toPhone: string,
  message: string
): Promise<{
  deliveredVia: 'TWILIO' | 'MOCK_ADAPTER';
  externalSid?: string;
  usedTemplate?: string;
  error?: string;
  log: MockSMSLog;
}> {
  const log = GovernmentIntegrationAdapter.sendMockSMS(toPhone, message);
  log.deliveredVia = 'MOCK_ADAPTER';

  if (!isTwilioConfigured()) {
    log.deliveryError = 'Twilio credentials not configured in .env';
    return { deliveredVia: 'MOCK_ADAPTER', error: log.deliveryError, log };
  }

  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const from = process.env.TWILIO_PHONE_NUMBER!;
  const to = normalizePhoneE164(toPhone);

  if (!to) {
    log.status = 'FAILED';
    log.deliveryError = 'Invalid destination phone';
    return { deliveredVia: 'MOCK_ADAPTER', error: log.deliveryError, log };
  }

  const configuredTemplate = process.env.TWILIO_SMS_TEMPLATE?.trim();
  const initialBody = configuredTemplate || message;

  try {
    let result = await postTwilioMessage(sid, token, from, to, initialBody);
    let usedTemplate = configuredTemplate || undefined;

    if (!result.ok && !configuredTemplate && result.error.includes('predefined SMS templates')) {
      usedTemplate = 'sms_order_confirmation';
      result = await postTwilioMessage(sid, token, from, to, usedTemplate);
    }

    if (!result.ok) {
      console.warn(`[SMS] Twilio rejected SMS to ${to}: ${result.error}`);
      log.status = 'FAILED';
      log.deliveryError = result.error;
      return {
        deliveredVia: 'MOCK_ADAPTER',
        error: result.error,
        log,
      };
    }

    log.deliveredVia = 'TWILIO';
    log.externalSid = result.sid;
    log.status = 'SENT';
    console.info(
      `[SMS] Sent via Twilio (${result.sid})${usedTemplate ? ` [template: ${usedTemplate}]` : ''} to ${to}`
    );
    return { deliveredVia: 'TWILIO', externalSid: result.sid, usedTemplate, log };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Twilio SMS request failed';
    console.warn(`[SMS] Twilio request error for ${to}: ${errMsg}`);
    log.status = 'FAILED';
    log.deliveryError = errMsg;
    return {
      deliveredVia: 'MOCK_ADAPTER',
      error: errMsg,
      log,
    };
  }
}
