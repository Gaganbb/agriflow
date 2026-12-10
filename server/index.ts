import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { dbInMemory } from './dbInMemory.js';
import { QueueEngine } from './services/queueEngine.js';
import { SlotEngine, type IvrSessionState } from './services/slotEngine.js';
import { SimulationEngine } from './services/simulationEngine.js';
import { GovernmentIntegrationAdapter } from './services/governmentAdapters.js';
import {
  loadDotEnv,
  getTwilioSpeechConfig,
  buildTwimlGatherResponse,
  buildTwimlHangupResponse,
  dispatchSms,
  getTelephonyStatus,
} from './services/telephonyService.js';

loadDotEnv();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const PORT = Number(process.env.PORT) || 5000;

export interface OperatorQueueItem {
  token: string;
  farmer: string;
  crop: string;
  qtl: number;
  stage: string;
  wait: string;
  status: string;
  channel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  callerPhone?: string;
  centreId?: string;
  recommendedDeparture?: string;
  createdAt?: string;
}

export interface LiveCallRecord {
  callSid: string;
  callerPhone: string;
  provider: string;
  step: string;
  language: string;
  crop?: string;
  quantityQtl?: number;
  transportMode?: string;
  tokenNumber?: string;
  callStatus: string;
  updatedAt: string;
}

const operatorQueue: OperatorQueueItem[] = [
  { token: 'A124', farmer: 'Ramesh Gowda', crop: 'Wheat', qtl: 35.0, stage: 'QUALITY', wait: '14 min', status: 'WAITING', channel: 'APP', centreId: 'c7' },
  { token: 'A121', farmer: 'Basavaraj Patil', crop: 'Wheat', qtl: 18.0, stage: 'AUTHENTICATION', wait: '8 min', status: 'VERIFIED', channel: 'APP', centreId: 'c7' },
  { token: 'A122', farmer: 'Chennappa Y', crop: 'Organic Soy', qtl: 25.0, stage: 'WEIGHMENT', wait: '22 min', status: 'PROCESSING', channel: 'CALL_IVR', centreId: 'c7' },
  { token: 'A123', farmer: 'Siddappa K', crop: 'Wheat', qtl: 10.0, stage: 'WEIGHMENT', wait: '5 min', status: 'PROCESSING', channel: 'APP', centreId: 'c7' },
];

const liveCallLogs = new Map<string, LiveCallRecord>();

// SSE Realtime Event Stream
let sseClients: Array<{ id: number; res: express.Response }> = [];

function broadcastRealtimeUpdate(type: string, payload: unknown) {
  const data = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  sseClients.forEach((client) => {
    try {
      client.res.write(`data: ${data}\n\n`);
    } catch {
      // ignore client errors
    }
  });
}

// Healthcheck endpoint for Railway / Render / uptime monitors
app.get('/api/health', (_req, res) => {
  return res.json({ ok: true, service: 'agriflow-api', timestamp: new Date().toISOString() });
});

