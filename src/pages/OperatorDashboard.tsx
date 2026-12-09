import React, { useState, useRef, useEffect, useCallback } from 'react';
import { UserCheck, ShieldCheck, Scale, QrCode, Wifi, WifiOff, Camera, CheckCircle2, AlertCircle, X, PhoneCall } from 'lucide-react';
import jsQR from 'jsqr';
import {
  useAgriFlowRealtime,
  type LiveCallPayload,
  type QueueRowPayload,
  type RealtimeBookingPayload,
} from '../hooks/useAgriFlowRealtime';
import { apiUrl } from '../config/api';

interface QueueRow {
  token: string;
  farmer: string;
  crop: string;
  qtl: number;
  stage: string;
  wait: string;
  status: string;
  channel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  callerPhone?: string;
}

interface OperatorDashboardProps {
  centreCode?: string;
  centreName?: string;
  totalFarmersToday?: number;
  waitingCount?: number;
  avgWaitMinutes?: number;
  throughputRate?: string;
}

export const OperatorDashboard: React.FC<OperatorDashboardProps> = ({
  centreCode = 'CENTRE-07',
  centreName = 'Kembhavi Procurement Centre',
  totalFarmersToday = 62,
  waitingCount = 46,
  avgWaitMinutes = 38,
  throughputRate = '7.8 / hr',
}) => {
  const [isOffline, setIsOffline] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);
  const [selectedBooking, setSelectedBooking] = useState<QueueRow | null>(null);
  const [activeModal, setActiveModal] = useState<'QUALITY' | 'WEIGH' | 'QR_SCAN' | null>(null);

  const [qrInput, setQrInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [highlightedToken, setHighlightedToken] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
    booking?: QueueRow;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const [moisture, setMoisture] = useState('12.5');
  const [foreignMatter, setForeignMatter] = useState('1.2');
  const [damagedGrains, setDamagedGrains] = useState('1.5');

  const [grossWeight, setGrossWeight] = useState('42.5');
  const [tareWeight, setTareWeight] = useState('7.5');

  const [queue, setQueue] = useState<QueueRow[]>([
    { token: 'A124', farmer: 'Ramesh Gowda', crop: 'Wheat', qtl: 35.0, stage: 'QUALITY', wait: '14 min', status: 'WAITING', channel: 'APP' },
    { token: 'A121', farmer: 'Basavaraj Patil', crop: 'Wheat', qtl: 18.0, stage: 'AUTHENTICATION', wait: '8 min', status: 'VERIFIED', channel: 'APP' },
    { token: 'A122', farmer: 'Chennappa Y', crop: 'Organic Soy', qtl: 25.0, stage: 'WEIGHMENT', wait: '22 min', status: 'PROCESSING', channel: 'CALL_IVR' },
    { token: 'A123', farmer: 'Siddappa K', crop: 'Wheat', qtl: 10.0, stage: 'WEIGHMENT', wait: '5 min', status: 'PROCESSING', channel: 'APP' },
  ]);
  const [activePhoneCall, setActivePhoneCall] = useState<LiveCallPayload | null>(null);
  const [recentPhoneToast, setRecentPhoneToast] = useState<string | null>(null);

  const syncQueueStageToServer = useCallback(
    async (row: QueueRow) => {
      if (isOffline) return;
      try {
        await fetch(apiUrl(`/api/operator/queue/${encodeURIComponent(row.token)}/advance`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stage: row.stage,
            status: row.status,
            farmer: row.farmer,
            crop: row.crop,
            qtl: row.qtl,
          }),
        });
      } catch {
        // Keep local optimistic update if backend is unreachable
      }
    },
    [isOffline]
  );

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/operator/queue'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data: QueueRowPayload[] | null) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setQueue(data);
        }
      })
      .catch(() => {
        // Keep default seed queue if server is offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { connectionStatus } = useAgriFlowRealtime((event) => {
    if (event.type === 'CALL_STARTED' || event.type === 'CALL_STEP' || event.type === 'CALL_STATUS') {
      const call = event.payload as LiveCallPayload;
      if (call.callStatus === 'in-progress') {
        setActivePhoneCall(call);
      } else {
        setActivePhoneCall((prev) => (prev?.callSid === call.callSid ? call : prev));
      }
    } else if (event.type === 'QUEUE_UPDATED') {
      const data = event.payload as { queue?: QueueRowPayload[]; item?: QueueRowPayload };
      if (Array.isArray(data.queue) && data.queue.length > 0 && !isOffline) {
        setQueue(data.queue);
      }
      if (data.item) {
        setHighlightedToken(data.item.token);
      }
    } else if (event.type === 'BOOKING_CREATED') {
      const booking = event.payload as RealtimeBookingPayload;
      setHighlightedToken(booking.tokenNumber);
      if (booking.bookingChannel === 'CALL_IVR') {
        setRecentPhoneToast(
          `Live Phone Call Booking: Token ${booking.tokenNumber} (${booking.crop}, ${booking.expectedQuantity} qtl) from ${booking.callerPhone || 'Phone Caller'}`
        );
      }
    }
  });

  const stopCameraTracks = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopCameraTracks();
    setCameraActive(false);
  }, [stopCameraTracks]);

  useEffect(() => {
    return () => stopCameraTracks();
  }, [stopCameraTracks]);

  const processScannedToken = useCallback(
    (rawValue: string) => {
      const cleaned = rawValue.trim().toUpperCase().replace(/^AGRIFLOW-TOKEN-/, '');
      if (!cleaned) {
        setScanResult({ type: 'error', message: 'Please enter or scan a valid Farmer Token QR code.' });
        return;
      }

      stopCamera();
      setQrInput(cleaned);
      setHighlightedToken(cleaned);

      const existing = queue.find((item) => item.token.toUpperCase() === cleaned);
      if (existing) {
        if (existing.stage === 'AUTHENTICATION') {
          const updatedRow: QueueRow = { ...existing, stage: 'QUALITY', status: 'VERIFIED' };
          setQueue((prev) => prev.map((q) => (q.token === existing.token ? updatedRow : q)));
          if (isOffline) setPendingSync((p) => p + 1);
          void syncQueueStageToServer(updatedRow);
          setSelectedBooking(updatedRow);
          setScanResult({
            type: 'success',
            message: `Token ${existing.token} (${existing.farmer}) authenticated via QR and moved to QUALITY stage.`,
            booking: updatedRow,
          });
        } else {
          setSelectedBooking(existing);
          setScanResult({
            type: 'success',
            message: `Verified Token ${existing.token} — ${existing.farmer} (${existing.crop}, ${existing.qtl} qtl) at ${existing.stage} stage.`,
            booking: existing,
          });
        }
        return;
      }

      const newArrival: QueueRow = {
        token: cleaned,
        farmer: `Farmer (${cleaned})`,
        crop: 'Wheat',
        qtl: 25.0,
        stage: 'QUALITY',
        wait: '0 min',
        status: 'CHECKED_IN',
        channel: 'OPERATOR_DESK',
      };
      setQueue((prev) => [newArrival, ...prev]);
      if (isOffline) setPendingSync((p) => p + 1);
      void syncQueueStageToServer(newArrival);
      setSelectedBooking(newArrival);
      setScanResult({
        type: 'info',
        message: `New Token ${cleaned} scanned & checked in! Added to station queue at QUALITY stage.`,
        booking: newArrival,
      });
    },
    [queue, isOffline, stopCamera, syncQueueStageToServer]
  );

  const startCameraScanner = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Use manual entry or quick-scan below.');
      return;
    }
    try {
      stopCameraTracks();
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError('Camera permission denied or no camera detected. Enter token ID manually or pick a demo token below.');
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (!cameraActive || activeModal !== 'QR_SCAN') return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) return;

    video.srcObject = stream;
    void video.play().catch(() => {});

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const intervalId = window.setInterval(() => {
      if (!videoRef.current || videoRef.current.readyState < 2 || !ctx) return;
      const w = videoRef.current.videoWidth;
      const h = videoRef.current.videoHeight;
      if (!w || !h) return;

      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(videoRef.current, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'attemptBoth' });
      if (decoded?.data) {
        processScannedToken(decoded.data);
      }
    }, 200);

    scanTimerRef.current = intervalId;
    return () => {
      window.clearInterval(intervalId);
      if (scanTimerRef.current === intervalId) {
        scanTimerRef.current = null;
      }
    };
  }, [cameraActive, activeModal, processScannedToken]);

  const handleOpenQrModal = () => {
    setQrInput('');
    setScanResult(null);
    setCameraError(null);
    setActiveModal('QR_SCAN');
  };

  const handleVerifyAuth = (row: QueueRow) => {
    const updated = { ...row, stage: 'QUALITY', status: 'VERIFIED' };
    setQueue((prev) =>
      prev.map((q) => (q.token === row.token ? updated : q))
    );
    if (isOffline) setPendingSync((p) => p + 1);
    void syncQueueStageToServer(updated);
  };

  const handleCompleteQuality = () => {
    if (selectedBooking) {
      const updated = { ...selectedBooking, stage: 'WEIGHMENT', status: 'QUALITY_CHECK' };
      setQueue((prev) =>
        prev.map((q) => (q.token === selectedBooking.token ? updated : q))
      );
      if (isOffline) setPendingSync((p) => p + 1);
      void syncQueueStageToServer(updated);
      setActiveModal(null);
    }
  };

  const handleCompleteWeighment = () => {
    if (selectedBooking) {
      const updated = { ...selectedBooking, stage: 'DOCUMENTATION', status: 'COMPLETED' };
      setQueue((prev) =>
        prev.map((q) => (q.token === selectedBooking.token ? updated : q))
      );
      if (isOffline) setPendingSync((p) => p + 1);
      void syncQueueStageToServer(updated);
      setActiveModal(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-emerald-950/60 p-4 rounded-2xl border border-emerald-800/60">
        <div>
          <h2 className="text-base font-bold text-white font-mono flex items-center gap-2">
            {centreName.toUpperCase()} ({centreCode})
            <span className="text-xs bg-emerald-900 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded font-sans">
              OPERATOR CONSOLE
            </span>
          </h2>
          <p className="text-xs text-emerald-300/80">Live station processing, quality grading, and digital scale synchronization</p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold border ${
              connectionStatus === 'LIVE'
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                : 'bg-slate-900 text-slate-400 border-slate-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connectionStatus === 'LIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            {connectionStatus === 'LIVE' ? 'REALTIME TELEPHONY SYNC' : 'LOCAL MODE'}
          </span>

          <button
            onClick={() => setIsOffline(!isOffline)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              isOffline ? 'bg-amber-950 text-amber-300 border-amber-700' : 'bg-emerald-950 text-emerald-300 border-emerald-800'
            }`}
          >
            {isOffline ? <WifiOff className="w-3.5 h-3.5 text-amber-400" /> : <Wifi className="w-3.5 h-3.5 text-emerald-400" />}
            {isOffline ? 'OFFLINE MODE (LOCAL DB)' : 'ONLINE'}
          </button>

          {isOffline && pendingSync > 0 && (
            <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950 px-2.5 py-1 rounded-lg border border-amber-800">
              Pending Sync: {pendingSync}
            </span>
          )}
        </div>
      </div>

      {activePhoneCall && activePhoneCall.callStatus === 'in-progress' && (
        <div className="bg-amber-950/70 border border-amber-500/70 rounded-xl p-3 text-xs text-amber-100 flex items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5">
            <PhoneCall className="w-4 h-4 text-amber-400 animate-bounce shrink-0" />
            <span>
              <strong>LIVE PHONE CALL IN PROGRESS:</strong> Caller{' '}
              <span className="font-mono text-white">{activePhoneCall.callerPhone}</span> • Step:{' '}
              <span className="font-mono text-amber-300">{activePhoneCall.step}</span>
              {activePhoneCall.crop ? ` • Crop: ${activePhoneCall.crop}` : ''}
              {activePhoneCall.quantityQtl ? ` (${activePhoneCall.quantityQtl} qtl)` : ''}
            </span>
          </div>
          <span className="text-[10px] font-mono bg-amber-900 px-2 py-0.5 rounded border border-amber-600 text-amber-200 shrink-0">
            {activePhoneCall.provider}
          </span>
        </div>
      )}

      {recentPhoneToast && (
        <div className="bg-emerald-950/80 border border-emerald-500 rounded-xl p-3 text-xs text-emerald-100 flex items-center justify-between gap-3 shadow-lg">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {recentPhoneToast}
          </span>
          <button
            type="button"
            onClick={() => setRecentPhoneToast(null)}
            className="text-emerald-300 hover:text-white text-xs font-mono"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#0b1311]/90 p-4 rounded-xl border border-emerald-800/60">
          <span className="text-[11px] text-emerald-400 block font-medium">TOTAL FARMERS TODAY</span>
          <span className="text-2xl font-bold font-mono text-white">{totalFarmersToday}</span>
        </div>
        <div className="bg-[#0b1311]/90 p-4 rounded-xl border border-emerald-800/60">
          <span className="text-[11px] text-amber-400 block font-medium">CURRENTLY WAITING</span>
          <span className="text-2xl font-bold font-mono text-amber-400">{waitingCount}</span>
        </div>
        <div className="bg-[#0b1311]/90 p-4 rounded-xl border border-emerald-800/60">
          <span className="text-[11px] text-emerald-400 block font-medium">AVERAGE WAIT</span>
          <span className="text-2xl font-bold font-mono text-white">{avgWaitMinutes}m</span>
        </div>
        <div className="bg-[#0b1311]/90 p-4 rounded-xl border border-emerald-800/60">
          <span className="text-[11px] text-emerald-400 block font-medium">THROUGHPUT RATE</span>
          <span className="text-2xl font-bold font-mono text-emerald-400">{throughputRate}</span>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-emerald-900/50 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-emerald-900/40">
          <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            LIVE STATION PROCESSING QUEUE
          </h3>
          <button
            type="button"
            onClick={handleOpenQrModal}
            className="flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 rounded-lg shadow transition-all cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" /> Scan Farmer Token QR
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-emerald-200">
            <thead className="bg-[#0b1311] text-emerald-400 font-mono text-[11px] uppercase border-b border-emerald-900">
              <tr>
                <th className="p-3">Token</th>
                <th className="p-3">Farmer Name</th>
                <th className="p-3">Crop</th>
                <th className="p-3">Quantity</th>
                <th className="p-3">Current Stage</th>
                <th className="p-3">Wait Time</th>
                <th className="p-3 text-right">Station Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/40">
              {queue.map((row) => (
                <tr
                  key={row.token}
                  className={`transition-all ${
                    highlightedToken === row.token
                      ? 'bg-emerald-900/40 ring-1 ring-inset ring-emerald-500/70'
                      : 'hover:bg-emerald-950/30'
                  }`}
                >
                  <td className="p-3 font-mono font-bold text-white">
                    <div className="flex items-center gap-1.5">
                      <span>{row.token}</span>
                      {row.channel === 'CALL_IVR' && (
                        <span className="text-[9px] bg-amber-950 text-amber-300 border border-amber-700 px-1.5 py-0.5 rounded font-mono">
                          PHONE
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3 font-medium text-white">{row.farmer}</td>
                  <td className="p-3 text-emerald-300">{row.crop}</td>
                  <td className="p-3 font-mono text-white">{row.qtl} qtl</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      row.stage === 'QUALITY' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                    }`}>
                      {row.stage}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-emerald-300">{row.wait}</td>
                  <td className="p-3 text-right space-x-2">
                    {row.stage === 'AUTHENTICATION' && (
                      <button
                        type="button"
                        onClick={() => handleVerifyAuth(row)}
                        className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow cursor-pointer"
                      >
                        Verify & Advance
                      </button>
                    )}
                    {row.stage === 'QUALITY' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(row);
                          setActiveModal('QUALITY');
                        }}
                        className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow cursor-pointer"
                      >
                        Quality Form
                      </button>
                    )}
                    {row.stage === 'WEIGHMENT' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(row);
                          setActiveModal('WEIGH');
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] px-2.5 py-1 rounded shadow cursor-pointer"
                      >
                        Digital Scale
                      </button>
                    )}
                    {row.stage === 'DOCUMENTATION' && (
                      <span className="inline-block bg-emerald-950 text-emerald-400 border border-emerald-700 font-mono font-bold text-[10px] px-2.5 py-1 rounded">
                        DBT Triggered ✓
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeModal === 'QR_SCAN' && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#12201c] border border-emerald-700/60 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
                <QrCode className="w-5 h-5 text-emerald-400" />
                SCAN FARMER TOKEN QR
              </h3>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setActiveModal(null);
                }}
                className="text-emerald-400 hover:text-white p-1 rounded"
                aria-label="Close QR scanner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#0b1311] border border-emerald-800/70 rounded-xl p-3 space-y-2.5">
              {cameraActive ? (
                <div className="space-y-2">
                  <div className="relative rounded-lg overflow-hidden border border-emerald-600/70 bg-black aspect-video flex items-center justify-center">
                    <video ref={videoRef} autoPlay className="w-full h-full object-cover" muted playsInline />
                    <div className="absolute inset-6 border-2 border-emerald-400/80 rounded-lg pointer-events-none" />
                  </div>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="w-full py-1.5 text-xs font-semibold text-amber-300 bg-amber-950/60 border border-amber-800 rounded-lg hover:bg-amber-900/60"
                  >
                    Stop Camera
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-emerald-300/80">
                    Use device camera or enter / select a farmer token QR code below.
                  </div>
                  <button
                    type="button"
                    onClick={startCameraScanner}
                    className="shrink-0 flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg border border-emerald-600 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Start Camera
                  </button>
                </div>
              )}

              {cameraError && (
                <div className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-800/60 rounded-lg p-2 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>{cameraError}</span>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                processScannedToken(qrInput);
              }}
              className="space-y-2"
            >
              <label className="text-xs text-emerald-300 block font-medium">
                QR Payload or Token ID (e.g. <span className="font-mono text-white">AGRIFLOW-TOKEN-A124</span> or <span className="font-mono text-white">A124</span>)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Scan or type token (e.g. A124)"
                  autoFocus
                  className="flex-1 bg-[#0b1311] border border-emerald-800 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-lg shadow cursor-pointer"
                >
                  Verify QR
                </button>
              </div>
            </form>

            <div className="space-y-1.5">
              <span className="text-[10px] font-mono text-emerald-400 uppercase block">
                Quick-Scan Demo Tokens:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {['AGRIFLOW-TOKEN-A124', 'AGRIFLOW-TOKEN-A121', 'AGRIFLOW-TOKEN-A122', 'AGRIFLOW-TOKEN-A155'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => processScannedToken(sample)}
                    className="text-[11px] font-mono bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-800 px-2.5 py-1 rounded-md cursor-pointer"
                  >
                    {sample.replace('AGRIFLOW-TOKEN-', '')}
                  </button>
                ))}
              </div>
            </div>

            {scanResult && (
              <div
                className={`rounded-xl p-3 border text-xs space-y-2.5 ${
                  scanResult.type === 'error'
                    ? 'bg-red-950/50 border-red-800 text-red-200'
                    : 'bg-emerald-950/70 border-emerald-600/70 text-emerald-100'
                }`}
              >
                <div className="flex items-start gap-2">
                  {scanResult.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  <span>{scanResult.message}</span>
                </div>

                {scanResult.booking && (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {scanResult.booking.stage === 'QUALITY' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(scanResult.booking!);
                          setActiveModal('QUALITY');
                        }}
                        className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Open Quality Form
                      </button>
                    )}
                    {scanResult.booking.stage === 'WEIGHMENT' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBooking(scanResult.booking!);
                          setActiveModal('WEIGH');
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Open Digital Scale
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setActiveModal(null);
                      }}
                      className="text-xs font-semibold text-emerald-300 hover:text-white px-2.5 py-1.5"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeModal === 'QUALITY' && selectedBooking && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#12201c] border border-emerald-700/60 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              QUALITY GRADING INSPECTION — TOKEN {selectedBooking.token}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-emerald-300 block mb-1">Moisture Level (%) [Max 14%]</label>
                <input
                  type="number"
                  value={moisture}
                  onChange={(e) => setMoisture(e.target.value)}
                  className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-emerald-300 block mb-1">Foreign Matter (%) [Max 2%]</label>
                <input
                  type="number"
                  value={foreignMatter}
                  onChange={(e) => setForeignMatter(e.target.value)}
                  className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-emerald-300 block mb-1">Damaged Grains (%) [Max 3%]</label>
                <input
                  type="number"
                  value={damagedGrains}
                  onChange={(e) => setDamagedGrains(e.target.value)}
                  className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2 text-white font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs font-semibold text-emerald-300">
                Cancel
              </button>
              <button
                onClick={handleCompleteQuality}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow"
              >
                Approve Quality Grade
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal === 'WEIGH' && selectedBooking && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#12201c] border border-emerald-700/60 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
              <Scale className="w-5 h-5 text-emerald-400" />
              DIGITAL WEIGHBRIDGE SCALE INTERFACE — TOKEN {selectedBooking.token}
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-emerald-300 block mb-1">Gross Weight (Quintals)</label>
                <input
                  type="number"
                  value={grossWeight}
                  onChange={(e) => setGrossWeight(e.target.value)}
                  className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2 text-white font-mono font-bold text-lg"
                />
              </div>
              <div>
                <label className="text-emerald-300 block mb-1">Tare Weight (Trailer / Bags)</label>
                <input
                  type="number"
                  value={tareWeight}
                  onChange={(e) => setTareWeight(e.target.value)}
                  className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div className="bg-emerald-950 p-3 rounded-lg border border-emerald-800 flex items-center justify-between text-xs">
                <span className="text-emerald-300">Net Accepted Weight:</span>
                <span className="text-lg font-bold font-mono text-emerald-400">
                  {Math.max(parseFloat(grossWeight || '0') - parseFloat(tareWeight || '0'), 0).toFixed(1)} quintals
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setActiveModal(null)} className="px-4 py-2 text-xs font-semibold text-emerald-300">
                Cancel
              </button>
              <button
                onClick={handleCompleteWeighment}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow"
              >
                Issue Receipt & Trigger DBT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
