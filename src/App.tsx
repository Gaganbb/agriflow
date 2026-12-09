import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { GovernmentAdapterBadge } from './components/GovernmentAdapterBadge';
import { LoginModal } from './components/LoginModal';
import { LandingPage } from './pages/LandingPage';
import { FarmerDashboard } from './pages/FarmerDashboard';
import { OperatorDashboard } from './pages/OperatorDashboard';
import { DistrictDashboard } from './pages/DistrictDashboard';
import { DemoControlPanel } from './pages/DemoControlPanel';

interface UserSession {
  email: string;
  name: string;
  role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  token: string;
}

export function App() {
  const [currentRole, setCurrentRole] = useState<'LANDING' | 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN' | 'DEMO'>('LANDING');
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [requestedLoginRole, setRequestedLoginRole] = useState<'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN'>('CENTRE_OPERATOR');

  const handleOpenLogin = (role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN' = 'CENTRE_OPERATOR') => {
    setRequestedLoginRole(role);
    setIsLoginOpen(true);
  };

  const handleLoginSuccess = (user: UserSession) => {
    setCurrentUser(user);
    setCurrentRole(user.role);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentRole('LANDING');
  };

  return (
    <div className="min-h-screen bg-[#0b1311] text-emerald-100 flex flex-col font-sans">
      <Navbar
        currentRole={currentRole === 'LANDING' ? 'FARMER' : (currentRole === 'DEMO' ? 'DISTRICT_ADMIN' : currentRole)}
        currentUser={currentUser}
        onRoleChange={(role) => {
          if ((role === 'CENTRE_OPERATOR' || role === 'DISTRICT_ADMIN') && (!currentUser || (currentUser.role !== role && currentUser.role !== 'SUPER_ADMIN'))) {
            handleOpenLogin(role);
          } else {
            setCurrentRole(role);
          }
        }}
        onOpenLogin={handleOpenLogin}
        onLogout={handleLogout}
        onOpenDemo={() => setCurrentRole('DEMO')}
      />

      <GovernmentAdapterBadge />

      <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">
        {currentRole === 'LANDING' && (
          <LandingPage
            onNavigateRole={(role) => {
              if ((role === 'CENTRE_OPERATOR' || role === 'DISTRICT_ADMIN') && (!currentUser || currentUser.role !== role)) {
                handleOpenLogin(role);
              } else {
                setCurrentRole(role);
              }
            }}
            onOpenDemo={() => setCurrentRole('DEMO')}
          />
        )}

        {currentRole === 'FARMER' && <FarmerDashboard />}

        {currentRole === 'CENTRE_OPERATOR' && (
          currentUser?.role === 'CENTRE_OPERATOR' || currentUser?.role === 'SUPER_ADMIN' ? (
            <OperatorDashboard />
          ) : (
            <div className="text-center space-y-4 py-16 glass-panel rounded-2xl p-8 max-w-md mx-auto border border-amber-800">
              <h2 className="text-xl font-bold text-amber-400 font-mono">AUTHENTICATION REQUIRED</h2>
              <p className="text-xs text-emerald-300">
                Centre Operator access is restricted to authorized operators. Please log in with operator credentials.
              </p>
              <button
                onClick={() => handleOpenLogin('CENTRE_OPERATOR')}
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow"
              >
                Authenticate Operator Account
              </button>
            </div>
          )
        )}

        {currentRole === 'DISTRICT_ADMIN' && (
          currentUser?.role === 'DISTRICT_ADMIN' || currentUser?.role === 'SUPER_ADMIN' ? (
            <DistrictDashboard />
          ) : (
            <div className="text-center space-y-4 py-16 glass-panel rounded-2xl p-8 max-w-md mx-auto border border-emerald-800">
              <h2 className="text-xl font-bold text-emerald-400 font-mono">ADMINISTRATOR ACCESS RESTRICTED</h2>
              <p className="text-xs text-emerald-300">
                District Command Centre is restricted to authorized government officers. Please log in with admin credentials.
              </p>
              <button
                onClick={() => handleOpenLogin('DISTRICT_ADMIN')}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow"
              >
                Authenticate Admin Account
              </button>
            </div>
          )
        )}

        {currentRole === 'SUPER_ADMIN' && <DistrictDashboard />}
        {currentRole === 'DEMO' && <DemoControlPanel />}
      </main>

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        initialRole={requestedLoginRole}
      />

      <footer className="border-t border-emerald-900/40 py-6 text-center text-xs text-emerald-400/60 font-mono">
        AGRI-FLOW — Smart Agricultural Procurement Flow Optimization Platform (SIH 26032)
      </footer>
    </div>
  );
}

export default App;
