import React from 'react';
import { UserCheck, ShieldCheck, Scale, FileText, Truck, ArrowRight, Activity, AlertCircle } from 'lucide-react';

interface DigitalTwin2DProps {
  centreName: string;
  activeToken: string; // e.g. A124
  qualityInspectorOnline: boolean;
  weighbridgeOnline: boolean;
  stageQueues: Record<string, number>;
}

export const DigitalTwin2D: React.FC<DigitalTwin2DProps> = ({
  centreName,
  activeToken = 'A124',
  qualityInspectorOnline = true,
  weighbridgeOnline = true,
  stageQueues,
}) => {
  const stages = [
    {
      id: 'AUTHENTICATION',
      title: 'Authentication Counters',
      icon: UserCheck,
      count: stageQueues['AUTHENTICATION'] || 4,
      capacity: '4 Active Counters',
      status: 'NORMAL',
      tokens: ['A118', 'A119', 'A120'],
      color: 'border-emerald-700/60 bg-emerald-950/40',
    },
    {
      id: 'QUALITY',
      title: 'Quality Inspection',
      icon: ShieldCheck,
      count: stageQueues['QUALITY'] || 31,
      capacity: qualityInspectorOnline ? '1 Active (2 Offline)' : '0 Active (CRITICAL)',
      status: qualityInspectorOnline ? 'CRITICAL' : 'OFFLINE',
      tokens: ['A121', 'A122', 'A123', activeToken, 'A125'],
      color: qualityInspectorOnline ? 'border-red-600/80 bg-red-950/40 glow-red' : 'border-red-900 bg-red-950/80',
    },
    {
      id: 'WEIGHMENT',
      title: 'Digital Weighbridge',
      icon: Scale,
      count: stageQueues['WEIGHMENT'] || 4,
      capacity: weighbridgeOnline ? '4 Scales Connected' : 'DISCONNECTED',
      status: weighbridgeOnline ? 'NORMAL' : 'CRITICAL',
      tokens: ['A115', 'A116', 'A117'],
      color: weighbridgeOnline ? 'border-emerald-700/60 bg-emerald-950/40' : 'border-amber-700 bg-amber-950/60',
    },
    {
      id: 'DOCUMENTATION',
      title: 'Procurement & DBT',
      icon: FileText,
      count: stageQueues['DOCUMENTATION'] || 8,
      capacity: '3 Counters',
      status: 'MODERATE',
      tokens: ['A112', 'A113', 'A114'],
      color: 'border-emerald-700/60 bg-emerald-950/40',
    },
    {
      id: 'LOADING',
      title: 'Warehouse Staging',
      icon: Truck,
      count: stageQueues['LOADING'] || 2,
      capacity: '2 Loading Docks',
      status: 'NORMAL',
      tokens: ['A110', 'A111'],
      color: 'border-emerald-700/60 bg-emerald-950/40',
    }
  ];

  return (
    <div className="glass-panel rounded-2xl p-5 border border-emerald-900/50 shadow-xl">
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-emerald-900/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 font-mono">
              2D OPERATIONAL DIGITAL TWIN
              <span className="text-xs bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-sans">
                {centreName}
              </span>
            </h2>
            <p className="text-xs text-emerald-400/80">Live operational schematic showing farmer token progress through multi-stage procurement</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-emerald-300 bg-[#0b1311] px-3 py-1.5 rounded-lg border border-emerald-900">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          LIVE SYNCHRONIZED
        </div>
      </div>

      {/* Schematic Layout Diagram */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isCritical = stage.status === 'CRITICAL' || stage.status === 'OFFLINE';

          return (
            <div key={stage.id} className="relative">
              <div className={`p-4 rounded-xl border ${stage.color} h-full flex flex-col justify-between transition-all`}>
                
                {/* Station Title Header */}
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Icon className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-white truncate">{stage.title}</span>
                    </div>
                    {isCritical && <AlertCircle className="w-4 h-4 text-red-400 animate-bounce" />}
                  </div>

                  <div className="text-[11px] text-emerald-300/80 font-mono mb-3">
                    {stage.capacity}
                  </div>
                </div>

                {/* Tokens Queue */}
                <div className="bg-[#0b1311]/80 rounded-lg p-2.5 border border-emerald-900/50 mb-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400 mb-1.5">
                    <span>Queue:</span>
                    <strong className="text-white font-mono">{stage.count} Farmers</strong>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {stage.tokens.map((tok) => {
                      const isActiveHero = tok === activeToken;
                      return (
                        <span
                          key={tok}
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold transition-all ${
                            isActiveHero
                              ? 'bg-amber-500 text-black shadow-md shadow-amber-900/50 ring-2 ring-amber-300 animate-pulse'
                              : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          }`}
                        >
                          {tok}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Utilization Indicator */}
                <div className="flex items-center justify-between text-[10px] font-mono font-bold text-emerald-400 border-t border-emerald-900/40 pt-2">
                  <span>STATUS:</span>
                  <span className={isCritical ? 'text-red-400' : 'text-emerald-400'}>{stage.status}</span>
                </div>
              </div>

              {/* Connector Arrow for next stage */}
              {idx < stages.length - 1 && (
                <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-emerald-600 bg-[#0b1311] rounded-full p-0.5 border border-emerald-900">
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
