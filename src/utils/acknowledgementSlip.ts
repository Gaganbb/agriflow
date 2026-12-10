import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QRCodeSVG } from 'qrcode.react';

export interface AcknowledgementData {
  tokenNumber: string;
  centreName: string;
  crop: string;
  quantity: number | string;
  slotTime: string;
  recommendedDeparture: string;
  travelMode: string;
  channel: 'APP' | 'CALL_IVR';
  phone?: string;
  issuedAt?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateQrMarkup(value: string, size: number): string {
  return renderToStaticMarkup(
    React.createElement(QRCodeSVG, {
      value,
      size,
      level: 'H',
      bgColor: '#ffffff',
      fgColor: '#0f172a',
    })
  );
}

function loadSvgAsImage(svgMarkup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function downloadBookingAcknowledgement(data: AcknowledgementData): Promise<void> {
  const width = 900;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const issuedAt =
    data.issuedAt ||
    new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  const receiptId = `AF-ACK-${data.tokenNumber}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const qrPayload = `AGRIFLOW-TOKEN-${data.tokenNumber}`;

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Outer card
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 24);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header band
  ctx.fillStyle = '#064e3b';
  drawRoundedRect(ctx, 36, 36, width - 72, 148, 24);
  ctx.fill();
  ctx.fillRect(36, 140, width - 72, 44);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('AGRI-FLOW', 72, 98);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('OFFICIAL PROCUREMENT SLOT ACKNOWLEDGEMENT', 72, 134);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 15px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(receiptId, width - 72, 98);
  ctx.fillStyle = '#d1fae5';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Issued: ${issuedAt}`, width - 72, 134);
  ctx.textAlign = 'left';

  // Token + QR Banner
  ctx.fillStyle = '#ecfdf5';
  drawRoundedRect(ctx, 68, 214, width - 136, 250, 18);
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#047857';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('CONFIRMED PROCUREMENT TOKEN', 100, 260);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 72px monospace';
  ctx.fillText(data.tokenNumber, 100, 342);

  ctx.fillStyle = '#065f46';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Booked via ${data.channel === 'CALL_IVR' ? 'Toll-Free Voice Helpline (IVR)' : 'AgriFlow Portal'}`,
    100,
    388
  );

  ctx.fillStyle = '#475569';
  ctx.font = '15px system-ui, -apple-system, sans-serif';
  ctx.fillText('Show this QR code at the Procurement Centre gate upon arrival.', 100, 424);

  // QR Box
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, width - 294, 236, 200, 206, 14);
  ctx.fill();
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 2;
  ctx.stroke();

  try {
    const qrSvg = generateQrMarkup(qrPayload, 168);
    const qrImg = await loadSvgAsImage(qrSvg);
    ctx.drawImage(qrImg, width - 278, 248, 168, 168);
  } catch {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(qrPayload, width - 272, 340);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(qrPayload, width - 194, 434);
  ctx.textAlign = 'left';

  // Details Grid
  const rows: Array<[string, string]> = [
    ['Procurement Centre', data.centreName],
    ['Produce & Quantity', `${data.crop} — ${data.quantity} Quintals`],
    ['Target Slot Window', data.slotTime],
    ['Recommended Home Departure', data.recommendedDeparture],
    ['Transport Mode', data.travelMode.toUpperCase()],
    ['Registered Mobile', data.phone || 'Registered Farmer Profile'],
  ];

  let y = 504;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, 68, y, width - 136, 70, 12);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '600 14px monospace';
    ctx.fillText(label.toUpperCase(), 92, y + 27);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 21px system-ui, -apple-system, sans-serif';
    ctx.fillText(value, 92, y + 54);
    y += 82;
  }

  // Advisory Footer Box
  ctx.fillStyle = '#fffbeb';
  drawRoundedRect(ctx, 68, y + 8, width - 136, 78, 14);
  ctx.fill();
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('IMPORTANT ARRIVAL ADVISORY', 92, y + 36);
  ctx.font = '15px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Please start from home around ${data.recommendedDeparture} to avoid yard congestion and waiting.`,
    92,
    y + 62
  );