// SSE Endpoint
app.get('/api/realtime/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const clientId = Date.now() + Math.floor(Math.random() * 1000);
  const newClient = { id: clientId, res };
  sseClients.push(newClient);

  res.write(
    `data: ${JSON.stringify({
      type: 'CONNECTED',
      payload: {
        telephony: getTelephonyStatus(),
        activeCalls: Array.from(liveCallLogs.values()).slice(0, 10),
        queueLength: operatorQueue.length,
      },
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  const keepAlive = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(keepAlive);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// AUTH ENDPOINTS
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = dbInMemory.users.find((u) => u.email === email);
  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const farmer = dbInMemory.farmers.find((f) => f.userId === user.id);
  return res.json({
    token: `mock-jwt-token-${user.id}`,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, farmerId: farmer?.id },
  });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role, phone } = req.body;
  const existing = dbInMemory.users.find((u) => u.email === email);
  if (existing) return res.status(400).json({ error: 'User already exists' });

  const newUser = { id: `u_${Date.now()}`, email, passwordHash: password, name, role: role || 'FARMER', phone: phone || '+91 98000 11111' };
  dbInMemory.users.push(newUser);

  let farmerObj;
  if (role === 'FARMER' || !role) {
    farmerObj = { id: `f_${Date.now()}`, userId: newUser.id, farmerRefId: `FAR-REF-${Math.floor(10000 + Math.random() * 90000)}`, village: 'Kembhavi', district: 'Yadgir', state: 'Karnataka', bankRefId: 'BANK-REF-9012' };
    dbInMemory.farmers.push(farmerObj);
  }

  return res.json({
    token: `mock-jwt-token-${newUser.id}`,
    user: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role, farmerId: farmerObj?.id },
  });
});

// FARMER ENDPOINTS
app.get('/api/farmers/me', (req, res) => {
  const farmer = dbInMemory.farmers[0];
  const user = dbInMemory.users.find((u) => u.id === farmer.userId);
  return res.json({ ...farmer, user, bookings: dbInMemory.bookings });
});

app.get('/api/farmers/me/bookings', (req, res) => {
  return res.json(dbInMemory.bookings);
});

// CENTRES ENDPOINTS
app.get('/api/centres', (req, res) => {
  return res.json(dbInMemory.centres);
});

app.get('/api/centres/:id', (req, res) => {
  const centre = dbInMemory.centres.find((c) => c.id === req.params.id || c.code === req.params.id);
  if (!centre) return res.status(404).json({ error: 'Centre not found' });
  const resources = dbInMemory.resources.filter((r) => r.centreId === centre.id);
  const slots = dbInMemory.slots.filter((s) => s.centreId === centre.id);
  return res.json({ ...centre, resources, slots });
});

app.get('/api/centres/:id/queue', (req, res) => {
  const centre = dbInMemory.centres.find((c) => c.id === req.params.id || c.code === req.params.id);
  const resources = dbInMemory.resources.filter((r) => r.centreId === (centre?.id || 'c7'));

  const stageCounts: Record<string, { queueCount: number; workloadUnits: number }> = {
    AUTHENTICATION: { queueCount: 4, workloadUnits: 6 },
    QUALITY: { queueCount: 31, workloadUnits: 46.5 },
    WEIGHMENT: { queueCount: 4, workloadUnits: 8 },
    DOCUMENTATION: { queueCount: 8, workloadUnits: 12 },
    LOADING: { queueCount: 2, workloadUnits: 3 },
  };

  const bottleneckAnalysis = QueueEngine.analyzeCentreStages(stageCounts, resources);

  return res.json({
    centreId: centre?.id || 'c7',
    totalWaiting: 46,
    queue: dbInMemory.bookings,
    bottleneckAnalysis,
  });
});

// IVR Active Sessions Store
const ivrSessions = new Map<string, IvrSessionState>();

function upsertQueueItemFromBooking(booking: {
  tokenNumber: string;
  crop: string;
  expectedQuantity: number;
  centreId: string;
  bookingChannel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  callerPhone?: string;
  recommendedDepartureTime: string;
  createdAt: string;
}): OperatorQueueItem {
  const existingIdx = operatorQueue.findIndex((q) => q.token === booking.tokenNumber);
  const item: OperatorQueueItem = {
    token: booking.tokenNumber,
    farmer: booking.callerPhone
      ? `Phone Caller (${booking.callerPhone})`
      : `Farmer (${booking.tokenNumber})`,
    crop: booking.crop,
    qtl: booking.expectedQuantity,
    stage: 'AUTHENTICATION',
    wait: '0 min',
    status: booking.bookingChannel === 'CALL_IVR' ? 'PHONE_BOOKED' : 'BOOKED',
    channel: booking.bookingChannel || 'APP',
    callerPhone: booking.callerPhone,
    centreId: booking.centreId,
    recommendedDeparture: booking.recommendedDepartureTime,
    createdAt: booking.createdAt,
  };

  if (existingIdx >= 0) {
    operatorQueue[existingIdx] = item;
  } else {
    operatorQueue.unshift(item);
  }
  return item;
}

async function finalizeIvrBooking(session: IvrSessionState, providerLabel: string) {
  const slot =
    dbInMemory.slots.find((s) => s.id === session.selectedSlotId) ||
    dbInMemory.slots[2] ||
    dbInMemory.slots[0];
  const qtl = session.quantityQtl || 35;
  const mode = session.transportMode || 'bike';
  const travelTime = QueueEngine.calculateTravelTimeMinutes(18, mode);
  const recommendedDep = QueueEngine.calculateDepartureTime(`${slot.startTime} AM`, travelTime);

  const callBooking = {
    id: `b_${Date.now()}`,
    tokenNumber: session.tokenNumber!,
    farmerId: 'f1',
    centreId: session.centreId || 'c7',
    slotId: slot.id,
    crop: session.crop || 'Wheat',
    expectedQuantity: qtl,
    workloadUnits: QueueEngine.calculateWorkloadUnits(qtl),
    status: 'BOOKED',
    qrCode: `AGRIFLOW-TOKEN-${session.tokenNumber}`,
    travelMode: mode,
    estimatedTravelTimeMinutes: travelTime,
    recommendedDepartureTime: recommendedDep,
    createdAt: new Date().toISOString(),
    bookingChannel: 'CALL_IVR' as const,
    language: session.language,
    callerPhone: session.callerPhone,
    slotWindow: `${slot.startTime} – ${slot.endTime}`,
  };

  dbInMemory.bookings.push(callBooking);
  slot.bookedCapacityQtl += qtl;
  slot.bookedFarmers += 1;

  const queueItem = upsertQueueItemFromBooking(callBooking);

  const smsBody = `[AGRI-FLOW ${providerLabel}] Token ${session.tokenNumber} Confirmed! Crop: ${callBooking.crop} (${qtl} qtl), Slot: ${slot.startTime}-${slot.endTime}. Leave home by ${recommendedDep}.`;
  const smsResult = await dispatchSms(session.callerPhone, smsBody);

  const ivrLog = GovernmentIntegrationAdapter.simulateIVRQuery(
    session.callerPhone,
    session.tokenNumber!,
    operatorQueue.length,
    travelTime,
    recommendedDep
  );

  broadcastRealtimeUpdate('BOOKING_CREATED', callBooking);
  broadcastRealtimeUpdate('QUEUE_UPDATED', { queue: operatorQueue, item: queueItem });
  broadcastRealtimeUpdate('SMS_SENT', smsResult.log);
  broadcastRealtimeUpdate('IVR_LOGGED', ivrLog);

  return { callBooking, queueItem, smsResult, ivrLog };
}

function recordCallState(
  callSid: string,
  session: IvrSessionState,
  provider: string,
  callStatus: string
): LiveCallRecord {
  const record: LiveCallRecord = {
    callSid,
    callerPhone: session.callerPhone,
    provider,
    step: session.step,
    language: session.language,
    crop: session.crop,
    quantityQtl: session.quantityQtl,
    transportMode: session.transportMode,
    tokenNumber: session.tokenNumber,
    callStatus,
    updatedAt: new Date().toISOString(),
  };
  liveCallLogs.set(callSid, record);
  return record;
}

// OPERATOR QUEUE ENDPOINTS
app.get('/api/operator/queue', (_req, res) => {
  return res.json(operatorQueue);
});

app.post('/api/operator/queue/:token/advance', (req, res) => {
  const token = req.params.token.trim().toUpperCase();
  const { stage, status, farmer, crop, qtl } = req.body as {
    stage?: string;
    status?: string;
    farmer?: string;
    crop?: string;
    qtl?: number;
  };

  const existing = operatorQueue.find((q) => q.token.toUpperCase() === token);
  if (existing) {
    if (stage) existing.stage = stage;
    if (status) existing.status = status;
    broadcastRealtimeUpdate('QUEUE_UPDATED', { queue: operatorQueue, item: existing });
    return res.json(existing);
  }

  const created: OperatorQueueItem = {
    token,
    farmer: farmer || `Farmer (${token})`,
    crop: crop || 'Wheat',
    qtl: qtl ?? 25.0,
    stage: stage || 'QUALITY',
    wait: '0 min',
    status: status || 'CHECKED_IN',
    channel: 'OPERATOR_DESK',
    centreId: 'c7',
    createdAt: new Date().toISOString(),
  };
  operatorQueue.unshift(created);
  broadcastRealtimeUpdate('QUEUE_UPDATED', { queue: operatorQueue, item: created });
  return res.json(created);
});

// BOOKING ENDPOINTS
app.post('/api/bookings', async (req, res) => {
  const { farmerId, centreId, slotId, crop, expectedQuantity, travelMode, channel, language, phone, distanceKm } = req.body;
  const slot =
    dbInMemory.slots.find((s) => s.id.toLowerCase() === String(slotId || '').toLowerCase()) ||
    dbInMemory.slots[0];
  const qtl = parseFloat(expectedQuantity || '35');
  const mode = travelMode || 'bike';
  const dist = parseFloat(distanceKm || '18');

  const capacityCheck = SlotEngine.evaluateSlotCapacity(slot, dbInMemory.slots, qtl, mode, qtl <= 15);
  if (!capacityCheck.isAvailable) {
    return res.status(400).json({ error: 'Slot capacity exceeded', capacityCheck });
  }

  const tokenNumber = `A${Math.floor(150 + Math.random() * 850)}`;
  const workloadUnits = QueueEngine.calculateWorkloadUnits(qtl);
  const travelTime = QueueEngine.calculateTravelTimeMinutes(dist, mode);
  const recommendedDep = QueueEngine.calculateDepartureTime(`${slot.startTime} AM`, travelTime);
  const recipientPhone = phone || '+91 98765 43210';

  const newBooking = {
    id: `b_${Date.now()}`,
    tokenNumber,
    farmerId: farmerId || 'f1',
    centreId: centreId || 'c7',
    slotId: slot.id,
    crop: crop || 'Wheat',
    expectedQuantity: qtl,
    workloadUnits,
    status: 'BOOKED',
    qrCode: `AGRIFLOW-TOKEN-${tokenNumber}`,
    travelMode: mode,
    estimatedTravelTimeMinutes: travelTime,
    recommendedDepartureTime: recommendedDep,
    createdAt: new Date().toISOString(),
    bookingChannel: (channel as 'APP' | 'CALL_IVR' | 'OPERATOR_DESK') || 'APP',
    language: (language as 'kn' | 'en' | 'hi') || 'kn',
    callerPhone: recipientPhone,
    slotWindow: `${slot.startTime} – ${slot.endTime}`,
  };

  dbInMemory.bookings.push(newBooking);
  slot.bookedCapacityQtl += qtl;
  slot.bookedFarmers += 1;

  const queueItem = upsertQueueItemFromBooking(newBooking);

  const smsResult = await dispatchSms(
    recipientPhone,
    `Booking Confirmed (${channel || 'APP'})! Token ${tokenNumber}. Window: ${slot.startTime}-${slot.endTime}. Recommended departure: ${recommendedDep}.`
  );

  if (channel === 'CALL_IVR') {
    const ivrLog = GovernmentIntegrationAdapter.simulateIVRQuery(
      recipientPhone,
      tokenNumber,
      operatorQueue.length,
      travelTime,
      recommendedDep
    );
    broadcastRealtimeUpdate('IVR_LOGGED', ivrLog);
  }

  broadcastRealtimeUpdate('BOOKING_CREATED', newBooking);
  broadcastRealtimeUpdate('QUEUE_UPDATED', { queue: operatorQueue, item: queueItem });
  broadcastRealtimeUpdate('SMS_SENT', smsResult.log);
  return res.json(newBooking);
});

// IVR CALL BOOKING ENDPOINTS (In-App Simulator)
app.post('/api/bookings/call/session', (req, res) => {
  const { callerPhone, centreId } = req.body;
  const phone = callerPhone || '+91 98765 43210';
  const session = SlotEngine.startIvrSession(phone, centreId || 'c7');
  ivrSessions.set(session.sessionId, session);
  const callRecord = recordCallState(session.sessionId, session, 'WEB_SIMULATOR', 'in-progress');
  broadcastRealtimeUpdate('CALL_STARTED', callRecord);
  return res.json(session);
});

app.post('/api/bookings/call/step', async (req, res) => {
  const { sessionId, inputKey } = req.body;
  const session = ivrSessions.get(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Call session expired or invalid' });
  }

  const updatedSession = SlotEngine.processIvrStep(session, inputKey?.toString() || '1', dbInMemory.slots);
  ivrSessions.set(sessionId, updatedSession);

  if (updatedSession.step === 'COMPLETED' && updatedSession.tokenNumber) {
    const { callBooking } = await finalizeIvrBooking(updatedSession, 'IVR Toll-Free 1800');
    const callRecord = recordCallState(sessionId, updatedSession, 'WEB_SIMULATOR', 'completed');
    broadcastRealtimeUpdate('CALL_STEP', callRecord);
    return res.json({ session: updatedSession, booking: callBooking });
  }

  const callRecord = recordCallState(sessionId, updatedSession, 'WEB_SIMULATOR', 'in-progress');
  broadcastRealtimeUpdate('CALL_STEP', callRecord);
  return res.json({ session: updatedSession });
});

// REAL-WORLD TELEPHONY WEBHOOKS (Twilio Voice TwiML + Generic Exotel/SIP)
app.get('/api/telephony/status', (_req, res) => {
  return res.json({
    ...getTelephonyStatus(),
    activeCallsCount: Array.from(liveCallLogs.values()).filter((c) => c.callStatus === 'in-progress').length,
    recentCalls: Array.from(liveCallLogs.values()).slice(0, 10),
  });
});

app.get('/api/telephony/calls', (_req, res) => {
  return res.json(Array.from(liveCallLogs.values()));
});

app.post('/api/telephony/sms/test', async (req, res) => {
  const { to, message } = req.body as { to?: string; message?: string };
  const target = to?.trim() || process.env.TWILIO_PHONE_NUMBER || '+919141445421';
  const body = message?.trim() || 'AGRI-FLOW Test SMS: Twilio SMS gateway is connected.';
  const result = await dispatchSms(target, body);
  broadcastRealtimeUpdate('SMS_SENT', result.log);
  return res.json(result);
});

app.all('/api/telephony/twilio/voice', async (req, res) => {
  const params = { ...req.query, ...req.body } as Record<string, string | undefined>;
  const callSid = params.CallSid || `twilio_${Date.now()}`;
  const isOutbound = params.Direction?.startsWith('outbound');
  const callerPhone = (isOutbound ? params.To : params.From) || params.From || params.To || '+91 98765 43210';
  const digits = params.Digits?.trim();
  const centreId = params.centreId || 'c7';

  const baseUrl = process.env.PUBLIC_BASE_URL ? process.env.PUBLIC_BASE_URL.replace(/\/$/, '') : '';
  const actionUrl = `${baseUrl}/api/telephony/twilio/voice?centreId=${encodeURIComponent(centreId)}`;

  let session = ivrSessions.get(callSid);
  if (!session) {
    session = SlotEngine.startIvrSession(callerPhone, centreId);
    ivrSessions.set(callSid, session);
    const callRecord = recordCallState(callSid, session, 'TWILIO_VOICE', 'in-progress');
    broadcastRealtimeUpdate('CALL_STARTED', callRecord);

    const speech = getTwilioSpeechConfig(session);
    res.type('text/xml');
    return res.send(buildTwimlGatherResponse({ ...speech, actionUrl }));
  }

  if (!digits) {
    const speech = getTwilioSpeechConfig(session);
    res.type('text/xml');
    return res.send(buildTwimlGatherResponse({ ...speech, actionUrl }));
  }

  const updatedSession = SlotEngine.processIvrStep(session, digits, dbInMemory.slots);
  ivrSessions.set(callSid, updatedSession);

  if (updatedSession.step === 'COMPLETED' && updatedSession.tokenNumber) {
    await finalizeIvrBooking(updatedSession, 'TWILIO_VOICE');
    const callRecord = recordCallState(callSid, updatedSession, 'TWILIO_VOICE', 'completed');
    broadcastRealtimeUpdate('CALL_STEP', callRecord);
    ivrSessions.delete(callSid);

    const speech = getTwilioSpeechConfig(updatedSession);
    res.type('text/xml');
    return res.send(buildTwimlHangupResponse(speech));
  }

  const callRecord = recordCallState(callSid, updatedSession, 'TWILIO_VOICE', 'in-progress');
  broadcastRealtimeUpdate('CALL_STEP', callRecord);

  const speech = getTwilioSpeechConfig(updatedSession);
  res.type('text/xml');
  return res.send(buildTwimlGatherResponse({ ...speech, actionUrl }));
});

app.post('/api/telephony/twilio/status', (req, res) => {
  const { CallSid, CallStatus, From } = req.body as Record<string, string | undefined>;
  if (CallSid) {
    const existing = liveCallLogs.get(CallSid);
    const updated: LiveCallRecord = existing
      ? { ...existing, callStatus: CallStatus || existing.callStatus, updatedAt: new Date().toISOString() }
      : {
          callSid: CallSid,
          callerPhone: From || 'Unknown',
          provider: 'TWILIO_VOICE',
          step: 'LANGUAGE',
          language: 'en',
          callStatus: CallStatus || 'completed',
          updatedAt: new Date().toISOString(),
        };
    liveCallLogs.set(CallSid, updated);
    broadcastRealtimeUpdate('CALL_STATUS', updated);
    if (CallStatus && ['completed', 'failed', 'busy', 'no-answer', 'canceled'].includes(CallStatus)) {
      ivrSessions.delete(CallSid);
    }
  }
  return res.status(204).send();
});

app.all('/api/telephony/webhook/step', async (req, res) => {
  const params = { ...req.query, ...req.body } as Record<string, string | undefined>;
  const callSid = params.CallSid || params.callSid || `call_${Date.now()}`;
  const callerPhone = params.From || params.from || '+91 98765 43210';
  const digits = (params.Digits || params.digits || '').trim();
  const centreId = params.centreId || 'c7';

  let session = ivrSessions.get(callSid);
  if (!session || !digits) {
    session = SlotEngine.startIvrSession(callerPhone, centreId);
    ivrSessions.set(callSid, session);
    const callRecord = recordCallState(callSid, session, 'TELEPHONY_WEBHOOK', 'in-progress');
    broadcastRealtimeUpdate('CALL_STARTED', callRecord);
    return res.json({ callSid, session, completed: false });
  }

  const updatedSession = SlotEngine.processIvrStep(session, digits, dbInMemory.slots);
  ivrSessions.set(callSid, updatedSession);

  if (updatedSession.step === 'COMPLETED' && updatedSession.tokenNumber) {
    const result = await finalizeIvrBooking(updatedSession, 'TELEPHONY_WEBHOOK');
    const callRecord = recordCallState(callSid, updatedSession, 'TELEPHONY_WEBHOOK', 'completed');
    broadcastRealtimeUpdate('CALL_STEP', callRecord);
    ivrSessions.delete(callSid);
    return res.json({ callSid, session: updatedSession, completed: true, booking: result.callBooking, sms: result.smsResult });
  }

  const callRecord = recordCallState(callSid, updatedSession, 'TELEPHONY_WEBHOOK', 'in-progress');
  broadcastRealtimeUpdate('CALL_STEP', callRecord);
  return res.json({ callSid, session: updatedSession, completed: false });
});

// SIMULATION & DEMO CONTROLS
app.post('/api/simulation/run', (req, res) => {
  const { centreId, inspectorsChange, scalesChange, operatorsChange, farmerArrivalShiftCount } = req.body;
  const result = SimulationEngine.runWhatIfSimulation(
    48,
    85.0,
    { inspectors: 1, scales: 4, operators: 4 },
    {
      centreId: centreId || 'c7',
      inspectorsChange: parseInt(inspectorsChange) || 0,
      scalesChange: parseInt(scalesChange) || 0,
      operatorsChange: parseInt(operatorsChange) || 0,
      farmerArrivalShiftCount: parseInt(farmerArrivalShiftCount) || 0,
    }
  );
  return res.json(result);
});

// MOCK GOVERNMENT API LOGS
app.get('/api/government/sms-logs', (req, res) => {
  return res.json(GovernmentIntegrationAdapter.getSmsLogs());
});

app.get('/api/government/ivr-logs', (req, res) => {
  return res.json(GovernmentIntegrationAdapter.getIvrLogs());
});

// Serve built Vite frontend in production (when dist/ exists)
const distDir = path.resolve(process.cwd(), 'dist');
const distIndex = path.join(distDir, 'index.html');
if (fs.existsSync(distIndex)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(distIndex);
    }
    return next();
  });
}

app.listen(PORT, () => {
  console.log(`🚀 AGRI-FLOW API Server running on http://localhost:${PORT}`);
});
