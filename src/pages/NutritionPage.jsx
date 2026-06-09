import React, { useState, useRef } from 'react';
import {
  Camera, X, Trash2, Flame, Droplets,
  BookOpen, Heart, Utensils, Clock, Plus, Check, AlertTriangle, ArrowRight, TrendingDown, Dumbbell, Calendar
} from 'lucide-react';
import { useNutrition } from '../hooks/useNutrition';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine
} from 'recharts';

// Helper function to generate unique IDs outside of component
const generateFoodId = () => `food_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export default function NutritionPage() {
  const [viewMode, setViewMode] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(new Date()); // State for week selection

  const {
    consumedFoods,
    userMacros,
    totals,
    addFood,
    removeFood,
    saveError,
    weeklyData,
    googleFitStatus
  } = useNutrition(selectedDate); // Pass selectedDate to hook

  const [selectedImage, setSelectedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [formData, setFormData] = useState(null);
  const [mealType, setMealType] = useState('Desayuno');
  const [cameraError, setCameraError] = useState(null);
  const [showCamera, setShowCamera] = useState(false);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [videoStream, setVideoStream] = useState(null);

  // Deficit Calculation
  const deficit = userMacros.calories - totals.cal;
  const isDeficitMet = totals.cal <= userMacros.calories;

  // Week Navigation Helpers
  const changeWeek = (direction) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    setSelectedDate(newDate);
  };

  const getWeekRange = () => {
    const current = new Date(selectedDate);
    const day = current.getDay();
    const diff = current.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday

    const start = new Date(current.setDate(diff));
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const options = { day: 'numeric', month: 'short' };
    return `${start.toLocaleDateString('es-ES', options)} - ${end.toLocaleDateString('es-ES', options)}`;
  };

  // --- Camera Logic ---
  async function startCamera() {
    setCameraError(null);
    try {
      // Try back camera first (environment), fallback to any camera
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } }
        });
      } catch (err) {
        // Fallback: try any available camera
        console.warn("⚠️ Cámara trasera no disponible, usando cámara frontal", err);
        stream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
      }
      
      setVideoStream(stream);
      setShowCamera(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (error) {
      console.error("❌ Error accessing camera:", error);
      setCameraError("No se pudo acceder a la cámara. Usando selector de archivos.");
      fileInputRef.current?.click();
    }
  }

  function capturePhoto() {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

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

  function handleCameraClick() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      startCamera();
    } else {
      fileInputRef.current?.click();
    }
  }

  function handleFileChange(event) {
    const file = event.target.files[0];
    if (file) {
      handleImageFile(file);
    }
  }

  function handleImageFile(file) {
    const imageUrl = URL.createObjectURL(file);
    setSelectedImage(imageUrl);
    analyzeImage(file);
  }

  // --- AI Logic ---
  async function analyzeImage(file) {
    setIsAnalyzing(true);

    try {
      // Resize image before sending
      const resizeImage = (file) => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
              const canvas = document.createElement('canvas');
              const MAX_WIDTH = 800;
              const scaleSize = MAX_WIDTH / img.width;
              canvas.width = MAX_WIDTH;
              canvas.height = img.height * scaleSize;

              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

              // Compress to JPEG with 0.7 quality
              const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
              resolve(dataUrl);
            };
          };
        });
      };

      const base64Image = await resizeImage(file);

      const response = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageBase64: base64Image }),
      });

      if (!response.ok) {
        throw new Error('Error analizando la imagen');
      }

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
      setIsAnalyzing(false);

    } catch (error) {
      console.error("Error analyzing image:", error);
      setIsAnalyzing(false);

      // Fallback for manual entry on error
      setFormData({
        name: '',
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        description: '',
        healthTips: ''
      });

      // Optional: You could add a specific UI alert state here if needed
      alert("No se pudo conectar con la IA (posible límite alcanzado). Por favor ingresa los datos manualmente.");
    }
  }

  // --- Form Logic ---
  function handleFormChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  }

  function saveFormToLog() {
    if (!formData) return;

    const newFood = {
      id: generateFoodId(),
      name: formData.name,
      cal: Number(formData.calories),
      p: Number(formData.protein),
      c: Number(formData.carbs),
      f: Number(formData.fat),
      description: formData.description,
      healthTips: formData.healthTips,
      mealType: mealType,
      timestamp: new Date().toISOString(),
      source: 'ai'
    };

    addFood(newFood);
    clearImage();
  }

  function clearImage() {
    setSelectedImage(null);
    setFormData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  // --- UI Helpers ---
  const calProgress = Math.min((totals.cal / userMacros.calories) * 100, 100);
  const proteinProgress = Math.min((totals.p / userMacros.protein) * 100, 100);
  const carbsProgress = Math.min((totals.c / userMacros.carbs) * 100, 100);
  const fatProgress = Math.min((totals.f / userMacros.fat) * 100, 100);

  const mealTypes = ['Desayuno', 'Almuerzo', 'Cena', 'Snack'];

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <header className="text-center mb-8">
        <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400 mb-2">
          Nutrición Inteligente
        </h1>
        <p className="text-gray-400">Escanea tu comida y deja que la IA haga el resto.</p>
      </header>

      {/* Error Alert */}
      {saveError && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <AlertTriangle size={20} />
          <p>{saveError}</p>
        </div>
      )}

      {/* Google Fit Status Toast */}
      {googleFitStatus && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-xl shadow-2xl border flex items-center gap-3 animate-in fade-in slide-in-from-right-10 duration-300 ${googleFitStatus === 'success'
          ? 'bg-gray-900/90 border-emerald-500 text-emerald-400'
          : 'bg-gray-900/90 border-red-500 text-red-400'
          }`}>
          {googleFitStatus === 'success' ? (
            <>
              <div className="bg-emerald-500/20 p-2 rounded-full">
                <Check size={24} />
              </div>
              <div>
                <h4 className="font-bold text-white">Sincronizado</h4>
                <p className="text-xs text-gray-400">Datos enviados a Google Fit</p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-red-500/20 p-2 rounded-full">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h4 className="font-bold text-white">Error de Sincronización</h4>
                <p className="text-xs text-gray-400">Verifica permisos o conexión</p>
              </div>
            </>
          )}
        </div>
      )}

      {cameraError && (
        <div className="bg-yellow-900/40 border border-yellow-600/60 text-yellow-100 px-4 py-2 rounded-xl flex items-center gap-2">
          <AlertTriangle size={18} />
          <p className="text-sm">{cameraError}</p>
        </div>
      )}

      {/* View Toggle */}
      <div className="flex justify-center mb-6">
        <div className="bg-gray-800 p-1 rounded-xl inline-flex shadow-lg border border-gray-700">
          <button
            onClick={() => setViewMode('daily')}
            className={`px-6 py-2 rounded-lg font-bold transition ${viewMode === 'daily' ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
          >
            Diario
          </button>
          <button
            onClick={() => setViewMode('history')}
            className={`px-6 py-2 rounded-lg font-bold transition ${viewMode === 'history' ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-400 hover:text-white'}`}
          >
            Historial
          </button>
        </div>
      </div>

      {viewMode === 'daily' ? (
        <>
          {/* Deficit Banner */}
          <div className={`rounded-xl p-4 border ${isDeficitMet ? 'bg-emerald-900/30 border-emerald-500/50' : 'bg-red-900/30 border-red-500/50'} flex items-center justify-between`}>
            <div>
              <h3 className={`font-bold ${isDeficitMet ? 'text-emerald-400' : 'text-red-400'} flex items-center gap-2`}>
                {isDeficitMet ? <Check size={20} /> : <AlertTriangle size={20} />}
                {isDeficitMet ? 'Objetivo de Déficit Cumplido' : 'Excedido del Objetivo'}
              </h3>
              <p className="text-gray-300 text-sm mt-1">
                Meta: <span className="font-bold text-white">{userMacros.calories}</span> |
                Consumido: <span className={`font-bold ${isDeficitMet ? 'text-emerald-300' : 'text-red-300'}`}>{Math.round(totals.cal)}</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 uppercase font-bold">Restante</p>
              <p className={`text-2xl font-black ${deficit >= 0 ? 'text-white' : 'text-red-400'}`}>
                {deficit >= 0 ? Math.round(deficit) : Math.round(deficit)} <span className="text-xs font-normal text-gray-400">kcal</span>
              </p>
            </div>
          </div>

          {/* Main Action Area: Camera/Upload */}
          <div className="relative">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileChange}
            />

            {showCamera ? (
              <div className="bg-gray-900 rounded-3xl overflow-hidden shadow-2xl border border-gray-800">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-96 object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4 z-20">
                  <button
                    onClick={capturePhoto}
                    className="bg-white text-black p-4 rounded-full shadow-lg hover:scale-110 transition transform"
                  >
                    <Camera size={32} />
                  </button>
                  <button
                    onClick={stopCamera}
                    className="bg-red-500/80 text-white p-4 rounded-full shadow-lg hover:bg-red-500 transition"
                  >
                    <X size={32} />
                  </button>
                </div>
              </div>
            ) : (!selectedImage && !formData) ? (
              <div className="flex flex-col gap-4">
                <div
                  onClick={handleCameraClick}
                  className="group cursor-pointer bg-gradient-to-br from-gray-800 to-gray-900 rounded-3xl p-10 border-2 border-dashed border-gray-700 hover:border-emerald-500 transition-all duration-300 flex flex-col items-center justify-center min-h-[250px] shadow-lg hover:shadow-emerald-900/20"
                >
                  <div className="bg-gray-800 p-6 rounded-full mb-6 group-hover:scale-110 transition duration-300 group-hover:bg-emerald-500/20">
                    <Camera className="w-16 h-16 text-emerald-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-2">Toca para Escanear</h2>
                  <p className="text-gray-400 text-center max-w-xs">
                    Usa tu cámara o sube una foto para analizar calorías y macros al instante.
                  </p>
                </div>

                {/* Manual Entry Button */}
                <button
                  onClick={() => {
                    setFormData({
                      name: '',
                      calories: 0,
                      protein: 0,
                      carbs: 0,
                      fat: 0,
                      description: '',
                      healthTips: ''
                    });
                  }}
                  className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium py-4 rounded-2xl border border-gray-700 flex items-center justify-center gap-2 transition"
                >
                  <Plus size={20} />
                  Añadir manualmente sin foto
                </button>
              </div>
            ) : (
              /* Image Preview & Form */
              <div className="bg-gray-800 rounded-3xl overflow-hidden shadow-2xl border border-gray-700 animate-in fade-in zoom-in duration-300">
                {selectedImage ? (
                  <div className="relative h-64 md:h-80">
                    <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      onClick={clearImage}
                      className="absolute top-4 right-4 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm transition"
                    >
                      <X size={24} />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-gray-900 to-transparent h-32"></div>
                  </div>
                ) : (
                  <div className="flex justify-end p-4 border-b border-gray-700/50">
                    <button
                      onClick={clearImage}
                      className="bg-gray-700 hover:bg-gray-600 text-white p-2 rounded-full transition"
                    >
                      <X size={24} />
                    </button>
                  </div>
                )}

                <div className={`p-6 md:p-8 relative z-10 ${selectedImage ? '-mt-12' : ''}`}>
                  {isAnalyzing ? (
                    <div className="text-center py-8">
                      <div className="animate-spin mx-auto w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full mb-4"></div>
                      <p className="text-emerald-300 font-medium text-lg animate-pulse">Analizando tu comida...</p>
                    </div>
                  ) : formData && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        {formData.name ? (
                          <h3 className="text-2xl font-bold text-white">{formData.name}</h3>
                        ) : (
                          <input
                            type="text"
                            name="name"
                            placeholder="Nombre del alimento"
                            value={formData.name}
                            onChange={handleFormChange}
                            className="bg-transparent text-2xl font-bold text-white placeholder-gray-500 border-none focus:ring-0 p-0 w-full"
                          />
                        )}
                        {selectedImage && (
                          <div className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-sm font-medium border border-emerald-500/30">
                            Detectado por IA
                          </div>
                        )}
                      </div>

                      {/* Macros Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <MacroInput label="Calorías" name="calories" value={formData.calories} onChange={handleFormChange} color="text-orange-400" borderColor="border-orange-500/30" bg="bg-orange-500/10" />
                        <MacroInput label="Proteína" name="protein" value={formData.protein} onChange={handleFormChange} color="text-emerald-400" borderColor="border-emerald-500/30" bg="bg-emerald-500/10" />
                        <MacroInput label="Carbos" name="carbs" value={formData.carbs} onChange={handleFormChange} color="text-yellow-400" borderColor="border-yellow-500/30" bg="bg-yellow-500/10" />
                        <MacroInput label="Grasas" name="fat" value={formData.fat} onChange={handleFormChange} color="text-red-400" borderColor="border-red-500/30" bg="bg-red-500/10" />
                      </div>

                      {/* Description & Tips */}
                      <div className="space-y-4 bg-gray-900/50 p-4 rounded-xl border border-gray-700">
                        <div>
                          <label className="text-xs text-gray-400 uppercase tracking-wider font-bold mb-1 block">Descripción</label>
                          <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleFormChange}
                            placeholder="Añade una descripción..."
                            className="w-full bg-transparent text-gray-300 text-sm italic border-none focus:ring-0 p-0 resize-none"
                            rows="2"
                          />
                        </div>
                        {formData.healthTips && (
                          <div>
                            <label className="text-xs text-emerald-400 uppercase tracking-wider font-bold mb-1 block flex items-center gap-1">
                              <Heart size={12} /> Tip Saludable
                            </label>
                            <p className="text-emerald-200 text-sm">{formData.healthTips}</p>
                          </div>
                        )}
                      </div>

                      {/* Meal Type & Save */}
                      <div className="flex flex-col md:flex-row gap-4 items-center pt-4 border-t border-gray-700">
                        <select
                          value={mealType}
                          onChange={(e) => setMealType(e.target.value)}
                          className="w-full md:w-auto bg-gray-700 border-none rounded-xl px-4 py-3 text-white font-medium focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
                        >
                          {mealTypes.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                        <button
                          onClick={saveFormToLog}
                          className="w-full flex-1 bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-emerald-900/20 transition transform active:scale-95 flex items-center justify-center gap-2"
                        >
                          <Check size={20} />
                          Confirmar y Guardar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Daily Progress Rings */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MiniRing label="Kcal" current={Math.round(totals.cal)} target={userMacros.calories} progress={calProgress} color="#f97316" />
            <MiniRing label="Prot" current={Math.round(totals.p)} target={userMacros.protein} progress={proteinProgress} color="#10b981" />
            <MiniRing label="Carb" current={Math.round(totals.c)} target={userMacros.carbs} progress={carbsProgress} color="#eab308" />
            <MiniRing label="Gras" current={Math.round(totals.f)} target={userMacros.fat} progress={fatProgress} color="#ef4444" />
          </div>

          {/* Simple Food Log */}
          <div className="bg-gray-800/50 rounded-3xl p-6 border border-gray-700/50">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Utensils className="text-gray-400" size={20} />
              Registro de Hoy
            </h3>

            {consumedFoods.length === 0 ? (
              <p className="text-gray-500 text-center py-8">Aún no has registrado comidas hoy.</p>
            ) : (
              <div className="space-y-3">
                {consumedFoods.slice().reverse().map(food => (
                  <div key={food.id} className="flex items-center justify-between p-4 bg-gray-800 rounded-2xl border border-gray-700 hover:border-gray-600 transition group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-xl">
                        {food.mealType === 'Desayuno' ? '🌅' :
                         food.mealType === 'Almuerzo' ? '☀️' :
                         food.mealType === 'Cena' ? '🌙' :
                         food.mealType === 'Snack' ? '🍎' : '🍽️'}
                      </div>
                      <div>
                        <h4 className="font-bold text-white">{food.name}</h4>
                        <p className="text-xs text-gray-400">
                          {Math.round(food.cal)} kcal • {food.mealType}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFood(food.id)}
                      className="text-gray-500 hover:text-red-400 p-2 opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        // History View
        <div className="space-y-8">
          {/* Week Selector */}
          <div className="flex items-center justify-between bg-gray-800/50 p-4 rounded-2xl border border-gray-700/50">
            <button
              onClick={() => changeWeek('prev')}
              className="p-2 hover:bg-gray-700 rounded-lg transition text-gray-400 hover:text-white"
            >
              <ArrowRight className="rotate-180" size={24} />
            </button>

            <div className="text-center">
              <p className="text-xs text-gray-400 uppercase font-bold mb-1">Semana Seleccionada</p>
              <p className="text-white font-bold text-lg flex items-center gap-2">
                <Calendar size={18} className="text-emerald-500" />
                {getWeekRange()}
              </p>
            </div>

            <button
              onClick={() => changeWeek('next')}
              className="p-2 hover:bg-gray-700 rounded-lg transition text-gray-400 hover:text-white"
            >
              <ArrowRight size={24} />
            </button>
          </div>

          <div className="bg-gray-800/50 rounded-3xl p-6 border border-gray-700/50">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Flame className="text-orange-500" />
              Historial de Calorías
            </h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                  <XAxis dataKey="day" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-gray-800 p-3 rounded-lg border border-gray-700 shadow-xl">
                            <p className="text-white font-bold mb-1">{payload[0].payload.day}</p>
                            <p className="text-orange-400">🔥 {payload[0].value} kcal</p>
                            <p className="text-xs text-gray-400 mt-1">Meta: {userMacros.calories}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={userMacros.calories} stroke="red" strokeDasharray="3 3" label={{ value: "Meta", fill: "red", fontSize: 10 }} />
                  <Bar dataKey="calorias" name="Calorías" radius={[4, 4, 0, 0]}>
                    {weeklyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.calorias > userMacros.calories ? '#EF4444' : '#10B981'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-gray-800/50 rounded-3xl p-6 border border-gray-700/50">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Dumbbell className="text-blue-500" />
              Historial de Proteína
            </h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                  <XAxis dataKey="day" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                    cursor={{ fill: '#374151', opacity: 0.4 }}
                  />
                  <Bar dataKey="proteina" name="Proteína (g)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
iveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Subcomponents ---

function MacroInput({ label, name, value, onChange, color, borderColor, bg }) {
  return (
    <div className={`p-3 rounded-xl border ${borderColor} ${bg}`}>
      <label className={`block text-xs font-bold ${color} mb-1 uppercase`}>{label}</label>
      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        className={`w-full bg-transparent border-none text-white font-bold text-lg p-0 focus:ring-0 text-center`}
      />
    </div>
  );
}

function MiniRing({ label, current, target, progress, color }) {
  const data = [{ value: progress }, { value: 100 - progress }];
  return (
    <div className="bg-gray-800/50 rounded-2xl p-4 flex items-center gap-3 border border-gray-700/50">
      <div className="relative w-12 h-12">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={14}
              outerRadius={22}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              <Cell fill={color} />
              <Cell fill="#374151" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10px] font-bold text-gray-400">{Math.round(progress)}%</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase font-bold">{label}</p>
        <p className="text-sm font-bold text-white">{current}<span className="text-xs text-gray-500">/{target}</span></p>
      </div>
    </div>
  );
}
