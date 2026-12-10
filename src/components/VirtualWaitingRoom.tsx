import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Navigation, Bike, Car, Truck, Footprints, BellRing, CheckCircle2, Download, Printer } from 'lucide-react';
import { downloadBookingAcknowledgement, printBookingAcknowledgement } from '../utils/acknowledgementSlip';

interface VirtualWaitingRoomProps {
  tokenNumber: string;
  centreName: string;
  queuePosition: number;
  totalWaiting: number;
  estimatedWaitMinutes: number;
  recommendedDeparture: string;
  processingWindow: string;
  travelMode: string;
  crop?: string;
  quantity?: number;
  channel?: 'APP' | 'CALL_IVR';
  phone?: string;
  onTravelModeChange: (mode: string) => void;
}

export const VirtualWaitingRoom: React.FC<VirtualWaitingRoomProps> = ({
  tokenNumber = 'A124',
  centreName = 'Kembhavi Procurement Centre',
  queuePosition = 7,
  totalWaiting = 46,
  estimatedWaitMinutes = 38,
  recommendedDeparture = '10:12 AM',
  processingWindow = '10:58 AM – 11:20 AM',
  travelMode = 'bike',
  crop = 'Wheat',
  quantity = 35,
  channel = 'APP',
  phone,
  onTravelModeChange,
}) => {
  const [currentMode, setCurrentMode] = useState(travelMode);
  const [isDownloading, setIsDownloading] = useState(false);

  const acknowledgementPayload = {
    tokenNumber,
    centreName,
    crop,
    quantity,
    slotTime: processingWindow,
    recommendedDeparture,
    travelMode: currentMode,
    channel,
    phone,
  };

  const handleDownloadSlip = async () => {
    setIsDownloading(true);
    try {
      await downloadBookingAcknowledgement(acknowledgementPayload);
    } finally {
      setIsDownloading(false);
    }
  };

  const travelModes = [
    { id: 'bike', label: 'Motorcycle', icon: Bike, timeMinutes: 25 },
    { id: 'tractor', label: 'Tractor (Trailer)', icon: Truck, timeMinutes: 36 },
    { id: 'car', label: 'Car / Pickup', icon: Car, timeMinutes: 18 },
    { id: 'walking', label: 'Walking', icon: Footprints, timeMinutes: 120 },
  ];

  const handleModeSelect = (id: string) => {
    setCurrentMode(id);
    onTravelModeChange(id);
  };

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-emerald-950/90 via-[#12201c] to-[#0b1311] rounded-2xl p-6 border border-emerald-700/50 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="w-full md:w-auto text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
              <span className="bg-emerald-900/60 text-emerald-300 text-xs px-2.5 py-0.5 rounded-md font-mono border border-emerald-700/50">
                TODAY'S PROCUREMENT TOKEN
              </span>
              <span className="bg-amber-950 text-amber-400 text-xs px-2.5 py-0.5 rounded-md font-mono font-bold border border-amber-800">
                WAITING IN VIRTUAL ROOM
              </span>
            </div>

            <h2 className="text-5xl font-black text-white font-mono tracking-tight my-2 flex items-center justify-center md:justify-start gap-3">
              {tokenNumber}
              <span className="text-base font-normal font-sans text-emerald-400 bg-emerald-950/80 border border-emerald-800 px-3 py-1 rounded-xl">
                {centreName}
              </span>
            </h2>

            <p className="text-xs text-emerald-300/80">
              Queue Position: <strong className="text-white font-mono text-sm">{queuePosition}</strong> of {totalWaiting} farmers ahead
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-4">
              <button
                type="button"
                onClick={handleDownloadSlip}
                disabled={isDownloading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {isDownloading ? 'Generating Slip...' : 'Download Acknowledgement'}
              </button>
              <button
                type="button"
                onClick={() => printBookingAcknowledgement(acknowledgementPayload)}
                className="bg-[#0b1311] hover:bg-emerald-950 text-emerald-200 font-semibold text-xs px-3.5 py-2 rounded-xl border border-emerald-700/70 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>

          <div className="bg-white p-3 rounded-2xl shadow-xl border-4 border-emerald-800 shrink-0">
            <QRCodeSVG value={`AGRIFLOW-TOKEN-${tokenNumber}`} size={110} level="H" />
            <p className="text-[10px] text-slate-800 font-mono text-center font-bold mt-1">TOKEN {tokenNumber}</p>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-emerald-800/40 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-[#0b1311]/90 rounded-xl p-3.5 border border-emerald-800/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-700/60 flex items-center justify-center text-amber-400 shrink-0">
              <Navigation className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[11px] text-amber-300 font-medium">Recommended Departure</span>
              <p className="text-lg font-bold font-mono text-white">{recommendedDeparture}</p>
              <span className="text-[10px] text-amber-400/80 font-mono">Know when to leave home</span>
            </div>
          </div>

          <div className="bg-[#0b1311]/90 rounded-xl p-3.5 border border-emerald-800/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-emerald-300 font-medium">Estimated Wait Time</span>
              <p className="text-lg font-bold font-mono text-white">~{estimatedWaitMinutes} mins</p>
              <span className="text-[10px] text-emerald-400/80 font-mono">Rate: 8.2 farmers/hr</span>
            </div>
          </div>

          <div className="bg-[#0b1311]/90 rounded-xl p-3.5 border border-emerald-800/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-950 border border-sky-700 flex items-center justify-center text-sky-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-sky-300 font-medium">Target Processing Window</span>
              <p className="text-sm font-bold font-mono text-white">{processingWindow}</p>
              <span className="text-[10px] text-sky-400/80 font-mono">Guaranteed slot window</span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-4 border border-emerald-900/50">
        <h3 className="text-xs font-bold text-white mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Navigation className="w-4 h-4 text-emerald-400" />
            TRANSPORT MODE & LEAVE-HOME CALCULATOR
          </span>
          <span className="text-xs font-mono text-emerald-400 font-normal">Distance: ~18 km</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {travelModes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = currentMode === mode.id;

            return (
              <button
                key={mode.id}
                onClick={() => handleModeSelect(mode.id)}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center transition-all ${
                  isSelected
                    ? 'bg-emerald-600/30 border-emerald-500 text-white shadow-lg ring-1 ring-emerald-400'
                    : 'bg-[#0b1311]/70 border-emerald-900/60 text-emerald-300 hover:bg-emerald-950/40'
                }`}
              >
                <Icon className={`w-5 h-5 mb-1 ${isSelected ? 'text-emerald-400' : 'text-emerald-400/60'}`} />
                <span className="text-xs font-semibold">{mode.label}</span>
                <span className="text-[10px] font-mono text-emerald-400/80 mt-0.5">~{mode.timeMinutes}m travel</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-amber-950/30 border border-amber-700/60 rounded-xl p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BellRing className="w-5 h-5 text-amber-400 animate-bounce" />
          <div>
            <h4 className="text-xs font-bold text-amber-300">VIRTUAL QUEUE INTELLIGENCE ACTIVE</h4>
            <p className="text-[11px] text-amber-200/80">You do not need to wait physically at the centre right now. We will send an SMS alert when queue position reaches 3.</p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold bg-amber-900 text-amber-200 px-2.5 py-1 rounded-lg shrink-0">
          SMS ALERT: READY
        </span>
      </div>
    </div>
  );
};
