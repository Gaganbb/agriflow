import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, ArrowRight } from 'lucide-react';

const createCustomIcon = (status: string) => {
  let color = '#10b981';
  if (status === 'HIGH_LOAD' || status === 'CRITICAL') color = '#ef4444';
  else if (status === 'MODERATE') color = '#f59e0b';

  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${color}" width="32" height="32">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
    </svg>
  `;

  return L.divIcon({
    html: svgIcon,
    className: 'custom-map-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });
};

interface CentreMapData {
  id: string;
  code: string;
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  status: 'NORMAL' | 'MODERATE' | 'HIGH_LOAD' | 'CRITICAL';
  queueCount: number;
  etaMinutes: number;
  capacityPercent: number;
  bottleneck: string;
  recommendedAction: string;
}

interface DistrictMapProps {
  centres: CentreMapData[];
  selectedCentreId?: string;
  onSelectCentre: (centreId: string) => void;
  onOpenOperationalDashboard?: (centreId: string) => void;
}

export const DistrictMap: React.FC<DistrictMapProps> = ({
  centres,
  selectedCentreId,
  onSelectCentre,
  onOpenOperationalDashboard,
}) => {
  const [internalSelectedCentre, setInternalSelectedCentre] = useState<CentreMapData | null>(
    centres[0] || null
  );

  const selectedCentre = selectedCentreId
    ? centres.find((c) => c.id === selectedCentreId) || internalSelectedCentre
    : internalSelectedCentre;

  const setSelectedCentre = (centre: CentreMapData) => {
    setInternalSelectedCentre(centre);
  };

  const defaultLat = 16.764;
  const defaultLng = 76.840;

  return (
    <div className="glass-panel rounded-2xl p-5 border border-emerald-900/50 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-emerald-900/40">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2 font-mono">
            <MapPin className="w-5 h-5 text-emerald-400" />
            DISTRICT PROCUREMENT CONGESTION HEATMAP
          </h2>
          <p className="text-xs text-emerald-300/80">Real-time geographical load monitoring across 20 Karnataka Procurement Centres</p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Normal</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Moderate</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" /> Congested</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        <div className="lg:col-span-2 h-[420px] rounded-xl overflow-hidden border border-emerald-800/60 shadow-inner z-10">
          <MapContainer center={[defaultLat, defaultLng]} zoom={9} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {centres.map((c) => (
              <Marker
                key={c.id}
                position={[c.latitude, c.longitude]}
                icon={createCustomIcon(c.status)}
                eventHandlers={{
                  click: () => {
                    setSelectedCentre(c);
                    onSelectCentre(c.id);
                  }
                }}
              >
                <Popup>
                  <div className="p-1 font-sans">
                    <strong className="text-sm text-slate-900 block font-bold">{c.name} ({c.code})</strong>
                    <div className="text-xs text-slate-700 mt-1">
                      Queue: <strong>{c.queueCount} farmers</strong> | ETA: <strong>{c.etaMinutes}m</strong>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {selectedCentre ? (
          <div className="bg-[#0b1311]/90 rounded-xl p-4 border border-emerald-800/60 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                  {selectedCentre.code}
                </span>
                <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                  selectedCentre.status === 'HIGH_LOAD' || selectedCentre.status === 'CRITICAL'
                    ? 'bg-red-950 text-red-400 border border-red-800 animate-pulse'
                    : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                }`}>
                  {selectedCentre.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white mb-1">{selectedCentre.name}</h3>
              <p className="text-xs text-emerald-300/80 mb-4">{selectedCentre.district} District, Karnataka</p>

              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="bg-emerald-950/60 p-2.5 rounded-lg border border-emerald-900">
                  <span className="text-[10px] text-emerald-400 block font-medium">LIVE QUEUE</span>
                  <span className="text-xl font-bold font-mono text-white">{selectedCentre.queueCount}</span>
                </div>

                <div className="bg-emerald-950/60 p-2.5 rounded-lg border border-emerald-900">
                  <span className="text-[10px] text-emerald-400 block font-medium">ESTIMATED ETA</span>
                  <span className="text-xl font-bold font-mono text-white">{selectedCentre.etaMinutes}m</span>
                </div>
              </div>

              <div className="bg-red-950/30 border border-red-800/50 rounded-lg p-3 mb-3">
                <span className="text-[11px] text-red-300 block font-semibold">BOTTLENECK DETECTED:</span>
                <span className="text-xs font-bold font-mono text-white uppercase">{selectedCentre.bottleneck} STAGE</span>
              </div>

              <div className="bg-emerald-950/40 border border-emerald-800/60 rounded-lg p-3 text-xs text-emerald-200">
                <span className="text-emerald-400 font-bold block mb-1">Recommended Action:</span>
                {selectedCentre.recommendedAction}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectCentre(selectedCentre.id);
                onOpenOperationalDashboard?.(selectedCentre.id);
              }}
              className="mt-4 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Open Operational Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="bg-[#0b1311]/90 rounded-xl p-4 border border-emerald-800/60 flex items-center justify-center text-xs text-emerald-400">
            Click any marker on the map to inspect live centre metrics.
          </div>
        )}
      </div>
    </div>
  );
};
