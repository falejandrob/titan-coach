/* eslint-disable no-unused-vars */
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, Check, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAddFoodLog } from '../../store/queries/nutritionQueries';
import { useNavigate } from 'react-router-dom';

export function ScannerOverlay({ isOpen, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const todayStr = new Date().toISOString().split('T')[0];
  const addFoodMutation = useAddFoodLog(todayStr);

  const [scanState, setScanState] = useState('idle'); // 'idle' | 'scanning' | 'success' | 'error'
  const [scannedData, setScannedData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  // Setup Camera
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  const startCamera = async () => {
    setScanState('idle');
    setScannedData(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setScanState('error');
      setErrorMsg('No se pudo acceder a la cámara.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    // Freeze frame by drawing to canvas
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to base64 and resize to max 800px to save payload size
    const MAX_DIM = 800;
    let finalWidth = canvas.width;
    let finalHeight = canvas.height;
    if (finalWidth > MAX_DIM || finalHeight > MAX_DIM) {
      if (finalWidth > finalHeight) {
        finalHeight *= MAX_DIM / finalWidth;
        finalWidth = MAX_DIM;
      } else {
        finalWidth *= MAX_DIM / finalHeight;
        finalHeight = MAX_DIM;
      }
    }
    const resizedCanvas = document.createElement('canvas');
    resizedCanvas.width = finalWidth;
    resizedCanvas.height = finalHeight;
    resizedCanvas.getContext('2d').drawImage(canvas, 0, 0, finalWidth, finalHeight);
    
    const base64Image = resizedCanvas.toDataURL('image/jpeg', 0.8);
    
    // Stop video feed to keep frame frozen visually
    video.pause();
    setScanState('scanning');

    try {
      const token = currentUser ? await currentUser.getIdToken() : '';
      const response = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ imageBase64: base64Image }),
      });

      if (!response.ok) {
        throw new Error('Error analizando la comida.');
      }

      const data = await response.json();
      setScannedData(data);
      
      // Auto-add the food to today's log
      await addFoodMutation.mutateAsync({
        name: `${data.name} (IA)`,
        cal: data.calories || 0,
        p: data.protein || 0,
        c: data.carbs || 0,
        f: data.fat || 0,
        source: 'ai_scanner'
      });

      setScanState('success');

      // Auto-close and redirect after 2s
      setTimeout(() => {
        onClose();
        navigate('/nutrition');
      }, 2500);

    } catch (err) {
      console.error(err);
      setScanState('error');
      setErrorMsg('No se reconoció el alimento o falló la conexión.');
      video.play();
    }
  };

  const processBase64Image = async (base64) => {
    setScanState('scanning');
    try {
      const token = currentUser ? await currentUser.getIdToken() : '';
      const response = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ imageBase64: base64 }),
      });

      if (!response.ok) {
        throw new Error('Error analizando la comida.');
      }

      const data = await response.json();
      setScannedData(data);
      
      await addFoodMutation.mutateAsync({
        name: `${data.name} (IA)`,
        cal: data.calories || 0,
        p: data.protein || 0,
        c: data.carbs || 0,
        f: data.fat || 0,
        source: 'ai_scanner'
      });

      setScanState('success');
      setTimeout(() => {
        onClose();
        navigate('/nutrition');
      }, 2500);

    } catch (err) {
      console.error(err);
      setScanState('error');
      setErrorMsg('No se reconoció el alimento o falló la conexión.');
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      let base64Image = reader.result;
      const img = new Image();
      img.src = base64Image;
      await new Promise(r => img.onload = r);
      
      const MAX_DIM = 800;
      let finalWidth = img.width;
      let finalHeight = img.height;
      if (finalWidth > MAX_DIM || finalHeight > MAX_DIM) {
        if (finalWidth > finalHeight) {
          finalHeight *= MAX_DIM / finalWidth;
          finalWidth = MAX_DIM;
        } else {
          finalWidth *= MAX_DIM / finalHeight;
          finalHeight = MAX_DIM;
        }
        const canvas = document.createElement('canvas');
        canvas.width = finalWidth;
        canvas.height = finalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0, finalWidth, finalHeight);
        base64Image = canvas.toDataURL('image/jpeg', 0.8);
      }
      
      processBase64Image(base64Image);
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col">
      {/* Top Header */}
      <div className="absolute top-0 inset-x-0 p-4 pt-[max(env(safe-area-inset-top),1rem)] flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent">
        <h2 className="text-white font-bold text-lg flex items-center gap-2">
          <Zap className="text-blue-500" />
          IA Scanner
        </h2>
        <button onClick={onClose} className="p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition backdrop-blur-md">
          <X size={20} />
        </button>
      </div>

      {/* Video Feed & Canvas */}
      <div className="relative flex-1 overflow-hidden bg-black">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="absolute inset-0 w-full h-full object-cover"
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Scan Lines Overlay */}
        <AnimatePresence>
          {scanState === 'scanning' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 pointer-events-none"
            >
              {/* Darken background slightly */}
              <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
              
              {/* Laser Line */}
              <motion.div
                initial={{ top: '0%' }}
                animate={{ top: '100%' }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="absolute left-0 right-0 h-1 bg-blue-500 shadow-[0_0_20px_5px_rgba(59,130,246,0.6)]"
              />
              
              {/* UI Scanner Reticle */}
              <div className="absolute inset-4 border-2 border-white/20 rounded-3xl" />
              <div className="absolute inset-4">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-3xl" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-3xl" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-3xl" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-3xl" />
              </div>

              {/* Scanning Text */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
                <p className="text-white font-mono font-bold tracking-widest bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">
                  ANALIZANDO MACROS...
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success State */}
        <AnimatePresence>
          {scanState === 'success' && scannedData && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
            >
              <div className="bg-gradient-to-br from-blue-900/40 to-black border border-blue-500/30 p-6 rounded-3xl w-full max-w-sm text-center shadow-2xl">
                <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/50">
                  <Check size={32} />
                </div>
                <h3 className="text-xl font-bold text-white mb-1">{scannedData.name}</h3>
                <p className="text-sm text-blue-400 font-bold mb-6">Guardado en tu diario</p>
                
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-white/5 p-2 rounded-xl">
                    <p className="text-xs text-gray-400">Kcal</p>
                    <p className="font-bold text-white mt-1">{scannedData.calories}</p>
                  </div>
                  <div className="bg-blue-900/20 p-2 rounded-xl border border-blue-500/20">
                    <p className="text-xs text-blue-400">P</p>
                    <p className="font-bold text-white mt-1">{scannedData.protein}g</p>
                  </div>
                  <div className="bg-purple-900/20 p-2 rounded-xl border border-purple-500/20">
                    <p className="text-xs text-purple-400">C</p>
                    <p className="font-bold text-white mt-1">{scannedData.carbs}g</p>
                  </div>
                  <div className="bg-orange-900/20 p-2 rounded-xl border border-orange-500/20">
                    <p className="text-xs text-orange-400">G</p>
                    <p className="font-bold text-white mt-1">{scannedData.fat}g</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        <AnimatePresence>
          {scanState === 'error' && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="absolute bottom-32 inset-x-4 z-30"
            >
              <div className="bg-red-950/80 backdrop-blur-md border border-red-500/30 p-4 rounded-2xl flex items-center gap-4 shadow-xl">
                <AlertTriangle className="text-red-500 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">Ops, algo falló</p>
                  <p className="text-xs text-gray-300 mt-0.5">{errorMsg}</p>
                </div>
                <button 
                  onClick={() => { setScanState('idle'); startCamera(); }}
                  className="px-3 py-1.5 bg-white/10 rounded-lg text-xs font-bold text-white hover:bg-white/20"
                >
                  Reintentar
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-center pb-[env(safe-area-inset-bottom)] z-10">
        
        {/* Gallery Upload Button */}
        <div className="absolute left-8 bottom-[calc(env(safe-area-inset-bottom)+2rem)]">
          <input 
            type="file" 
            accept="image/*" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 backdrop-blur-md cursor-pointer transition-transform active:scale-90"
          >
            <ImageIcon size={24} />
          </button>
        </div>

        {/* Shutter Button */}
        <button 
          onClick={handleCapture}
          disabled={scanState !== 'idle'}
          className={`w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all ${
            scanState === 'idle' 
              ? 'border-white bg-white/20 hover:bg-white/40 cursor-pointer shadow-[0_0_30px_rgba(255,255,255,0.3)]' 
              : 'border-gray-600 bg-gray-800 opacity-50 cursor-not-allowed'
          }`}
        >
          <div className="w-14 h-14 bg-white rounded-full transition-transform active:scale-90" />
        </button>
      </div>
    </div>
  );
}
