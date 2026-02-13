
import React, { useState, useEffect, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Layout, Map, Truck, Package, Bell, Settings, LogOut, User as UserIcon, Navigation, ShieldCheck, AlertCircle, Users } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import Deliveries from './pages/Deliveries';
import PublicTrack from './pages/PublicTrack';
import UsersPage from './pages/Users';
import * as api from './src/api';

export const AuthContext = React.createContext<{
  user: any;
  login: (email: string, pass: string) => Promise<boolean>;
  register: (data: any) => Promise<void>;
  logout: () => void;
}>({ user: null, login: async () => false, register: async () => {}, logout: () => {} });

const App: React.FC = () => {
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (email: string, pass: string): Promise<boolean> => {
    try {
      const userData = await api.login(email, pass);
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      return true;
    } catch (err) {
      console.error('Login error:', err);
      return false;
    }
  };

  const register = async (data: any) => {
    await api.register(data.email, data.password, data.name, data.role);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/appRastroCarga" replace />} />
          <Route path="/appRastroCarga" element={user ? <AdminLayout /> : <Navigate to="/appRastroCarga/login" />}>
            <Route index element={<Dashboard />} />
            <Route path="deliveries" element={<Deliveries />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="settings" element={<div className="p-8">Configurações</div>} />
          </Route>
          <Route path="/appRastroCarga/login" element={!user ? <Login /> : <Navigate to="/appRastroCarga" />} />
          <Route path="/appRastroCarga/signup" element={!user ? <Signup /> : <Navigate to="/appRastroCarga" />} />
          <Route path="/appRastroCarga/forgot-password" element={<ForgotPassword />} />
          <Route path="/appRastroCarga/track/:token" element={<PublicTrack />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};

const AdminLayout: React.FC = () => {
  const { user, logout } = useContext(AuthContext);
  const [tracking, setTracking] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    let watchId: number;

    const startWatching = (highAccuracy: boolean) => {
      return navigator.geolocation.watchPosition(
        (pos) => {
          setGpsError(null);
          const pings = JSON.parse(localStorage.getItem('live_pings') || '{}');
          pings[user.id] = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            speed: pos.coords.speed || 0,
            timestamp: Date.now(),
            name: user.name
          };
          localStorage.setItem('live_pings', JSON.stringify(pings));
        },
        (err) => {
          console.error("Erro GPS detalhado:", err);
          
          if (err.code === 1) {
            setGpsError("Permissão negada. Ative a localização no navegador.");
            setTracking(false);
          } else if (err.code === 3 && highAccuracy) {
            console.log("Tentando fallback para baixa precisão...");
            watchId = startWatching(false);
          } else {
            setGpsError("Sinal de GPS fraco ou indisponível.");
            setTracking(false);
          }
        },
        { 
          enableHighAccuracy: highAccuracy, 
          timeout: 10000, 
          maximumAge: 0 
        }
      );
    };

    if (tracking) {
      watchId = startWatching(true);
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [tracking, user]);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6 text-xl font-bold flex items-center gap-2">
          <Truck className="text-blue-400" />
          <span>RastroCarga <span className="text-blue-400 text-sm">PRO</span></span>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-4">
          <NavItem to="/appRastroCarga" icon={<Layout size={20} />} label="Mapa ao Vivo" />
          <NavItem to="/appRastroCarga/deliveries" icon={<Package size={20} />} label="Entregas" />
          {(user?.role === 'ADMIN_GLOBAL' || user?.role === 'GESTOR') && (
            <NavItem to="/appRastroCarga/users" icon={<Users size={20} />} label="Usuários" />
          )}
          <NavItem to="/appRastroCarga/settings" icon={<Settings size={20} />} label="Configurações" />
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className={`mb-4 p-3 rounded-xl border transition-all ${tracking ? 'bg-green-500/10 border-green-500/50' : 'bg-slate-800 border-slate-700'}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rastreamento</span>
              <div className={`w-2 h-2 rounded-full ${tracking ? 'bg-green-500 animate-pulse' : 'bg-slate-500'}`} />
            </div>
            
            {gpsError && (
              <div className="mb-2 p-2 bg-red-500/20 border border-red-500/40 rounded text-[10px] text-red-200 flex gap-1.5 items-start">
                <AlertCircle size={12} className="shrink-0 mt-0.5" />
                <span>{gpsError}</span>
              </div>
            )}

            <button 
              onClick={() => {
                setGpsError(null);
                setTracking(!tracking);
              }}
              className={`w-full py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${tracking ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
            >
              <Navigation size={14} />
              {tracking ? 'Parar Compartilhamento' : 'Compartilhar GPS'}
            </button>
          </div>

          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center font-bold">{user?.name[0]}</div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 uppercase font-bold">{user?.role || 'Usuário'}</p>
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-2 w-full p-2 text-slate-400 hover:text-white rounded-lg transition-colors"><LogOut size={18} /><span>Sair</span></button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2 text-slate-400">
            <ShieldCheck size={18} className="text-blue-500" />
            <span className="text-xs font-bold uppercase tracking-widest">Sessão Segura: {user?.org_name}</span>
          </div>
          <div className="relative"><Bell className="text-slate-400 cursor-pointer" /><span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full">!</span></div>
        </header>
        <div className="flex-1 overflow-auto bg-slate-100"><Routes><Route index element={<Dashboard />} /><Route path="deliveries" element={<Deliveries />} /></Routes></div>
      </main>
    </div>
  );
};

const NavItem: React.FC<{ to: string, icon: React.ReactNode, label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
      {icon}<span>{label}</span>
    </Link>
  );
};

export default App;
