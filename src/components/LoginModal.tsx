import React, { useState } from 'react';
import { Lock, ArrowRight, AlertCircle, Building, Smartphone, Truck } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { email: string; name: string; role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN'; token: string }) => void;
  initialRole?: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess, initialRole = 'CENTRE_OPERATOR' }) => {
  const [selectedRole, setSelectedRole] = useState<'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN'>(initialRole);
  const [email, setEmail] = useState('operator@demo.com');
  const [password, setPassword] = useState('password123');
  const [securityPin, setSecurityPin] = useState('8921');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleRoleTabChange = (role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN') => {
    setSelectedRole(role);
    setErrorMsg('');
    if (role === 'FARMER') {
      setEmail('farmer@demo.com');
    } else if (role === 'CENTRE_OPERATOR') {
      setEmail('operator@demo.com');
    } else if (role === 'DISTRICT_ADMIN') {
      setEmail('admin@demo.com');
    } else if (role === 'SUPER_ADMIN') {
      setEmail('superadmin@demo.com');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    setTimeout(() => {
      setIsLoading(false);

      if (password !== 'password123') {
        setErrorMsg('Invalid credentials. Demo password is: password123');
        return;
      }

      let name = 'Ramesh Gowda';
      if (selectedRole === 'CENTRE_OPERATOR') name = 'Suresh Patil (Centre Operator)';
      if (selectedRole === 'DISTRICT_ADMIN') name = 'Dr. Anita Rao (District Officer)';
      if (selectedRole === 'SUPER_ADMIN') name = 'System Super Admin';

      onLoginSuccess({
        email,
        name,
        role: selectedRole,
        token: `mock-jwt-token-${Date.now()}`
      });
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-[#12201c] border border-emerald-700/60 rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-emerald-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-950 border border-emerald-700 flex items-center justify-center text-emerald-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-mono">SECURE AUTHENTICATION GATEWAY</h2>
              <p className="text-xs text-emerald-400/80">Role-Based Access Control (RBAC) Portal</p>
            </div>
          </div>
          <button onClick={onClose} className="text-emerald-400 hover:text-white font-mono text-xs">
            ✕
          </button>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-[#0b1311] p-1 rounded-xl border border-emerald-900">
          <button
            type="button"
            onClick={() => handleRoleTabChange('FARMER')}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
              selectedRole === 'FARMER' ? 'bg-emerald-600 text-white shadow' : 'text-emerald-300 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Farmer
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabChange('CENTRE_OPERATOR')}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
              selectedRole === 'CENTRE_OPERATOR' ? 'bg-amber-600 text-white shadow' : 'text-emerald-300 hover:text-white'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            Operator
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabChange('DISTRICT_ADMIN')}
            className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
              selectedRole === 'DISTRICT_ADMIN' ? 'bg-emerald-700 text-white shadow' : 'text-emerald-300 hover:text-white'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            District Admin
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="bg-red-950/60 border border-red-700/60 rounded-xl p-3 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-emerald-300 block mb-1 font-mono">Official Email / User Identifier</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-emerald-300 block mb-1 font-mono">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2.5 text-white font-mono"
            />
          </div>

          {selectedRole !== 'FARMER' && (
            <div>
              <label className="text-emerald-300 block mb-1 font-mono">Security Authorization PIN (2FA Simulation)</label>
              <input
                type="text"
                value={securityPin}
                onChange={(e) => setSecurityPin(e.target.value)}
                className="w-full bg-[#0b1311] border border-emerald-800 rounded-lg p-2.5 text-white font-mono"
              />
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 rounded-xl font-bold text-xs text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                selectedRole === 'CENTRE_OPERATOR'
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isLoading ? 'Authenticating Credentials...' : `Authenticate as ${selectedRole.replace('_', ' ')}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Quick Fill Demo Credentials */}
        <div className="bg-[#0b1311]/90 rounded-xl p-3 border border-emerald-900 text-[11px] space-y-1.5">
          <span className="text-emerald-400 font-bold block">1-Click Quick Demo Access:</span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleRoleTabChange('FARMER')}
              className="bg-emerald-950 hover:bg-emerald-900 text-emerald-300 px-2.5 py-1 rounded border border-emerald-800"
            >
              Farmer Quick Login
            </button>
            <button
              type="button"
              onClick={() => handleRoleTabChange('CENTRE_OPERATOR')}
              className="bg-amber-950 hover:bg-amber-900 text-amber-300 px-2.5 py-1 rounded border border-amber-800"
            >
              Operator Quick Login
            </button>
            <button
              type="button"
              onClick={() => handleRoleTabChange('DISTRICT_ADMIN')}
              className="bg-emerald-950 hover:bg-emerald-900 text-emerald-300 px-2.5 py-1 rounded border border-emerald-800"
            >
              District Admin Quick Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
