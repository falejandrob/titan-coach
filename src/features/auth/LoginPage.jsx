/* eslint-disable no-unused-vars */
import React from 'react';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useUserProfile } from '../../store/queries/userQueries';

export default function LoginPage() {
  const { loginWithGoogle, currentUser, loading } = useAuth();
  const { data: userProfile, isLoading: profileLoading } = useUserProfile();
  const [error, setError] = React.useState('');
  const [loggingIn, setLoggingIn] = React.useState(false);

  const loadingState = loading || (!!currentUser && profileLoading);

  if (loadingState) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (currentUser) {
    const hasPlan = !!userProfile?.hasPlan;
    return <Navigate to={hasPlan ? "/dashboard" : "/onboarding"} replace />;
  }

  const handleLogin = async () => {
    if (loggingIn) return;
    
    try {
      setError('');
      setLoggingIn(true);
      await loginWithGoogle();
    } catch (err) {
      console.error("Login failed:", err);
      setError(err.message || 'No se pudo iniciar sesión.');
      setLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 text-center">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-12"
      >
        <h1 className="text-5xl font-black text-white mb-2 tracking-tighter">
          TITAN<span className="text-blue-500">COACH</span>
        </h1>
        <p className="text-gray-400 text-lg">Tu transformación empieza hoy.</p>
      </motion.div>

      {error && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-6 p-4 bg-red-900/30 border border-red-500/50 rounded-xl text-red-400 text-sm max-w-md"
        >
          {error}
        </motion.div>
      )}

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleLogin}
        disabled={loggingIn}
        className={`flex items-center gap-4 bg-white/5 border border-white/10 text-white px-8 py-4 rounded-full font-bold text-lg backdrop-blur-md transition-colors ${
          loggingIn ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/10'
        }`}
      >
        {loggingIn ? (
          <div className="animate-spin w-6 h-6 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6" alt="Google" />
        )}
        {loggingIn ? 'Conectando...' : 'Continuar con Google'}
      </motion.button>
    </div>
  );
}
