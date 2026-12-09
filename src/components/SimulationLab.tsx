import React, { useState } from 'react';
import { Sliders, RotateCcw, ArrowDownRight, ShieldCheck, Zap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface SimulationLabProps {
  centreName: string;
  onRunSimulation: (params: {
    inspectorsChange: number;
    scalesChange: number;
    operatorsChange: number;
    farmerArrivalShiftCount: number;
  }) => void;
  simulationResult?: {
    baseline: { etaMinutes: number; bottleneck: string; throughputPerHour: number; utilizationPercent: number };
    simulated: { etaMinutes: number; bottleneck: string; throughputPerHour: number; utilizationPercent: number };
    waitDeltaMinutes: number;
    percentImprovement: number;
    summary: string;
    recommendedActions: string[];
  };
}

export const SimulationLab: React.FC<SimulationLabProps> = ({
  centreName = 'Kembhavi Procurement Centre',
  onRunSimulation,
  simulationResult = {
    baseline: { etaMinutes: 165, bottleneck: 'QUALITY', throughputPerHour: 7.8, utilizationPercent: 86 },
    simulated: { etaMinutes: 89, bottleneck: 'WEIGHMENT', throughputPerHour: 14.5, utilizationPercent: 54 },
    waitDeltaMinutes: -76,
    percentImprovement: 46,
    summary: 'Simulation predicts ETA drops from 165m to 89m (76 minutes saved!).',
    recommendedActions: ['Deploy +1 Quality Inspector to reduce quality bottleneck', 'Shift 15 bookings to Centre B']
  }
}) => {
  const [inspectors, setInspectors] = useState(1);
  const [scales, setScales] = useState(0);
  const [shiftFarmers, setShiftFarmers] = useState(0);

  const handleSimulate = (inspDelta: number, scaleDelta: number, shiftDelta: number) => {
    const newInsp = Math.max(inspectors + inspDelta, -1);
    const newScale = Math.max(scales + scaleDelta, -1);
    const newShift = Math.max(shiftFarmers + shiftDelta, 0);

    setInspectors(newInsp);
    setScales(newScale);
    setShiftFarmers(newShift);

    onRunSimulation({
      inspectorsChange: newInsp,
      scalesChange: newScale,
      operatorsChange: 0,
      farmerArrivalShiftCount: newShift,
    });
  };

  const chartData = [
    { name: 'Baseline Current', eta: simulationResult.baseline.etaMinutes, throughput: simulationResult.baseline.throughputPerHour },
    { name: 'Simulated Scenario', eta: simulationResult.simulated.etaMinutes, throughput: simulationResult.simulated.throughputPerHour },
  ];

  return (
    <div className="glass-panel rounded-2xl p-5 border border-emerald-900/50 shadow-xl space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-emerald-900/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-400">
            <Sliders className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 font-mono">
              OPERATIONAL WHAT-IF SIMULATOR LAB
              <span className="text-xs bg-amber-950 text-amber-400 border border-amber-800 px-2 py-0.5 rounded font-sans">
                {centreName}
              </span>
            </h2>
            <p className="text-xs text-emerald-300/80">Simulate equipment failure, extra staff deployment, and dynamic farmer load balancing</p>
          </div>
        </div>

        <button
          onClick={() => {
            setInspectors(0);
            setScales(0);
            setShiftFarmers(0);
            onRunSimulation({ inspectorsChange: 0, scalesChange: 0, operatorsChange: 0, farmerArrivalShiftCount: 0 });
          }}
          className="flex items-center gap-1.5 text-xs text-emerald-300 hover:text-white bg-emerald-950 px-3 py-1.5 rounded-lg border border-emerald-800"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Baseline
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        <div className="space-y-3 bg-[#0b1311]/90 p-4 rounded-xl border border-emerald-800/60">
          <h3 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400" />
            SIMULATION LAB CONTROLS
          </h3>

          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-900 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Quality Inspector</span>
              <span className="text-[10px] text-emerald-400">Delta: {inspectors > 0 ? `+${inspectors}` : inspectors}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleSimulate(-1, 0, 0)}
                className="w-7 h-7 bg-red-950 hover:bg-red-900 text-red-300 rounded font-bold text-xs border border-red-800"
              >
                -1
              </button>
              <button
                onClick={() => handleSimulate(1, 0, 0)}
                className="w-7 h-7 bg-emerald-700 hover:bg-emerald-600 text-white rounded font-bold text-xs border border-emerald-500"
              >
                +1
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-900 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Weighbridge Counter</span>
              <span className="text-[10px] text-emerald-400">Delta: {scales > 0 ? `+${scales}` : scales}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleSimulate(0, -1, 0)}
                className="w-7 h-7 bg-red-950 hover:bg-red-900 text-red-300 rounded font-bold text-xs border border-red-800"
              >
                -1
              </button>
              <button
                onClick={() => handleSimulate(0, 1, 0)}
                className="w-7 h-7 bg-emerald-700 hover:bg-emerald-600 text-white rounded font-bold text-xs border border-emerald-500"
              >
                +1
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-900 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Reroute Future Farmers</span>
              <span className="text-[10px] text-emerald-400">Shift to Centre B: {shiftFarmers}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleSimulate(0, 0, 10)}
                className="bg-amber-800 hover:bg-amber-700 text-white px-2.5 py-1 rounded text-xs font-bold border border-amber-600"
              >
                +10 Shift
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
              <span className="text-[11px] text-emerald-400 block font-medium">BASELINE ETA</span>
              <span className="text-2xl font-bold font-mono text-white">{simulationResult.baseline.etaMinutes}m</span>
              <span className="text-[10px] text-red-400 block mt-1 font-mono">Bottleneck: {simulationResult.baseline.bottleneck}</span>
            </div>

            <div className="bg-emerald-950/60 p-3.5 rounded-xl border border-emerald-600/80 shadow-lg">
              <span className="text-[11px] text-emerald-300 block font-medium">SIMULATED ETA</span>
              <span className="text-2xl font-bold font-mono text-emerald-400">{simulationResult.simulated.etaMinutes}m</span>
              <span className="text-[10px] text-emerald-300 block mt-1 font-mono">Bottleneck: {simulationResult.simulated.bottleneck}</span>
            </div>

            <div className="col-span-2 sm:col-span-1 bg-amber-950/40 p-3.5 rounded-xl border border-amber-700/60 flex flex-col justify-between">
              <span className="text-[11px] text-amber-300 font-medium">WAIT TIME REDUCTION</span>
              <div className="flex items-center gap-1 text-2xl font-bold font-mono text-amber-400">
                <ArrowDownRight className="w-6 h-6 text-amber-400" />
                {Math.abs(simulationResult.waitDeltaMinutes)}m
              </div>
              <span className="text-[10px] text-amber-300 font-bold">{simulationResult.percentImprovement}% faster serving speed</span>
            </div>
          </div>

          <div className="bg-[#0b1311]/80 rounded-xl p-3.5 border border-emerald-900/60 h-44">
            <h4 className="text-[11px] font-bold text-emerald-300 font-mono mb-2">ETA COMPARISON (MINUTES)</h4>
            <ResponsiveContainer width="100%" height="80%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#10b981" fontSize={11} />
                <YAxis stroke="#10b981" fontSize={11} />
                <Tooltip contentStyle={{ background: '#12201c', borderColor: '#10b981', color: '#fff' }} />
                <Bar dataKey="eta" radius={[6, 6, 0, 0]}>
                  <Cell fill="#ef4444" />
                  <Cell fill="#10b981" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-emerald-950/40 border border-emerald-700/60 rounded-xl p-3 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <p className="text-xs text-emerald-200">{simulationResult.summary}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
