import React, { useState, useRef } from 'react';
import { useUserProfile } from '../store/queries/userQueries';
import { BentoCard } from '../components/ui/BentoCard';
import { Button } from '../components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { useNutrition } from '../hooks/useNutrition';
import { useAuth } from '../context/AuthContext';
import {
  Camera, X, Trash2, Flame, Droplets,
  Heart, Utensils, Plus, Check, AlertTriangle, ArrowRight, Dumbbell, Calendar
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine
} from 'recharts';

const generateFoodId = () => `food_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export default function NutritionPage() {
  const { data: userData, isLoading } = useUserProfile();
  const { currentUser } = useAuth();
  const [viewMode, setViewMode] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(new Date());

  const {
    consumedFoods,
    totals,
    addFood,
    removeFood,
    saveError,
    weeklyData
  } = useNutrition(selectedDate);

  const [selectedImage, setSelectedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [formData, setFormData] = useState(null);
  const [mealType, setMealType] = useState('Desayuno');
  const [showCamera, setShowCamera] = useState(false);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [videoStream, setVideoStream] = useState(null);

  if (isLoading || !userData) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const { macros: userMacros } = userData;
  const deficit = userMacros.calories - totals.cal;
  const isDeficitMet = totals.cal <= userMacros.calories;

  const changeWeek = (direction) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setSelectedDate(newDate);
  };

  const getWeekRange = () => {
    const current = new Date(selectedDate);
    const day = current.getDay();
    const diff = current.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(current.setDate(diff));
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return `${start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} - ${end.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`;
  };

  async function startCamera() {
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      setVideoStream(stream);
      setShowCamera(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 100);
    } catch {
      fileInputRef.current?.click();
    }
  }

  function capturePhoto() {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      const file = new File([blob], 'camera-photo.jpg', { type: 'image/jpeg' });
      handleImageFile(file);
      stopCamera();
    }, 'image/jpeg', 0.95);
  }

  function stopCamera() {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
      setVideoStream(null);
    }
    setShowCamera(false);
  }

  function handleImageFile(file) {
    setSelectedImage(URL.createObjectURL(file));
    analyzeImage(file);
  }

  async function analyzeImage(file) {
    setIsAnalyzing(true);
    try {
      const resizeImage = (file) => new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (e) => {
          const img = new Image();
          img.src = e.target.result;
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const scaleSize = 800 / img.width;
            canvas.width = 800;
            canvas.height = img.height * scaleSize;
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.7));
          };
        };
      });

      const base64Image = await resizeImage(file);
      const idToken = currentUser ? await currentUser.getIdToken() : '';
      const response = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ imageBase64: base64Image }),
      });

      if (!response.ok) throw new Error();
      const data = await response.json();
      setFormData({
        name: data.name,
        calories: data.calories,
        protein: data.protein,
        carbs: data.carbs,
        fat: data.fat,
        description: data.description || '',
        healthTips: data.healthTips || ''
      });
    } catch {
      setFormData({ name: '', calories: 0, protein: 0, carbs: 0, fat: 0, description: '', healthTips: '' });
      alert("Error con IA. Ingresa manualmente.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  function saveFormToLog() {
    if (!formData) return;
    addFood({
      id: generateFoodId(),
      name: formData.name,
      cal: Number(formData.calories),
      p: Number(formData.protein),
      c: Number(formData.carbs),
      f: Number(formData.fat),
      description: formData.description,
      healthTips: formData.healthTips,
      mealType,
      timestamp: new Date().toISOString(),
      source: 'ai'
    });
    setSelectedImage(null);
    setFormData(null);
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      <div className="flex justify-center mb-6">
        <div className="bg-white/5 p-1 rounded-2xl inline-flex backdrop-blur-md border border-white/10">
          <button
            onClick={() => setViewMode('daily')}
            className={`px-6 py-2 rounded-xl font-bold transition-all ${viewMode === 'daily' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
          >
            Diario
          </button>
          <button
            onClick={() => setViewMode('history')}
            className={`px-6 py-2 rounded-xl font-bold transition-all ${viewMode === 'history' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
          >
            Historial
          </button>
        </div>
      </div>

      {viewMode === 'daily' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <BentoCard className={`border ${isDeficitMet ? 'bg-emerald-900/10 border-emerald-500/30' : 'bg-red-900/10 border-red-500/30'}`}>
              <div className="flex justify-between items-center">
                <div>
                  <h3 className={`font-bold flex items-center gap-2 ${isDeficitMet ? 'text-emerald-400' : 'text-red-400'}`}>
                    {isDeficitMet ? <Check /> : <AlertTriangle />}
                    {isDeficitMet ? 'En Rango' : 'Límite Excedido'}
                  </h3>
                  <p className="text-sm text-gray-400 mt-1">Consumido: {Math.round(totals.cal)} / {userMacros.calories} kcal</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 font-bold uppercase">Restante</p>
                  <p className={`text-3xl font-black ${deficit >= 0 ? 'text-white' : 'text-red-500'}`}>{Math.round(deficit)}</p>
                </div>
              </div>
            </BentoCard>

            <BentoCard className="p-0 overflow-hidden">
              <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={e => e.target.files[0] && handleImageFile(e.target.files[0])} />
              
              {!selectedImage && !formData && !showCamera ? (
                <div className="p-8 text-center space-y-4">
                  <div onClick={startCamera} className="w-24 h-24 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto cursor-pointer hover:scale-105 transition-transform border border-blue-500/30">
                    <Camera className="w-10 h-10 text-blue-400" />
                  </div>
                  <h2 className="text-xl font-bold">Escanear Comida</h2>
                  <Button variant="outline" onClick={() => setFormData({ name: '', calories: 0, protein: 0, carbs: 0, fat: 0 })}>Entrada Manual</Button>
                </div>
              ) : showCamera ? (
                 <div className="relative h-96 bg-black">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <canvas ref={canvasRef} className="hidden" />
                  <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4">
                    <Button variant="primary" size="icon" onClick={capturePhoto}><Camera /></Button>
                    <Button variant="danger" size="icon" onClick={stopCamera}><X /></Button>
                  </div>
                </div>
              ) : (
                <div className="p-6 space-y-6">
                  {selectedImage && <img src={selectedImage} className="w-full h-48 object-cover rounded-xl" alt="Food" />}
                  {isAnalyzing ? (
                    <div className="flex items-center justify-center p-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" /></div>
                  ) : (
                    <div className="space-y-4">
                       <input type="text" value={formData?.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-transparent text-2xl font-bold border-b border-white/10 pb-2 outline-none" placeholder="Nombre" />
                       <div className="grid grid-cols-2 gap-4">
                         <div className="bg-white/5 p-3 rounded-xl border border-white/10"><label className="text-xs text-orange-400 font-bold block mb-1">KCAL</label><input type="number" value={formData?.calories} onChange={e => setFormData({...formData, calories: e.target.value})} className="bg-transparent w-full font-bold outline-none"/></div>
                         <div className="bg-white/5 p-3 rounded-xl border border-white/10"><label className="text-xs text-blue-400 font-bold block mb-1">PROT</label><input type="number" value={formData?.protein} onChange={e => setFormData({...formData, protein: e.target.value})} className="bg-transparent w-full font-bold outline-none"/></div>
                       </div>
                       <select value={mealType} onChange={e => setMealType(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl p-3 outline-none">
                         <option>Desayuno</option><option>Almuerzo</option><option>Cena</option><option>Snack</option>
                       </select>
                       <div className="flex gap-2">
                         <Button variant="secondary" className="flex-1" onClick={() => {setFormData(null); setSelectedImage(null);}}>Cancelar</Button>
                         <Button variant="primary" className="flex-1" onClick={saveFormToLog}>Guardar</Button>
                       </div>
                    </div>
                  )}
                </div>
              )}
            </BentoCard>
          </div>

          <div className="space-y-6">
            <BentoCard>
              <h3 className="font-bold mb-4 flex items-center gap-2"><Utensils size={18}/> Hoy</h3>
              <div className="space-y-3">
                {consumedFoods.length === 0 && <p className="text-gray-500 text-sm text-center">Sin registros.</p>}
                {consumedFoods.map(food => (
                  <div key={food.id} className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
                    <div>
                      <p className="font-bold text-sm">{food.name}</p>
                      <p className="text-xs text-gray-400">{Math.round(food.cal)} kcal • {food.mealType}</p>
                    </div>
                    <button onClick={() => removeFood(food.id)} className="text-red-400 p-1 hover:bg-red-400/10 rounded"><Trash2 size={16}/></button>
                  </div>
                ))}
              </div>
            </BentoCard>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
           <div className="flex items-center justify-between bg-white/5 p-4 rounded-xl border border-white/10">
            <Button variant="secondary" size="icon" onClick={() => changeWeek('prev')}><ChevronLeft size={16}/></Button>
            <p className="font-bold flex items-center gap-2"><Calendar size={16} className="text-blue-500"/> {getWeekRange()}</p>
            <Button variant="secondary" size="icon" onClick={() => changeWeek('next')}><ChevronRight size={16}/></Button>
          </div>
          <BentoCard>
            <h3 className="font-bold mb-4 flex items-center gap-2"><Flame className="text-orange-500"/> Historial de Calorías</h3>
            <div className="h-64"><ResponsiveContainer><BarChart data={weeklyData}><XAxis dataKey="day" stroke="#555"/><YAxis stroke="#555"/><ReferenceLine y={userMacros.calories} stroke="red" strokeDasharray="3 3"/><Bar dataKey="calorias" fill="#3b82f6" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div>
          </BentoCard>
        </div>
      )}
    </div>
  );
}
