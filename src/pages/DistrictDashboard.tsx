import React, { useState, useRef, useEffect, useMemo } from 'react';
import { DistrictMap } from '../components/DistrictMap';
import { BottleneckRadar } from '../components/BottleneckRadar';
import { DigitalTwin2D } from '../components/DigitalTwin2D';
import { SimulationLab } from '../components/SimulationLab';
import { OperatorDashboard } from './OperatorDashboard';
import { Clock, Play, Pause, Activity, QrCode, Layers, PhoneCall } from 'lucide-react';
import {
  useAgriFlowRealtime,
  type LiveCallPayload,
  type RealtimeBookingPayload,
} from '../hooks/useAgriFlowRealtime';

interface CentreOperationalProfile {
  primaryBottleneck: string;
  impactMinutes: number;
  recommendedAction: string;
  activeToken: string;
  qualityInspectorOnline: boolean;
  weighbridgeOnline: boolean;
  totalFarmersToday: number;
  throughputRate: string;
  baseResources: { inspectors: number; scales: number; operators: number };
  workloadUnits: number;
  stages: Record<string, {
    stage: string;
    queueSize: number;
    activeCounters: number;
    totalCounters: number;
    avgTimeMinutes: number;
    capacityRatePerHour: number;
    workloadAhead: number;
    utilizationPercent: number;
    estimatedDelayMinutes: number;
    status: 'NORMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  }>;
}

const centreOperationalProfiles: Record<string, CentreOperationalProfile> = {
  c7: {
    primaryBottleneck: 'QUALITY',
    impactMinutes: 74,
    recommendedAction: 'Deploy +1 Quality Inspector to clear 31 waiting batches (+74m delay reduction)',
    activeToken: 'A124',
    qualityInspectorOnline: true,
    weighbridgeOnline: true,
    totalFarmersToday: 62,
    throughputRate: '7.8 / hr',
    baseResources: { inspectors: 1, scales: 4, operators: 4 },
    workloadUnits: 85.0,
    stages: {
      AUTHENTICATION: { stage: 'AUTHENTICATION', queueSize: 4, activeCounters: 4, totalCounters: 4, avgTimeMinutes: 3, capacityRatePerHour: 80, workloadAhead: 6, utilizationPercent: 35, estimatedDelayMinutes: 5, status: 'NORMAL' },
      QUALITY: { stage: 'QUALITY', queueSize: 31, activeCounters: 1, totalCounters: 3, avgTimeMinutes: 12, capacityRatePerHour: 5, workloadAhead: 46.5, utilizationPercent: 91, estimatedDelayMinutes: 74, status: 'CRITICAL' },
      WEIGHMENT: { stage: 'WEIGHMENT', queueSize: 4, activeCounters: 4, totalCounters: 4, avgTimeMinutes: 8, capacityRatePerHour: 30, workloadAhead: 8, utilizationPercent: 42, estimatedDelayMinutes: 15, status: 'NORMAL' },
      DOCUMENTATION: { stage: 'DOCUMENTATION', queueSize: 8, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 5, capacityRatePerHour: 36, workloadAhead: 12, utilizationPercent: 61, estimatedDelayMinutes: 20, status: 'MODERATE' },
      LOADING: { stage: 'LOADING', queueSize: 2, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 10, capacityRatePerHour: 12, workloadAhead: 3, utilizationPercent: 32, estimatedDelayMinutes: 10, status: 'NORMAL' },
    },
  },
  c1: {
    primaryBottleneck: 'WEIGHMENT',
    impactMinutes: 12,
    recommendedAction: 'Capacity optimal — maintain 2 active weighbridges',
    activeToken: 'S014',
    qualityInspectorOnline: true,
    weighbridgeOnline: true,
    totalFarmersToday: 38,
    throughputRate: '14.2 / hr',
    baseResources: { inspectors: 3, scales: 3, operators: 3 },
    workloadUnits: 24.0,
    stages: {
      AUTHENTICATION: { stage: 'AUTHENTICATION', queueSize: 2, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 3, capacityRatePerHour: 60, workloadAhead: 3, utilizationPercent: 25, estimatedDelayMinutes: 3, status: 'NORMAL' },
      QUALITY: { stage: 'QUALITY', queueSize: 4, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 10, capacityRatePerHour: 18, workloadAhead: 6, utilizationPercent: 38, estimatedDelayMinutes: 8, status: 'NORMAL' },
      WEIGHMENT: { stage: 'WEIGHMENT', queueSize: 5, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 8, capacityRatePerHour: 22.5, workloadAhead: 8, utilizationPercent: 44, estimatedDelayMinutes: 12, status: 'NORMAL' },
      DOCUMENTATION: { stage: 'DOCUMENTATION', queueSize: 2, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 5, capacityRatePerHour: 24, workloadAhead: 3, utilizationPercent: 28, estimatedDelayMinutes: 5, status: 'NORMAL' },
      LOADING: { stage: 'LOADING', queueSize: 1, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 8, capacityRatePerHour: 15, workloadAhead: 2, utilizationPercent: 20, estimatedDelayMinutes: 4, status: 'NORMAL' },
    },
  },
  c2: {
    primaryBottleneck: 'AUTHENTICATION',
    impactMinutes: 15,
    recommendedAction: 'Capacity optimal — all 4 counters active',
    activeToken: 'M208',
    qualityInspectorOnline: true,
    weighbridgeOnline: true,
    totalFarmersToday: 44,
    throughputRate: '12.5 / hr',
    baseResources: { inspectors: 3, scales: 4, operators: 3 },
    workloadUnits: 30.0,
    stages: {
      AUTHENTICATION: { stage: 'AUTHENTICATION', queueSize: 7, activeCounters: 3, totalCounters: 4, avgTimeMinutes: 4, capacityRatePerHour: 45, workloadAhead: 10.5, utilizationPercent: 48, estimatedDelayMinutes: 15, status: 'NORMAL' },
      QUALITY: { stage: 'QUALITY', queueSize: 5, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 10, capacityRatePerHour: 18, workloadAhead: 7.5, utilizationPercent: 41, estimatedDelayMinutes: 10, status: 'NORMAL' },
      WEIGHMENT: { stage: 'WEIGHMENT', queueSize: 3, activeCounters: 4, totalCounters: 4, avgTimeMinutes: 8, capacityRatePerHour: 30, workloadAhead: 4.5, utilizationPercent: 35, estimatedDelayMinutes: 8, status: 'NORMAL' },
      DOCUMENTATION: { stage: 'DOCUMENTATION', queueSize: 2, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 5, capacityRatePerHour: 36, workloadAhead: 3, utilizationPercent: 26, estimatedDelayMinutes: 5, status: 'NORMAL' },
      LOADING: { stage: 'LOADING', queueSize: 1, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 9, capacityRatePerHour: 13, workloadAhead: 1.5, utilizationPercent: 22, estimatedDelayMinutes: 4, status: 'NORMAL' },
    },
  },
  c3: {
    primaryBottleneck: 'QUALITY',
    impactMinutes: 36,
    recommendedAction: 'Monitor quality queue — 17 batches awaiting grading',
    activeToken: 'Y311',
    qualityInspectorOnline: true,
    weighbridgeOnline: true,
    totalFarmersToday: 53,
    throughputRate: '10.1 / hr',
    baseResources: { inspectors: 2, scales: 3, operators: 3 },
    workloadUnits: 52.0,
    stages: {
      AUTHENTICATION: { stage: 'AUTHENTICATION', queueSize: 4, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 3, capacityRatePerHour: 60, workloadAhead: 6, utilizationPercent: 38, estimatedDelayMinutes: 6, status: 'NORMAL' },
      QUALITY: { stage: 'QUALITY', queueSize: 17, activeCounters: 2, totalCounters: 3, avgTimeMinutes: 12, capacityRatePerHour: 10, workloadAhead: 25.5, utilizationPercent: 68, estimatedDelayMinutes: 36, status: 'MODERATE' },
      WEIGHMENT: { stage: 'WEIGHMENT', queueSize: 5, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 8, capacityRatePerHour: 22.5, workloadAhead: 7.5, utilizationPercent: 48, estimatedDelayMinutes: 14, status: 'NORMAL' },
      DOCUMENTATION: { stage: 'DOCUMENTATION', queueSize: 3, activeCounters: 2, totalCounters: 3, avgTimeMinutes: 5, capacityRatePerHour: 24, workloadAhead: 4.5, utilizationPercent: 40, estimatedDelayMinutes: 10, status: 'NORMAL' },
      LOADING: { stage: 'LOADING', queueSize: 2, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 10, capacityRatePerHour: 12, workloadAhead: 3, utilizationPercent: 30, estimatedDelayMinutes: 8, status: 'NORMAL' },
    },
  },
  c4: {
    primaryBottleneck: 'WEIGHMENT',
    impactMinutes: 8,
    recommendedAction: 'Capacity optimal — low congestion across all stages',
    activeToken: 'G042',
    qualityInspectorOnline: true,
    weighbridgeOnline: true,
    totalFarmersToday: 29,
    throughputRate: '16.0 / hr',
    baseResources: { inspectors: 2, scales: 3, operators: 2 },
    workloadUnits: 16.0,
    stages: {
      AUTHENTICATION: { stage: 'AUTHENTICATION', queueSize: 1, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 3, capacityRatePerHour: 40, workloadAhead: 1.5, utilizationPercent: 18, estimatedDelayMinutes: 2, status: 'NORMAL' },
      QUALITY: { stage: 'QUALITY', queueSize: 3, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 10, capacityRatePerHour: 12, workloadAhead: 4.5, utilizationPercent: 30, estimatedDelayMinutes: 6, status: 'NORMAL' },
      WEIGHMENT: { stage: 'WEIGHMENT', queueSize: 4, activeCounters: 3, totalCounters: 3, avgTimeMinutes: 8, capacityRatePerHour: 22.5, workloadAhead: 6, utilizationPercent: 34, estimatedDelayMinutes: 8, status: 'NORMAL' },
      DOCUMENTATION: { stage: 'DOCUMENTATION', queueSize: 1, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 5, capacityRatePerHour: 24, workloadAhead: 1.5, utilizationPercent: 20, estimatedDelayMinutes: 3, status: 'NORMAL' },
      LOADING: { stage: 'LOADING', queueSize: 1, activeCounters: 2, totalCounters: 2, avgTimeMinutes: 8, capacityRatePerHour: 15, workloadAhead: 1.5, utilizationPercent: 18, estimatedDelayMinutes: 3, status: 'NORMAL' },
    },
  },
};

export const DistrictDashboard: React.FC = () => {
  const [activeCentreId, setActiveCentreId] = useState('c7');
  const [operationalTab, setOperationalTab] = useState<'TWIN' | 'CONSOLE'>('TWIN');
  const [replayHour, setReplayHour] = useState(12);
  const [isPlayingReplay, setIsPlayingReplay] = useState(false);
  const [simParams, setSimParams] = useState({
    inspectorsChange: 1,
    scalesChange: 0,
    operatorsChange: 0,
    farmerArrivalShiftCount: 0,
  });
  const [liveBookingCounts, setLiveBookingCounts] = useState<Record<string, number>>({});
  const [activeCallNotice, setActiveCallNotice] = useState<LiveCallPayload | null>(null);

  useAgriFlowRealtime((event) => {
    if (event.type === 'CALL_STARTED' || event.type === 'CALL_STEP' || event.type === 'CALL_STATUS') {
      const call = event.payload as LiveCallPayload;
      setActiveCallNotice(call.callStatus === 'in-progress' ? call : null);
    } else if (event.type === 'BOOKING_CREATED') {
      const booking = event.payload as RealtimeBookingPayload;
      const cId = booking.centreId || 'c7';
      setLiveBookingCounts((prev) => ({
        ...prev,
        [cId]: (prev[cId] || 0) + 1,
      }));
    }
  });

  const operationalSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isPlayingReplay) return;
    const timer = window.setInterval(() => {
      setReplayHour((prev) => (prev >= 15 ? 9 : prev + 1));
    }, 900);
    return () => window.clearInterval(timer);
  }, [isPlayingReplay]);

  const baseCentresMapData: any[] = [
    { id: 'c7', code: 'CENTRE-07', name: 'Kembhavi Procurement Centre', district: 'Yadgir', latitude: 16.634, longitude: 76.532, status: 'HIGH_LOAD', queueCount: 46, etaMinutes: 165, capacityPercent: 86, bottleneck: 'QUALITY', recommendedAction: 'Deploy +1 Quality Inspector to reduce wait time by 76 mins' },
    { id: 'c1', code: 'CENTRE-01', name: 'Shorapur Hub', district: 'Yadgir', latitude: 16.518, longitude: 76.758, status: 'NORMAL', queueCount: 14, etaMinutes: 28, capacityPercent: 38, bottleneck: 'WEIGHMENT', recommendedAction: 'Capacity optimal' },
    { id: 'c2', code: 'CENTRE-02', name: 'Shahapur Central Mandi', district: 'Yadgir', latitude: 16.702, longitude: 76.840, status: 'NORMAL', queueCount: 18, etaMinutes: 34, capacityPercent: 42, bottleneck: 'AUTHENTICATION', recommendedAction: 'Capacity optimal' },
    { id: 'c3', code: 'CENTRE-03', name: 'Yadgir Main Yard', district: 'Yadgir', latitude: 16.764, longitude: 77.135, status: 'MODERATE', queueCount: 31, etaMinutes: 66, capacityPercent: 64, bottleneck: 'QUALITY', recommendedAction: 'Monitor quality queue' },
    { id: 'c4', code: 'CENTRE-04', name: 'Gurmatkal Sub-market', district: 'Yadgir', latitude: 16.865, longitude: 77.382, status: 'NORMAL', queueCount: 10, etaMinutes: 20, capacityPercent: 25, bottleneck: 'WEIGHMENT', recommendedAction: 'Capacity optimal' },
  ];

  const totalLiveAdded = Object.values(liveBookingCounts).reduce((sum, n) => sum + n, 0);
  const centresMapData = baseCentresMapData.map((c) => ({
    ...c,
    queueCount: c.queueCount + (liveBookingCounts[c.id] || 0),
  }));

  const activeCentre = centresMapData.find((c) => c.id === activeCentreId) || centresMapData[0];
  const activeProfile = centreOperationalProfiles[activeCentre.id] || centreOperationalProfiles.c7;

  const simulationResult = useMemo(() => {
    const baseInsp = Math.max(activeProfile.baseResources.inspectors, 1);
    const baseScales = Math.max(activeProfile.baseResources.scales, 1);
    const baseOps = Math.max(activeProfile.baseResources.operators, 1);

    const baseQualityRate = (baseInsp * 60) / 12;
    const baseWeighRate = (baseScales * 60) / 8;
    const baseAuthRate = (baseOps * 60) / 3;
    const baseThroughput = Math.min(baseQualityRate, baseWeighRate, baseAuthRate);
    const baseEtaMinutes = Math.round((activeProfile.workloadUnits / Math.max(baseThroughput, 1)) * 60);

    let baseBottleneck = 'QUALITY';
    if (baseWeighRate < baseQualityRate && baseWeighRate < baseAuthRate) baseBottleneck = 'WEIGHMENT';
    if (baseAuthRate < baseQualityRate && baseAuthRate < baseWeighRate) baseBottleneck = 'AUTHENTICATION';

    const simInsp = Math.max(baseInsp + simParams.inspectorsChange, 1);
    const simScales = Math.max(baseScales + simParams.scalesChange, 1);
    const simOps = Math.max(baseOps + simParams.operatorsChange, 1);
    const simWorkload = Math.max(activeProfile.workloadUnits - simParams.farmerArrivalShiftCount * 1.5, 1);

    const simQualityRate = (simInsp * 60) / 12;
    const simWeighRate = (simScales * 60) / 8;
    const simAuthRate = (simOps * 60) / 3;
    const simThroughput = Math.min(simQualityRate, simWeighRate, simAuthRate);
    const simEtaMinutes = Math.round((simWorkload / Math.max(simThroughput, 1)) * 60);

    let simBottleneck = 'QUALITY';
    if (simWeighRate < simQualityRate && simWeighRate < simAuthRate) simBottleneck = 'WEIGHMENT';
    if (simAuthRate < simQualityRate && simAuthRate < simWeighRate) simBottleneck = 'AUTHENTICATION';

    const waitDeltaMinutes = simEtaMinutes - baseEtaMinutes;
    const percentImprovement = baseEtaMinutes > 0
      ? Math.max(Math.round(((baseEtaMinutes - simEtaMinutes) / baseEtaMinutes) * 100), 0)
      : 0;

    return {
      baseline: {
        etaMinutes: baseEtaMinutes,
        bottleneck: baseBottleneck,
        throughputPerHour: Math.round(baseThroughput * 10) / 10,
        utilizationPercent: activeCentre.capacityPercent,
      },
      simulated: {
        etaMinutes: simEtaMinutes,
        bottleneck: simBottleneck,
        throughputPerHour: Math.round(simThroughput * 10) / 10,
        utilizationPercent: Math.min(Math.max(activeCentre.capacityPercent - simParams.farmerArrivalShiftCount * 2, 15), 98),
      },
      waitDeltaMinutes,
      percentImprovement,
      summary: waitDeltaMinutes < 0
        ? `Simulation predicts ETA at ${activeCentre.name} drops from ${baseEtaMinutes}m to ${simEtaMinutes}m (${Math.abs(waitDeltaMinutes)} minutes saved!).`
        : `Operational adjustment evaluated for ${activeCentre.name}. Projected ETA: ${simEtaMinutes}m.`,
      recommendedActions: [activeProfile.recommendedAction],
    };
  }, [activeCentre, activeProfile, simParams]);

  const handleOpenOperationalDashboard = (centreId: string) => {
    setActiveCentreId(centreId);
    setOperationalTab('TWIN');
    window.setTimeout(() => {
      operationalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const replayTimeline = [
    { hour: '09:00 AM', queue: 15, bottleneck: 'AUTHENTICATION', status: 'NORMAL' },
    { hour: '10:00 AM', queue: 42, bottleneck: 'QUALITY', status: 'HIGH_LOAD' },
    { hour: '11:00 AM', queue: 67, bottleneck: 'QUALITY', status: 'HIGH_LOAD' },
    { hour: '12:00 PM', queue: 85, bottleneck: 'QUALITY (Inspector Away)', status: 'CRITICAL' },
    { hour: '01:00 PM', queue: 92, bottleneck: 'QUALITY', status: 'CRITICAL' },
    { hour: '02:00 PM', queue: 48, bottleneck: 'WEIGHMENT (Backup Inspector Deployed)', status: 'MODERATE' },
    { hour: '03:00 PM', queue: 22, bottleneck: 'DOCUMENTATION', status: 'NORMAL' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {activeCallNotice && (
        <div className="bg-amber-950/80 border border-amber-500 rounded-xl p-3 text-xs text-amber-100 flex items-center justify-between shadow-lg">
          <span className="flex items-center gap-2">
            <PhoneCall className="w-4 h-4 text-amber-400 animate-bounce shrink-0" />
            Live Phone Call in Progress ({activeCallNotice.callerPhone}) • Step:{' '}
            <strong className="font-mono text-amber-300">{activeCallNotice.step}</strong>
          </span>
          <span className="text-[10px] font-mono text-amber-300">{activeCallNotice.provider}</span>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
          <span className="text-[10px] text-emerald-400 block font-medium">TOTAL CENTRES</span>
          <span className="text-xl font-bold font-mono text-white">20</span>
        </div>
        <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
          <span className="text-[10px] text-emerald-400 block font-medium">ACTIVE CENTRES</span>
          <span className="text-xl font-bold font-mono text-emerald-400">20</span>
        </div>
        <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
          <span className="text-[10px] text-emerald-400 block font-medium">FARMERS TODAY</span>
          <span className="text-xl font-bold font-mono text-white">{500 + totalLiveAdded}</span>
        </div>
        <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
          <span className="text-[10px] text-amber-400 block font-medium">WAITING QUEUE</span>
          <span className="text-xl font-bold font-mono text-amber-400">{246 + totalLiveAdded}</span>
        </div>
        <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
          <span className="text-[10px] text-emerald-400 block font-medium">AVG WAIT TIME</span>
          <span className="text-xl font-bold font-mono text-white">42m</span>
        </div>
        <div className="bg-[#0b1311]/90 p-3.5 rounded-xl border border-emerald-800/60">
          <span className="text-[10px] text-emerald-400 block font-medium">PROCURED LOAD</span>
          <span className="text-xl font-bold font-mono text-emerald-400">12,450 qtl</span>
        </div>
        <div className="bg-red-950/40 p-3.5 rounded-xl border border-red-800/60 col-span-2 sm:col-span-1">
          <span className="text-[10px] text-red-300 block font-medium">CONGESTED</span>
          <span className="text-xl font-bold font-mono text-red-400">1 Centre</span>
        </div>
      </div>

      <DistrictMap
        centres={centresMapData}
        selectedCentreId={activeCentreId}
        onSelectCentre={(id) => setActiveCentreId(id)}
        onOpenOperationalDashboard={handleOpenOperationalDashboard}
      />

      <div ref={operationalSectionRef} className="scroll-mt-24 space-y-6">
        <div className="bg-emerald-950/70 border border-emerald-700/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-900/80 border border-emerald-600 flex items-center justify-center text-emerald-300 shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-bold bg-emerald-900 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded">
                  {activeCentre.code}
                </span>
                <h2 className="text-sm sm:text-base font-bold text-white font-mono">
                  OPERATIONAL DASHBOARD — {activeCentre.name.toUpperCase()}
                </h2>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  activeCentre.status === 'HIGH_LOAD' || activeCentre.status === 'CRITICAL'
                    ? 'bg-red-950 text-red-400 border-red-800'
                    : activeCentre.status === 'MODERATE'
                    ? 'bg-amber-950 text-amber-400 border-amber-800'
                    : 'bg-emerald-950 text-emerald-400 border-emerald-800'
                }`}>
                  {activeCentre.status}
                </span>
              </div>
              <p className="text-xs text-emerald-300/80 mt-0.5">
                Live Queue: <strong className="text-white font-mono">{activeCentre.queueCount}</strong> | ETA: <strong className="text-white font-mono">{activeCentre.etaMinutes}m</strong> | Bottleneck: <strong className="text-amber-300 font-mono">{activeProfile.primaryBottleneck}</strong>
              </p>
            </div>
          </div>

          <div className="bg-[#0b1311] p-1 rounded-xl border border-emerald-900 flex items-center gap-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setOperationalTab('TWIN')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                operationalTab === 'TWIN'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Digital Twin & Radar
            </button>
            <button
              type="button"
              onClick={() => setOperationalTab('CONSOLE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                operationalTab === 'CONSOLE'
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-emerald-300 hover:text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Station Queue & QR Console
            </button>
          </div>
        </div>

        {operationalTab === 'TWIN' ? (
          <div className="space-y-6">
            <BottleneckRadar
              primaryBottleneck={activeProfile.primaryBottleneck}
              impactMinutes={activeProfile.impactMinutes}
              recommendedAction={activeProfile.recommendedAction}
              stages={activeProfile.stages}
              onDeployStaff={() => {
                setSimParams((prev) => ({ ...prev, inspectorsChange: prev.inspectorsChange + 1 }));
              }}
            />

            <DigitalTwin2D
              centreName={activeCentre.name}
              activeToken={activeProfile.activeToken}
              qualityInspectorOnline={activeProfile.qualityInspectorOnline}
              weighbridgeOnline={activeProfile.weighbridgeOnline}
              stageQueues={{
                AUTHENTICATION: activeProfile.stages.AUTHENTICATION.queueSize,
                QUALITY: activeProfile.stages.QUALITY.queueSize,
                WEIGHMENT: activeProfile.stages.WEIGHMENT.queueSize,
                DOCUMENTATION: activeProfile.stages.DOCUMENTATION.queueSize,
                LOADING: activeProfile.stages.LOADING.queueSize,
              }}
            />

            <SimulationLab
              centreName={activeCentre.name}
              simulationResult={simulationResult}
              onRunSimulation={(params) => setSimParams(params)}
            />
          </div>
        ) : (
          <OperatorDashboard
            key={activeCentre.id}
            centreCode={activeCentre.code}
            centreName={activeCentre.name}
            totalFarmersToday={activeProfile.totalFarmersToday}
            waitingCount={activeCentre.queueCount}
            avgWaitMinutes={activeCentre.etaMinutes}
            throughputRate={activeProfile.throughputRate}
          />
        )}
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-emerald-900/50 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-emerald-900/40">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2 font-mono">
              <Clock className="w-4 h-4 text-emerald-400" />
              HISTORICAL DIGITAL TWIN REPLAY
            </h3>
            <p className="text-xs text-emerald-300/80">Scrub timeline to analyze morning bottleneck formation and queue recovery</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlayingReplay(!isPlayingReplay)}
              className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow"
            >
              {isPlayingReplay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlayingReplay ? 'Pause Replay' : 'Play 10x Replay'}
            </button>
          </div>
        </div>

        <div className="bg-[#0b1311]/90 p-4 rounded-xl border border-emerald-800/60 space-y-3">
          <div className="flex items-center justify-between font-mono text-xs text-emerald-300">
            <span>09:00 AM</span>
            <span className="text-amber-400 font-bold">Current Replay Frame: {replayTimeline[replayHour - 9]?.hour || '12:00 PM'}</span>
            <span>03:00 PM</span>
          </div>

          <input
            type="range"
            min="9"
            max="15"
            value={replayHour}
            onChange={(e) => setReplayHour(parseInt(e.target.value))}
            className="w-full accent-emerald-500 cursor-pointer"
          />

          <div className="bg-emerald-950/60 p-3 rounded-lg border border-emerald-800 flex items-center justify-between text-xs">
            <span className="text-emerald-300">Queue snapshot: <strong className="text-white font-mono">{replayTimeline[replayHour - 9]?.queue} farmers</strong></span>
            <span className="text-amber-300 font-mono">Bottleneck: <strong>{replayTimeline[replayHour - 9]?.bottleneck}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
