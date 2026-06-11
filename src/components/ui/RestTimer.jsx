/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, X, Play, Pause, RotateCcw } from 'lucide-react';

export function RestTimer({ initialSeconds = 90, isActive, onClose }) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    setTimeLeft(initialSeconds);
    setIsRunning(true);
  }, [initialSeconds, isActive]);

  useEffect(() => {
    let interval;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      // Could play a sound here
      setIsRunning(false);
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const addTime = (secs) => {
    setTimeLeft(prev => prev + secs);
  };

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ y: 100, x: "-50%", opacity: 0 }}
          animate={{ y: 0, x: "-50%", opacity: 1 }}
          exit={{ y: 100, x: "-50%", opacity: 0 }}
          className="fixed bottom-20 left-1/2 z-50 w-[90%] max-w-sm"
        >
          <div className="bg-black/90 backdrop-blur-xl border border-blue-500/30 shadow-2xl shadow-blue-900/20 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-blue-400">
                <Timer size={20} className={isRunning && timeLeft > 0 ? 'animate-pulse' : ''} />
                <span className="font-bold text-sm uppercase tracking-wider">Descanso</span>
              </div>
              <button onClick={onClose} className="text-gray-500 hover:text-white transition">
                <X size={20} />
              </button>
            </div>
            
            <div className="flex items-center justify-between">
              <div className={`text-4xl font-black font-mono ${timeLeft === 0 ? 'text-red-500' : 'text-white'}`}>
                {formatTime(timeLeft)}
              </div>
              
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => addTime(30)}
                  className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-sm font-bold text-gray-300 transition"
                >
                  +30s
                </button>
                <button 
                  onClick={() => setIsRunning(!isRunning)}
                  className="w-10 h-10 bg-blue-600 hover:bg-blue-500 rounded-lg flex items-center justify-center text-white transition shadow-lg shadow-blue-500/20"
                >
                  {isRunning ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
                </button>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-800 h-1 mt-4 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-blue-500"
                initial={{ width: '100%' }}
                animate={{ width: `${(timeLeft / initialSeconds) * 100}%` }}
                transition={{ ease: "linear", duration: 1 }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
