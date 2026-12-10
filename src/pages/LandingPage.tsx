import React from 'react';
import { Activity, ArrowRight, Cpu, BarChart2, Navigation, Truck } from 'lucide-react';

interface LandingPageProps {
  onNavigateRole: (role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigateRole }) => {
  return (
    <div className="space-y-16 pb-16">
      <div className="text-center space-y-6 pt-8 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-emerald-950/80 border border-emerald-800 text-emerald-300 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          Karnataka Agricultural Procurement Network
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-white font-mono tracking-tight leading-tight">
          AGRI<span className="text-emerald-400">-FLOW</span>
        </h1>

        <p className="text-lg sm:text-xl font-medium text-emerald-200">
          Know When to Leave. Know When You&apos;ll Be Served.
        </p>

        <p className="text-sm text-emerald-300/80 max-w-2xl mx-auto leading-relaxed">
          Real-time procurement centre orchestration for shorter waiting times, smarter capacity management, leave-home departure intelligence, and predictive bottleneck prevention.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <button
            onClick={() => onNavigateRole('FARMER')}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-emerald-950/50 transition-all flex items-center gap-2 text-sm cursor-pointer"
          >
            Farmer Portal &amp; Slot Booking
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => onNavigateRole('CENTRE_OPERATOR')}
            className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-amber-950/50 transition-all text-sm flex items-center gap-2 cursor-pointer"
          >
            <Truck className="w-4 h-4" />
            Operator Station Console
          </button>

          <button
            onClick={() => onNavigateRole('DISTRICT_ADMIN')}
            className="bg-[#12201c] hover:bg-emerald-950/80 text-emerald-200 font-bold px-6 py-3 rounded-xl border border-emerald-800 transition-all text-sm cursor-pointer"
          >
            District Command Centre
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
        <div className="glass-panel p-5 rounded-2xl text-center border border-emerald-900/50">
          <span className="text-3xl font-black font-mono text-white">20</span>
          <span className="text-xs text-emerald-300/80 block mt-1">Karnataka Centres Online</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl text-center border border-emerald-900/50">
          <span className="text-3xl font-black font-mono text-emerald-400">76m</span>
          <span className="text-xs text-emerald-300/80 block mt-1">Average Wait Saved</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl text-center border border-emerald-900/50">
          <span className="text-3xl font-black font-mono text-white">100%</span>
          <span className="text-xs text-emerald-300/80 block mt-1">Capacity-Aware Scheduling</span>
        </div>
        <div className="glass-panel p-5 rounded-2xl text-center border border-emerald-900/50">
          <span className="text-3xl font-black font-mono text-emerald-400">2D</span>
          <span className="text-xs text-emerald-300/80 block mt-1">Operational Digital Twin</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-emerald-900/50 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white font-mono">Multi-Stage Flow & Bottleneck Radar</h3>
          <p className="text-xs text-emerald-300/80 leading-relaxed">
            Models authentication, quality grading, weighbridge, and DBT documentation as connected operational stages to pinpoint bottleneck locations in real time.
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-emerald-900/50 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-950 border border-amber-700 flex items-center justify-center text-amber-400">
            <Navigation className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white font-mono">Leave-Home Departure Intelligence</h3>
          <p className="text-xs text-emerald-300/80 leading-relaxed">
            Farmers do not wait physically at the centre. Agri-Flow calculates optimal departure times based on transport mode and live queue movement rates.
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-emerald-900/50 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-sky-950 border border-sky-700 flex items-center justify-center text-sky-400">
            <BarChart2 className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-white font-mono">What-If Simulation & Load Balancer</h3>
          <p className="text-xs text-emerald-300/80 leading-relaxed">
            District administrators can simulate equipment failure, staff additions, or reroute bookings between procurement centres to prevent congestion.
          </p>
        </div>
      </div>
    </div>
  );
};