  const link = document.createElement('a');
  link.download = `AgriFlow-Acknowledgement-${data.tokenNumber}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function printBookingAcknowledgement(data: AcknowledgementData): void {
  const issuedAt =
    data.issuedAt ||
    new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  const qrPayload = `AGRIFLOW-TOKEN-${data.tokenNumber}`;
  const qrSvg = generateQrMarkup(qrPayload, 140);

  const win = window.open('', '_blank', 'width=760,height=900');
  if (!win) return;

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>AgriFlow Slot Acknowledgement - ${escapeHtml(data.tokenNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 32px; color: #0f172a; background: #fff; }
    .card { max-width: 680px; margin: 0 auto; border: 2px solid #cbd5e1; border-radius: 16px; overflow: hidden; }
    .hdr { background: #064e3b; color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; }
    .hdr h1 { margin: 0; font-size: 24px; letter-spacing: 0.5px; }
    .hdr p { margin: 4px 0 0; font-size: 12px; color: #a7f3d0; font-weight: 600; }
    .banner { margin: 24px; padding: 20px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .tok { font-size: 48px; font-weight: 900; font-family: monospace; margin: 6px 0; }
    .qr { background: #fff; padding: 10px; border: 2px solid #059669; border-radius: 10px; text-align: center; }
    .qr span { display: block; font-size: 10px; font-family: monospace; font-weight: 700; margin-top: 4px; }
    .grid { margin: 0 24px 24px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .cell { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; background: #f8fafc; }
    .lbl { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700; font-family: monospace; }
    .val { font-size: 15px; font-weight: 700; margin-top: 4px; }
    .note { margin: 0 24px 24px; padding: 14px; background: #fffbeb; border: 1px solid #fcd34d; border-radius: 10px; font-size: 13px; color: #92400e; }
    @media print { body { padding: 0; } .card { border: 1px solid #94a3b8; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="hdr">
      <div>
        <h1>AGRI-FLOW</h1>
        <p>OFFICIAL PROCUREMENT SLOT ACKNOWLEDGEMENT</p>
      </div>
      <div style="text-align:right;font-size:12px;">
        <div style="font-family:monospace;font-weight:700;">TOKEN ${escapeHtml(data.tokenNumber)}</div>
        <div style="color:#d1fae5;margin-top:4px;">Issued: ${escapeHtml(issuedAt)}</div>
      </div>
    </div>
    <div class="banner">
      <div>
        <div class="lbl" style="color:#047857;">Confirmed Token</div>
        <div class="tok">${escapeHtml(data.tokenNumber)}</div>
        <div style="font-size:13px;color:#065f46;font-weight:600;">
          Booked via ${data.channel === 'CALL_IVR' ? 'Toll-Free Voice Helpline' : 'AgriFlow Portal'}
        </div>
      </div>
      <div class="qr">
        ${qrSvg}
        <span>${escapeHtml(qrPayload)}</span>
      </div>
    </div>
    <div class="grid">
      <div class="cell"><div class="lbl">Procurement Centre</div><div class="val">${escapeHtml(data.centreName)}</div></div>
      <div class="cell"><div class="lbl">Produce & Quantity</div><div class="val">${escapeHtml(data.crop)} — ${escapeHtml(String(data.quantity))} qtl</div></div>
      <div class="cell"><div class="lbl">Slot Window</div><div class="val">${escapeHtml(data.slotTime)}</div></div>
      <div class="cell"><div class="lbl">Recommended Departure</div><div class="val">${escapeHtml(data.recommendedDeparture)}</div></div>
      <div class="cell"><div class="lbl">Transport Mode</div><div class="val">${escapeHtml(data.travelMode.toUpperCase())}</div></div>
      <div class="cell"><div class="lbl">Registered Mobile</div><div class="val">${escapeHtml(data.phone || 'Registered Farmer Profile')}</div></div>
    </div>
    <div class="note">
      <strong>Arrival Advisory:</strong> Leave home around <strong>${escapeHtml(data.recommendedDeparture)}</strong> and present this QR acknowledgement at the centre entrance.
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}
