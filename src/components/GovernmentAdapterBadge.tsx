import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const GovernmentAdapterBadge: React.FC = () => {
  return (
    <div className="bg-[#12201c]/90 border-b border-emerald-900/50 py-1.5 px-4 text-center">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-[11px] text-emerald-300 font-mono">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span className="font-bold text-white uppercase">Government Integration Adapter — Prototype</span>
        <span className="hidden md:inline text-emerald-400/70">|</span>
        <span className="hidden md:inline text-emerald-300/80">Simulated FRUITS, FAPSS, DBT, PFMS, Aadhaar Vault & SMS API Gateways</span>
      </div>
    </div>
  );
};
