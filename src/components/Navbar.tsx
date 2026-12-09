import React from 'react';
import { Activity, Truck, Smartphone, Building, RefreshCw, Lock, LogOut, ShieldCheck } from 'lucide-react';

interface UserSession {
  email: string;
  name: string;
  role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  token: string;
}

interface NavbarProps {
  currentRole: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  currentUser: UserSession | null;
  onRoleChange: (role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN') => void;
  onOpenLogin: (requestedRole?: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN') => void;
  onLogout: () => void;
  onOpenDemo: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  currentUser,
  onRoleChange,
  onOpenLogin,
  onLogout,
  onOpenDemo,
}) => {
  return (
    <header className="bg-[#12201c]/90 backdrop-blur-md border-b border-emerald-900/40 sticky top-0 z-50 px-4 lg:px-8 py-3.5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand & Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-900/30">
            <Activity className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white font-mono">AGRI<span className="text-emerald-400">-FLOW</span></h1>
              <span className="bg-emerald-950/80 text-emerald-400 text-xs px-2 py-0.5 rounded border border-emerald-800 font-medium">SIH 26032</span>
            </div>
            <p className="text-xs text-emerald-400/70 font-medium">From Token-Based to Flow-Based Procurement</p>
          </div>
        </div>

        {/* Role Selector & Login Access */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          
          <div className="bg-[#0b1311] p-1 rounded-xl border border-emerald-900/50 flex items-center gap-1">
            <button
              onClick={() => onRoleChange('FARMER')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentRole === 'FARMER'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                  : 'text-emerald-300 hover:text-white hover:bg-emerald-950/50'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Farmer App
            </button>

            <button
              onClick={() => {
                if (currentUser?.role === 'CENTRE_OPERATOR' || currentUser?.role === 'SUPER_ADMIN') {
                  onRoleChange('CENTRE_OPERATOR');
                } else {
                  onOpenLogin('CENTRE_OPERATOR');
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentRole === 'CENTRE_OPERATOR'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-900/40 font-bold'
                  : 'text-emerald-300 hover:text-white hover:bg-emerald-950/50'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              Operator Access
              {currentUser?.role !== 'CENTRE_OPERATOR' && currentUser?.role !== 'SUPER_ADMIN' && (
                <Lock className="w-3 h-3 text-amber-400 ml-0.5" />
              )}
            </button>

            <button
              onClick={() => {
                if (currentUser?.role === 'DISTRICT_ADMIN' || currentUser?.role === 'SUPER_ADMIN') {
                  onRoleChange('DISTRICT_ADMIN');
                } else {
                  onOpenLogin('DISTRICT_ADMIN');
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentRole === 'DISTRICT_ADMIN'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40 font-bold'
                  : 'text-emerald-300 hover:text-white hover:bg-emerald-950/50'
              }`}
            >
              <Building className="w-3.5 h-3.5" />
              District Admin
              {currentUser?.role !== 'DISTRICT_ADMIN' && currentUser?.role !== 'SUPER_ADMIN' && (
                <Lock className="w-3 h-3 text-emerald-400 ml-0.5" />
              )}
            </button>
          </div>

          {/* User Session Profile / Login Trigger */}
          {currentUser ? (
            <div className="flex items-center gap-2 bg-[#0b1311] px-3 py-1 rounded-xl border border-emerald-800 text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <div>
                <span className="font-bold text-white block truncate max-w-[120px]">{currentUser.name}</span>
                <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase">{currentUser.role}</span>
              </div>
              <button
                onClick={onLogout}
                title="Logout Session"
                className="p-1 hover:bg-emerald-900 text-emerald-400 hover:text-white rounded ml-1"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onOpenLogin('CENTRE_OPERATOR')}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow transition-all border border-emerald-500"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin/Operator Login
            </button>
          )}

          <button
            onClick={onOpenDemo}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-md shadow-amber-950/40 transition-all border border-amber-500/40"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            /demo Hero Lab
          </button>

        </div>
      </div>
    </header>
  );
};
