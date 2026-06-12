/* eslint-disable no-unused-vars */
import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, User, LogOut, Apple } from 'lucide-react';
import { motion } from 'framer-motion';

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

  const navItems = [
    { path: '/dashboard', icon: <LayoutDashboard size={24} />, label: 'Plan' },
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
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-black/80 backdrop-blur-2xl border-t border-white/10 flex justify-around items-center p-2 pb-[max(env(safe-area-inset-bottom),16px)] z-50">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className="relative flex flex-col items-center justify-center gap-1 p-3 w-20 h-16"
            >
              {isActive && (
                <motion.div 
                  layoutId="activeMobileTab"
                  className="absolute inset-0 bg-white/10 rounded-xl"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <div className={`relative z-10 ${isActive ? 'text-blue-400' : 'text-gray-500'}`}>
                {item.icon}
              </div>
              <span className={`relative z-10 text-[10px] font-bold mt-1 ${isActive ? 'text-white' : 'text-gray-500'}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="min-h-screen">
        <Outlet />
      </main>
    </div>
  );
}
