import React, { useState, useRef, useEffect } from 'react';
import {
  Camera, Search, Plus, X, Trash2, Flame,
  Droplets, Star, Filter, TrendingUp, AlertTriangle,
  ChefHat, BookOpen, Download, Heart, Utensils, Clock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { searchFoods, getCategories } from '../data/foodDatabase';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

// Helper function to generate unique IDs outside of component
const generateFoodId = () => `food_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export default function NutritionPage() {
  const { currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [formData, setFormData] = useState(null);
  const [consumedFoods, setConsumedFoods] = useState([]);
  const [mealType, setMealType] = useState('Desayuno');
  const [cameraError, setCameraError] = useState(null);
  const [videoStream, setVideoStream] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [hydrationGlasses, setHydrationGlasses] = useState(0);
  const [weeklyData, setWeeklyData] = useState([]);
  const [userMacros, setUserMacros] = useState({ calories: 2500, protein: 198, carbs: 148, fat: 66 });
  const [lastScannedFood, setLastScannedFood] = useState(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Load consumed foods on mount
  useEffect(() => {
    async function fetchConsumedFoods() {
      if (!currentUser) return;

      try {
        const today = new Date().toISOString().split('T')[0];
        const docRef = doc(db, 'nutrition', `${currentUser.uid}_${today}`);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          setConsumedFoods(data.foods || []);
          setHydrationGlasses(data.hydration || 0);
        } else {
          setConsumedFoods([]);
        }

        // Load user macros
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists() && userDocSnap.data().macros) {
          setUserMacros(userDocSnap.data().macros);
        }

        // Generate weekly data for trends (mock data for last 7 days)
        const weekData = [];
        for (let i = 6; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const dayName = date.toLocaleDateString('es-ES', { weekday: 'short' });
          weekData.push({
            day: dayName,
            calorias: Math.floor(Math.random() * 500) + 1800,
            proteina: Math.floor(Math.random() * 50) + 150,
          });
        }
        setWeeklyData(weekData);
      } catch (error) {
        console.error("Error loading consumed foods:", error);
      }
    }

    fetchConsumedFoods();
  }, [currentUser]);

  // Cleanup video stream on unmount
  useEffect(() => {
    return () => {
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [videoStream]);

  async function saveConsumedFoods(foods) {
    if (!currentUser) return;

    try {
      const today = new Date().toISOString().split('T')[0];
      const docRef = doc(db, 'nutrition', `${currentUser.uid}_${today}`);

      await setDoc(docRef, {
        userId: currentUser.uid,
        date: today,
        foods: foods,
        hydration: hydrationGlasses,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error saving consumed foods:", error);
    }
  }

  async function startCamera() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      setVideoStream(stream);
      setShowCamera(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (error) {
      console.error("Error accessing camera:", error);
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
    setAiResult(null);
    analyzeImage(file);
  }

  async function analyzeImage(file) {
    setIsAnalyzing(true);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onloadend = async () => {
        const base64Image = reader.result;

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
        setAiResult(data);
        setFormData({
          name: data.name,
          calories: data.calories,
          protein: data.protein,
          carbs: data.carbs,
          fat: data.fat,
          description: data.description || '',
          healthTips: data.healthTips || ''
        });
        setLastScannedFood(data);
        setIsAnalyzing(false);
      };
    } catch (error) {
      console.error("Error analyzing image:", error);
      setIsAnalyzing(false);
      const fallbackResult = {
        name: 'Comida Detectada',
        calories: 350,
        protein: 25,
        carbs: 40,
        fat: 10
      };
      setAiResult(fallbackResult);
      setFormData({
        ...fallbackResult,
        description: 'No se pudo generar una descripción.',
        healthTips: 'Intenta subir una imagen más clara.'
      });
      setLastScannedFood(fallbackResult);
    }
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'name' || name === 'description' || name === 'healthTips' ? value : Number(value)
    }));
  }

  function saveFormToLog() {
    if (!formData) return;

    const newFood = {
      id: generateFoodId(),
      name: formData.name,
      cal: formData.calories,
      p: formData.protein,
      c: formData.carbs,
      f: formData.fat,
      description: formData.description,
      healthTips: formData.healthTips,
      mealType: mealType,
      timestamp: new Date().toISOString(),
      source: 'ai'
    };

    const updatedFoods = [...consumedFoods, newFood];
    setConsumedFoods(updatedFoods);
    saveConsumedFoods(updatedFoods);

    clearImage();
  }

  function clearImage() {
    setSelectedImage(null);
    setAiResult(null);
    setFormData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function addFoodToLog(food) {
    const newFood = {
      id: generateFoodId(),
      name: food.name,
      cal: food.cal,
      p: food.p,
      c: food.c,
      f: food.f,
      mealType: mealType,
      timestamp: new Date().toISOString(),
      source: 'manual'
    };

    const updatedFoods = [...consumedFoods, newFood];
    setConsumedFoods(updatedFoods);
    saveConsumedFoods(updatedFoods);
  }

  function removeFoodFromLog(foodId) {
    const updatedFoods = consumedFoods.filter(f => f.id !== foodId);
    setConsumedFoods(updatedFoods);
    saveConsumedFoods(updatedFoods);
  }

  const toggleFavorite = (foodId) => {
    setFavorites(prev =>
      prev.includes(foodId)
        ? prev.filter(id => id !== foodId)
        : [...prev, foodId]
    );
  };

  const updateHydration = (glasses) => {
    setHydrationGlasses(glasses);
    saveConsumedFoods(consumedFoods);
  };

  const exportToPDF = () => {
    alert('Funcionalidad de exportar a PDF próximamente disponible');
  };

  // Filter foods
  let filteredFoods = searchFoods(searchQuery);
  if (selectedCategory !== 'Todos') {
    filteredFoods = filteredFoods.filter(f => f.category === selectedCategory);
  }

  if (filterType === 'vegetarian') {
    filteredFoods = filteredFoods.filter(f =>
      !f.name.toLowerCase().includes('pollo') &&
      !f.name.toLowerCase().includes('carne') &&
      !f.name.toLowerCase().includes('pescado')
    );
  } else if (filterType === 'high_protein') {
    filteredFoods = filteredFoods.filter(f => f.p >= 20);
  }

  // Calculate totals
  const totals = consumedFoods.reduce((acc, food) => ({
    cal: acc.cal + food.cal,
    p: acc.p + food.p,
    c: acc.c + food.c,
    f: acc.f + food.f
  }), { cal: 0, p: 0, c: 0, f: 0 });

  // Calculate percentages for progress rings
  const calProgress = Math.min((totals.cal / userMacros.calories) * 100, 100);
  const proteinProgress = Math.min((totals.p / userMacros.protein) * 100, 100);
  const carbsProgress = Math.min((totals.c / userMacros.carbs) * 100, 100);
  const fatProgress = Math.min((totals.f / userMacros.fat) * 100, 100);

  // Check for exceeded macros
  const exceededMacros = [];
  if (totals.p > userMacros.protein) exceededMacros.push('proteína');
  if (totals.c > userMacros.carbs) exceededMacros.push('carbohidratos');
  if (totals.f > userMacros.fat) exceededMacros.push('grasas');

  const categories = getCategories();
  const mealTypes = ['Desayuno', 'Almuerzo', 'Cena', 'Snack'];

  const recommendedRecipes = [
    { id: 1, name: 'Ensalada de Pollo', image: '🥗', cals: 350, time: '15 min' },
    { id: 2, name: 'Batido Proteico', image: '🥤', cals: 250, time: '5 min' },
    { id: 3, name: 'Pechuga a la Plancha', image: '🍗', cals: 280, time: '20 min' },
    { id: 4, name: 'Bowl de Quinoa', image: '🍲', cals: 400, time: '25 min' },
  ];

  const COLORS = ['#f97316', '#3b82f6', '#10b981', '#eab308'];

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <header className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Nutrición Inteligente 🥗</h1>
          <p className="text-gray-400">Registra tus comidas y alcanza tus objetivos nutricionales</p>
        </div>
        <button
          onClick={exportToPDF}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium flex items-center gap-2 transition"
        >
          <Download size={18} />
          <span className="hidden sm:inline">Exportar PDF</span>
        </button>
      </header>

      {/* Exceeded Macros Alert */}
      {exceededMacros.length > 0 && (
        <div className="bg-red-900/20 border border-red-800 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="text-red-400 w-6 h-6 flex-shrink-0" />
          <div>
            <p className="text-red-400 font-bold">¡Cuidado! Has excedido:</p>
            <p className="text-red-300 text-sm">{exceededMacros.join(', ')}</p>
          </div>
        </div>
      )}

      {/* Enhanced Daily Summary with Progress Rings */}
      <div className="bg-gradient-to-br from-blue-900/50 to-indigo-900/50 rounded-2xl p-6 border border-blue-800 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-orange-400" />
            Resumen del Día
          </h3>
          <span className="text-sm text-blue-300">{new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <MacroRing
            label="Calorías"
            current={Math.round(totals.cal)}
            target={userMacros.calories}
            progress={calProgress}
            color="#f97316"
            unit="kcal"
          />
          <MacroRing
            label="Proteína"
            current={Math.round(totals.p)}
            target={userMacros.protein}
            progress={proteinProgress}
            color="#10b981"
            unit="g"
          />
          <MacroRing
            label="Carbohidratos"
            current={Math.round(totals.c)}
            target={userMacros.carbs}
            progress={carbsProgress}
            color="#eab308"
            unit="g"
          />
          <MacroRing
            label="Grasas"
            current={Math.round(totals.f)}
            target={userMacros.fat}
            progress={fatProgress}
            color="#ef4444"
            unit="g"
          />
        </div>

        {/* Weekly Trends */}
        {weeklyData.length > 0 && (
          <div className="mt-6 bg-gray-800/50 rounded-xl p-4">
            <h4 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-400" />
              Tendencia Semanal de Calorías
            </h4>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="day" stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Line type="monotone" dataKey="calorias" stroke="#f97316" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* AI Camera Section - Enhanced */}
      <div className="bg-gradient-to-br from-emerald-900/50 to-teal-900/50 rounded-2xl p-6 border border-emerald-800 relative overflow-hidden shadow-xl">
        <div className="relative z-10">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileChange}
          />

          {showCamera ? (
            <div className="space-y-4">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full max-w-md mx-auto rounded-lg"
              />
              <canvas ref={canvasRef} className="hidden" />
              <div className="flex gap-3 justify-center">
                <button
                  onClick={capturePhoto}
                  className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-6 rounded-full transition shadow-lg"
                >
                  📸 Capturar Foto
                </button>
                <button
                  onClick={stopCamera}
                  className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-3 px-6 rounded-full transition"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : !selectedImage ? (
            <>
              <div className="flex items-center gap-3 mb-4">
                <Camera className="w-12 h-12 text-emerald-400 animate-pulse" />
                <div>
                  <h2 className="text-2xl font-bold text-white">Escanear Comida con IA</h2>
                  <p className="text-emerald-200 text-sm">
                    Identifica calorías y macros automáticamente
                  </p>
                </div>
              </div>

              {/* Last Scanned Food Preview */}
              {lastScannedFood && (
                <div className="mb-4 bg-gray-800/50 backdrop-blur-sm rounded-lg p-3 border border-emerald-700">
                  <p className="text-xs text-emerald-300 mb-1 flex items-center gap-1">
                    <Clock size={12} />
                    Último escaneo
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-white font-medium">{lastScannedFood.name}</span>
                    <span className="text-emerald-400 text-sm">{lastScannedFood.calories} kcal</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    💡 Alternativa saludable: Ensalada con pollo a la plancha
                  </p>
                </div>
              )}

              {cameraError && (
                <p className="text-yellow-300 text-sm mb-4 text-center">{cameraError}</p>
              )}
              <div className="flex gap-3 justify-center flex-wrap">
                <button
                  onClick={handleCameraClick}
                  className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-8 rounded-full shadow-lg transition transform hover:scale-105 flex items-center gap-2"
                >
                  <Camera size={20} />
                  Abrir Cámara
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-teal-600 hover:bg-teal-500 text-white font-bold py-3 px-8 rounded-full shadow-lg transition flex items-center gap-2"
                >
                  <BookOpen size={20} />
                  Subir Foto
                </button>
              </div>
            </>
          ) : (
            <div className="max-w-md mx-auto space-y-4">
              <div className="relative rounded-xl overflow-hidden shadow-2xl border-2 border-emerald-500">
                <img src={selectedImage} alt="Preview" className="w-full h-64 object-cover" />
                <button
                  onClick={clearImage}
                  className="absolute top-2 right-2 bg-black/70 hover:bg-black/90 text-white p-2 rounded-full transition"
                >
                  <X size={20} />
                </button>
              </div>

              {isAnalyzing ? (
                <div className="text-center py-4">
                  <div className="animate-spin mx-auto w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full mb-2"></div>
                  <p className="text-emerald-200">Analizando imagen con IA...</p>
                </div>
              ) : formData ? (
                <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 space-y-4 border border-emerald-700/50">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Utensils size={20} className="text-emerald-400" />
                      Editar Información Nutricional
                    </h3>
                  </div>

                  {/* Name Input */}
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Nombre del Plato</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleFormChange}
                      className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition"
                    />
                  </div>

                  {/* Macros Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-orange-900/20 rounded-lg border border-orange-800/50">
                      <label className="block text-xs text-orange-300 mb-1">Calorías (kcal)</label>
                      <input
                        type="number"
                        name="calories"
                        value={formData.calories}
                        onChange={handleFormChange}
                        className="w-full bg-transparent border-b border-orange-800 text-orange-400 font-bold text-lg focus:outline-none focus:border-orange-500 text-center"
                      />
                    </div>
                    <div className="p-3 bg-emerald-900/20 rounded-lg border border-emerald-800/50">
                      <label className="block text-xs text-emerald-300 mb-1">Proteína (g)</label>
                      <input
                        type="number"
                        name="protein"
                        value={formData.protein}
                        onChange={handleFormChange}
                        className="w-full bg-transparent border-b border-emerald-800 text-emerald-400 font-bold text-lg focus:outline-none focus:border-emerald-500 text-center"
                      />
                    </div>
                    <div className="p-3 bg-yellow-900/20 rounded-lg border border-yellow-800/50">
                      <label className="block text-xs text-yellow-300 mb-1">Carbohidratos (g)</label>
                      <input
                        type="number"
                        name="carbs"
                        value={formData.carbs}
                        onChange={handleFormChange}
                        className="w-full bg-transparent border-b border-yellow-800 text-yellow-400 font-bold text-lg focus:outline-none focus:border-yellow-500 text-center"
                      />
                    </div>
                    <div className="p-3 bg-red-900/20 rounded-lg border border-red-800/50">
                      <label className="block text-xs text-red-300 mb-1">Grasas (g)</label>
                      <input
                        type="number"
                        name="fat"
                        value={formData.fat}
                        onChange={handleFormChange}
                        className="w-full bg-transparent border-b border-red-800 text-red-400 font-bold text-lg focus:outline-none focus:border-red-500 text-center"
                      />
                    </div>
                  </div>

                  {/* Description & Tips */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1 flex items-center gap-1">
                        <BookOpen size={12} /> Descripción
                      </label>
                      <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleFormChange}
                        rows="2"
                        className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none transition resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-emerald-300 mb-1 flex items-center gap-1">
                        <Heart size={12} /> Tips Saludables
                      </label>
                      <textarea
                        name="healthTips"
                        value={formData.healthTips}
                        onChange={handleFormChange}
                        rows="2"
                        className="w-full bg-emerald-900/10 border border-emerald-800/50 rounded-lg px-3 py-2 text-sm text-emerald-200 focus:ring-2 focus:ring-emerald-500 outline-none transition resize-none"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="block text-xs text-gray-400 mb-1">Tipo de Comida</label>
                    <select
                      value={mealType}
                      onChange={(e) => setMealType(e.target.value)}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2.5 text-white font-medium mb-4"
                    >
                      {mealTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>

                    <button
                      onClick={saveFormToLog}
                      className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 rounded-xl transition shadow-lg flex items-center justify-center gap-2 transform active:scale-95"
                    >
                      <Plus size={20} />
                      Guardar en Mi Registro
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
        <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-teal-500/10 rounded-full translate-x-1/3 translate-y-1/3"></div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Manual Search Section - Enhanced */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Search className="w-5 h-5 text-blue-400" />
              Buscar Alimento
            </h3>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar (ej: Pollo, Arroz, Manzana...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none transition"
              />
            </div>

            {/* Filters */}
            <div className="grid md:grid-cols-3 gap-3 mb-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>

              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="all">Todos</option>
                <option value="vegetarian">🥬 Vegetariano</option>
                <option value="high_protein">💪 Alto en Proteína</option>
              </select>

              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
              >
                {mealTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Food Results - Horizontal Scroll */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {filteredFoods.slice(0, 20).map(food => (
                <div key={food.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition group">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-white">{food.name}</p>
                      <button
                        onClick={() => toggleFavorite(food.id)}
                        className="opacity-0 group-hover:opacity-100 transition"
                      >
                        <Star
                          size={16}
                          className={favorites.includes(food.id) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-400'}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      🔥 {food.cal} kcal • 💪 P: {food.p}g • 🍞 C: {food.c}g • 🧈 G: {food.f}g
                    </p>
                  </div>
                  <button
                    onClick={() => addFoodToLog(food)}
                    className="p-2.5 bg-blue-600 hover:bg-blue-500 rounded-full text-white transition flex-shrink-0 shadow-md"
                    title="Agregar a registro"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              ))}
              {filteredFoods.length === 0 && (
                <div className="text-center py-8">
                  <Search className="w-12 h-12 text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500">No se encontraron alimentos.</p>
                  <p className="text-gray-600 text-sm">Intenta con otro término de búsqueda</p>
                </div>
              )}
              {filteredFoods.length > 20 && (
                <p className="text-center text-gray-400 text-sm py-2">
                  Mostrando 20 de {filteredFoods.length} resultados
                </p>
              )}
            </div>
          </div>

          {/* Recommended Recipes */}
          <div className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 rounded-xl p-6 border border-purple-800 shadow-lg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <ChefHat className="w-6 h-6 text-purple-400" />
              Recetas Recomendadas
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {recommendedRecipes.map(recipe => (
                <div
                  key={recipe.id}
                  className="bg-gray-800/50 rounded-lg p-4 hover:bg-gray-800 transition cursor-pointer border border-gray-700 hover:border-purple-600 group"
                >
                  <div className="text-5xl mb-2 text-center group-hover:scale-110 transition">{recipe.image}</div>
                  <p className="text-white font-medium text-sm text-center mb-1">{recipe.name}</p>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Flame size={12} className="text-orange-400" />
                      {recipe.cals}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      {recipe.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Food Log & Hydration */}
        <div className="space-y-6">
          {/* Food Log */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-emerald-400" />
              Mi Registro de Hoy
            </h3>

            {consumedFoods.length === 0 ? (
              <div className="text-center py-12">
                <Utensils className="w-16 h-16 text-gray-600 mx-auto mb-3" />
                <p className="text-gray-400 font-medium mb-2">¡Empieza registrando tu desayuno!</p>
                <p className="text-sm text-gray-500 mb-4">Usa la cámara o busca alimentos arriba</p>
                <div className="space-y-2 text-xs text-gray-600">
                  <p>💡 Sugerencias rápidas:</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <span className="bg-gray-700/50 px-2 py-1 rounded">Avena</span>
                    <span className="bg-gray-700/50 px-2 py-1 rounded">Huevos</span>
                    <span className="bg-gray-700/50 px-2 py-1 rounded">Frutas</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {['Desayuno', 'Almuerzo', 'Cena', 'Snack'].map(meal => {
                  const mealFoods = consumedFoods.filter(f => f.mealType === meal);
                  if (mealFoods.length === 0) return null;

                  const mealTotals = mealFoods.reduce((acc, f) => ({
                    cal: acc.cal + f.cal,
                    p: acc.p + f.p,
                    c: acc.c + f.c,
                    f: acc.f + f.f
                  }), { cal: 0, p: 0, c: 0, f: 0 });

                  return (
                    <div key={meal} className="space-y-2">
                      <div className="flex items-center justify-between border-b border-gray-700 pb-2">
                        <h4 className="font-bold text-emerald-400 text-sm flex items-center gap-2">
                          {meal === 'Desayuno' && '🌅'}
                          {meal === 'Almuerzo' && '☀️'}
                          {meal === 'Cena' && '🌙'}
                          {meal === 'Snack' && '🍎'}
                          {meal}
                        </h4>
                        <span className="text-xs text-gray-400">
                          {Math.round(mealTotals.cal)} kcal
                        </span>
                      </div>
                      {mealFoods.map(food => (
                        <div key={food.id} className="flex items-start justify-between p-3 bg-gray-700/30 rounded-lg hover:bg-gray-700/50 transition">
                          <div className="flex-1">
                            <p className="font-medium text-white text-sm">{food.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {food.cal} kcal • P: {food.p}g • C: {food.c}g • G: {food.f}g
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(food.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          <button
                            onClick={() => removeFoodFromLog(food.id)}
                            className="p-1.5 bg-red-600/20 hover:bg-red-600/40 rounded text-red-400 transition flex-shrink-0"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Hydration Tracker */}
          <div className="bg-gradient-to-br from-cyan-900/50 to-blue-900/50 rounded-xl p-6 border border-cyan-800 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Droplets className="text-cyan-400" size={22} />
                Hidratación
              </h3>
            </div>
            <p className="text-sm text-cyan-200 mb-4">Meta: 8 vasos de agua (2L diarios)</p>
            <div className="flex gap-2 mb-3 flex-wrap">
              {[...Array(8)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => updateHydration(i + 1)}
                  className={`w-12 h-12 rounded-lg transition text-xl ${i < hydrationGlasses
                      ? 'bg-cyan-500 text-white shadow-lg'
                      : 'bg-gray-700 text-gray-500 hover:bg-gray-600'
                    }`}
                >
                  💧
                </button>
              ))}
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3 mb-2">
              <div
                className="bg-gradient-to-r from-cyan-500 to-blue-500 h-3 rounded-full transition-all duration-300"
                style={{ width: `${(hydrationGlasses / 8) * 100}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center">
              <p className="text-sm text-cyan-300 font-medium">{hydrationGlasses}/8 vasos</p>
              {hydrationGlasses >= 8 && (
                <span className="text-xs bg-cyan-500/20 text-cyan-300 px-2 py-1 rounded-full border border-cyan-500/30">
                  ✓ ¡Meta alcanzada!
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Macro Progress Ring Component
function MacroRing({ label, current, target, progress, color, unit }) {
  const data = [
    { name: 'consumed', value: progress },
    { name: 'remaining', value: 100 - progress }
  ];
  const COLORS = [color, '#374151'];

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24 mb-2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={28}
              outerRadius={42}
              paddingAngle={2}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-black text-white">{Math.round(progress)}%</span>
        </div>
      </div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-lg font-bold text-white">
        {current}<span className="text-xs text-gray-400">/{target}</span>
      </p>
      <p className="text-xs text-gray-500">{unit}</p>
    </div>
  );
}
