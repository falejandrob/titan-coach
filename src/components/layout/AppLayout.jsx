/* eslint-disable no-unused-vars */
import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, User, LogOut, Apple, Camera, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { ScannerOverlay } from '../ui/ScannerOverlay';

export default function AppLayout() {
  const { logout } = useAuth();
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };
  const location = useLocation();
  const [isScannerOpen, setIsScannerOpen] = React.useState(false);

  const navItems = [
    { path: '/dashboard', icon: <LayoutDashboard size={24} />, label: 'Plan' },
    { path: '/progress', icon: <TrendingUp size={24} />, label: 'Progreso' },
    { path: '/nutrition', icon: <Apple size={24} />, label: 'Nutrición' },
    { path: '/profile', icon: <User size={24} />, label: 'Perfil' },
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-64">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-black fixed inset-y-0 left-0 border-r border-white/5 z-50">
        <div className="p-8 pb-4">
          <h1 className="text-2xl font-black text-white tracking-tighter">
            TITAN<span className="text-blue-500">COACH</span>
          </h1>
          <p className="text-xs text-gray-500 font-mono mt-1">v4.0.0 (Gym Tracker Edition)</p>
        </div>
        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className="relative flex items-center gap-4 px-4 py-4 rounded-xl transition-colors group"
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-white/10 rounded-xl"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <div className={`relative z-10 ${isActive ? 'text-blue-400' : 'text-gray-500 group-hover:text-white'}`}>
                  {item.icon}
                </div>
                <span className={`relative z-10 font-bold ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-white'}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
        
        {/* Desktop Scanner FAB */}
        <div className="px-6 py-4">
          <button
            onClick={() => setIsScannerOpen(true)}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl py-4 flex flex-col items-center justify-center gap-2 shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all cursor-pointer hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] active:scale-95"
          >
            <Camera size={28} />
            <span className="font-bold text-sm tracking-wide">Escanear Comida</span>
          </button>
        </div>

        <div className="p-6">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-left text-red-500 hover:bg-red-500/10 rounded-xl transition font-bold"
          >
            <LogOut size={20} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-black/80 backdrop-blur-2xl border-t border-white/10 flex justify-around items-end px-1 pb-[max(env(safe-area-inset-bottom),16px)] h-20 z-50">
        <Link to="/dashboard" className="relative flex flex-col items-center justify-center gap-1 p-2 w-14 mb-1">
          {location.pathname.startsWith('/dashboard') && (
            <motion.div layoutId="activeMobileTab" className="absolute inset-0 bg-white/10 rounded-xl" />
          )}
          <LayoutDashboard size={22} className={`relative z-10 ${location.pathname.startsWith('/dashboard') ? 'text-blue-400' : 'text-gray-500'}`} />
          <span className={`relative z-10 text-[9px] font-bold ${location.pathname.startsWith('/dashboard') ? 'text-white' : 'text-gray-500'}`}>Plan</span>
        </Link>

        <Link to="/progress" className="relative flex flex-col items-center justify-center gap-1 p-2 w-14 mb-1">
          {location.pathname.startsWith('/progress') && (
            <motion.div layoutId="activeMobileTab" className="absolute inset-0 bg-white/10 rounded-xl" />
          )}
          <TrendingUp size={22} className={`relative z-10 ${location.pathname.startsWith('/progress') ? 'text-blue-400' : 'text-gray-500'}`} />
          <span className={`relative z-10 text-[9px] font-bold ${location.pathname.startsWith('/progress') ? 'text-white' : 'text-gray-500'}`}>Progreso</span>
        </Link>

        {/* Central Camera FAB */}
        <div className="relative -top-6">
          <button 
            onClick={() => setIsScannerOpen(true)}
            className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white shadow-[0_8px_30px_rgba(59,130,246,0.5)] border-4 border-black transition-transform active:scale-90"
          >
            <Camera size={28} />
          </button>
        </div>

        <Link to="/nutrition" className="relative flex flex-col items-center justify-center gap-1 p-2 w-14 mb-1">
          {location.pathname.startsWith('/nutrition') && (
            <motion.div layoutId="activeMobileTab" className="absolute inset-0 bg-white/10 rounded-xl" />
          )}
          <Apple size={22} className={`relative z-10 ${location.pathname.startsWith('/nutrition') ? 'text-blue-400' : 'text-gray-500'}`} />
          <span className={`relative z-10 text-[9px] font-bold ${location.pathname.startsWith('/nutrition') ? 'text-white' : 'text-gray-500'}`}>Nutrición</span>
        </Link>

        <Link to="/profile" className="relative flex flex-col items-center justify-center gap-1 p-2 w-14 mb-1">
          {location.pathname.startsWith('/profile') && (
            <motion.div layoutId="activeMobileTab" className="absolute inset-0 bg-white/10 rounded-xl" />
          )}
          <User size={22} className={`relative z-10 ${location.pathname.startsWith('/profile') ? 'text-blue-400' : 'text-gray-500'}`} />
          <span className={`relative z-10 text-[9px] font-bold ${location.pathname.startsWith('/profile') ? 'text-white' : 'text-gray-500'}`}>Perfil</span>
        </Link>
      </nav>

      {/* Full-screen Scanner Overlay */}
      <ScannerOverlay isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />

      {/* Main Content */}
      <main className="min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
