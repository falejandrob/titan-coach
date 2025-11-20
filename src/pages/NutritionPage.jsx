import React, { useState, useRef, useEffect } from 'react';
import { Camera, Search, Plus, X, Trash2, Flame, Apple, TrendingUp, Droplet, ChefHat } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { searchFoods, getCategories } from '../data/foodDatabase';

// Helper function to generate unique IDs outside of component
const generateFoodId = () => `food_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export default function NutritionPage() {
  const { currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [consumedFoods, setConsumedFoods] = useState([]);
  const [mealType, setMealType] = useState('Desayuno');
  const [cameraError, setCameraError] = useState(null);
  const [videoStream, setVideoStream] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [dailyGoals] = useState({ calories: 2500, protein: 198, carbs: 148, fat: 66 });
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
          setConsumedFoods(docSnap.data().foods || []);
        } else {
          setConsumedFoods([]);
        }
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
      
      // Wait for video element to be ready
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (error) {
      console.error("Error accessing camera:", error);
      setCameraError("No se pudo acceder a la cámara. Usando selector de archivos.");
      // Fallback to file input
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
    // Check if getUserMedia is supported
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      startCamera();
    } else {
      // Fallback to file input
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
      // Convert image to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onloadend = async () => {
        const base64Image = reader.result;
        
        // Call the Vercel API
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
        setIsAnalyzing(false);
      };
    } catch (error) {
      console.error("Error analyzing image:", error);
      setIsAnalyzing(false);
      // Provide a fallback result
      setAiResult({
        name: 'Comida Detectada',
        calories: 350,
        protein: 25,
        carbs: 40,
        fat: 10
      });
    }
  }

  function addAiResultToLog() {
    if (!aiResult) return;
    
    const newFood = {
      id: generateFoodId(),
      name: aiResult.name,
      cal: aiResult.calories,
      p: aiResult.protein,
      c: aiResult.carbs,
      f: aiResult.fat,
      mealType: mealType,
      timestamp: new Date().toISOString(),
      source: 'ai'
    };
    
    const updatedFoods = [...consumedFoods, newFood];
    setConsumedFoods(updatedFoods);
    saveConsumedFoods(updatedFoods);
    
    // Clear image
    clearImage();
  }

  function clearImage() {
    setSelectedImage(null);
    setAiResult(null);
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

  // Filter foods
  let filteredFoods = searchFoods(searchQuery);
  if (selectedCategory !== 'Todos') {
    filteredFoods = filteredFoods.filter(f => f.category === selectedCategory);
  }

  // Calculate totals
  const totals = consumedFoods.reduce((acc, food) => ({
    cal: acc.cal + food.cal,
    p: acc.p + food.p,
    c: acc.c + food.c,
    f: acc.f + food.f
  }), { cal: 0, p: 0, c: 0, f: 0 });

  const categories = getCategories();
  const mealTypes = ['Desayuno', 'Almuerzo', 'Cena', 'Snack'];

  // Calculate percentages for progress rings
  const caloriesPercent = Math.min((totals.cal / dailyGoals.calories) * 100, 100);
  const proteinPercent = Math.min((totals.p / dailyGoals.protein) * 100, 100);
  const carbsPercent = Math.min((totals.c / dailyGoals.carbs) * 100, 100);
  const fatPercent = Math.min((totals.f / dailyGoals.fat) * 100, 100);

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-white mb-2">Nutrición Inteligente</h1>
        <p className="text-gray-400">Registra tus comidas o usa la IA para analizar tu plato.</p>
      </header>

      {/* Daily Summary - Enhanced with Circular Progress */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-xl p-6 border border-blue-800">
        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-400" />
          Resumen del Día
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <CircularProgress 
            label="Calorías" 
            current={Math.round(totals.cal)} 
            goal={dailyGoals.calories}
            percent={caloriesPercent}
            color="orange"
            unit="kcal"
          />
          <CircularProgress 
            label="Proteína" 
            current={Math.round(totals.p)} 
            goal={dailyGoals.protein}
            percent={proteinPercent}
            color="green"
            unit="g"
          />
          <CircularProgress 
            label="Carbohidratos" 
            current={Math.round(totals.c)} 
            goal={dailyGoals.carbs}
            percent={carbsPercent}
            color="yellow"
            unit="g"
          />
          <CircularProgress 
            label="Grasas" 
            current={Math.round(totals.f)} 
            goal={dailyGoals.fat}
            percent={fatPercent}
            color="red"
            unit="g"
          />
        </div>
        
        {/* Alert if exceeding */}
        {(totals.f > dailyGoals.fat || totals.cal > dailyGoals.calories) && (
          <div className="mt-4 p-3 bg-yellow-900/30 border border-yellow-700 rounded-lg">
            <p className="text-yellow-300 text-sm font-medium">
              ⚠️ ¡Cuidado! Has excedido tu objetivo diario
            </p>
          </div>
        )}
      </div>

      {/* AI Camera Section */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-900 rounded-2xl p-6 border border-emerald-800 relative overflow-hidden shadow-xl">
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
                  className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-6 rounded-full transition"
                >
                  Capturar Foto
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
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-emerald-500/20 rounded-full animate-pulse">
                  <Camera className="w-12 h-12 text-emerald-400" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2 text-center">Escanear Comida con IA</h2>
              <p className="text-emerald-200 mb-4 max-w-md mx-auto text-center">
                Toma una foto de tu plato y la IA calculará las calorías y macros automáticamente.
              </p>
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
                  <Apple size={20} />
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
                <p className="text-emerald-200 text-center">Analizando imagen con IA...</p>
              ) : aiResult ? (
                <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-4 space-y-3">
                  <h3 className="text-lg font-bold text-white">{aiResult.name}</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-center p-2 bg-gray-700/50 rounded">
                      <p className="text-gray-400">Calorías</p>
                      <p className="text-white font-bold">{aiResult.calories} kcal</p>
                    </div>
                    <div className="text-center p-2 bg-gray-700/50 rounded">
                      <p className="text-gray-400">Proteína</p>
                      <p className="text-green-400 font-bold">{aiResult.protein}g</p>
                    </div>
                    <div className="text-center p-2 bg-gray-700/50 rounded">
                      <p className="text-gray-400">Carbohidratos</p>
                      <p className="text-yellow-400 font-bold">{aiResult.carbs}g</p>
                    </div>
                    <div className="text-center p-2 bg-gray-700/50 rounded">
                      <p className="text-gray-400">Grasas</p>
                      <p className="text-red-400 font-bold">{aiResult.fat}g</p>
                    </div>
                  </div>
                  
                  <select 
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value)}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
                  >
                    {mealTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                  
                  <button 
                    onClick={addAiResultToLog}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 rounded-lg transition"
                  >
                    Agregar a Mi Registro
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
        <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-teal-500/10 rounded-full translate-x-1/3 translate-y-1/3"></div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Manual Search Section */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-xl font-bold text-white mb-4">Buscar Alimento</h3>
          
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Buscar (ej: Pollo, Arroz...)" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="mb-4">
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="mb-4">
            <select 
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 text-white"
            >
              {mealTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredFoods.slice(0, 20).map(food => (
              <div key={food.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition">
                <div className="flex-1">
                  <p className="font-bold text-white text-sm">{food.name}</p>
                  <p className="text-xs text-gray-400">
                    {food.cal} kcal • P: {food.p}g • C: {food.c}g • G: {food.f}g
                  </p>
                </div>
                <button 
                  onClick={() => addFoodToLog(food)}
                  className="p-2 bg-blue-600 hover:bg-blue-500 rounded-full text-white transition flex-shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
            {filteredFoods.length === 0 && (
              <p className="text-center text-gray-500 py-4">No se encontraron alimentos.</p>
            )}
            {filteredFoods.length > 20 && (
              <p className="text-center text-gray-400 text-sm py-2">
                Mostrando 20 de {filteredFoods.length} resultados
              </p>
            )}
          </div>
        </div>

        {/* Food Log */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-xl font-bold text-white mb-4">Mi Registro de Hoy</h3>
          
          {consumedFoods.length === 0 ? (
            <div className="text-center py-12">
              <div className="mb-4">
                <ChefHat className="w-16 h-16 text-gray-600 mx-auto mb-3" />
              </div>
              <p className="text-gray-300 text-lg font-semibold mb-2">
                ¡Empieza registrando tu desayuno!
              </p>
              <p className="text-sm text-gray-500 mb-4">
                Usa la cámara o busca alimentos para empezar a llevar un control
              </p>
              <div className="flex gap-2 justify-center flex-wrap text-sm">
                <span className="px-3 py-1 bg-gray-700 rounded-full text-gray-400">🥚 Huevos</span>
                <span className="px-3 py-1 bg-gray-700 rounded-full text-gray-400">🥛 Avena</span>
                <span className="px-3 py-1 bg-gray-700 rounded-full text-gray-400">🍌 Fruta</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {['Desayuno', 'Almuerzo', 'Cena', 'Snack'].map(meal => {
                const mealFoods = consumedFoods.filter(f => f.mealType === meal);
                if (mealFoods.length === 0) return null;
                
                return (
                  <div key={meal} className="space-y-2">
                    <h4 className="font-bold text-emerald-400 text-sm border-b border-gray-700 pb-1">{meal}</h4>
                    {mealFoods.map(food => (
                      <div key={food.id} className="flex items-start justify-between p-3 bg-gray-700/50 rounded-lg">
                        <div className="flex-1">
                          <p className="font-bold text-white text-sm">{food.name}</p>
                          <p className="text-xs text-gray-400">
                            {food.cal} kcal • P: {food.p}g • C: {food.c}g • G: {food.f}g
                          </p>
                        </div>
                        <button 
                          onClick={() => removeFoodFromLog(food.id)}
                          className="p-1.5 bg-red-600/20 hover:bg-red-600/40 rounded text-red-400 transition flex-shrink-0"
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
      </div>
    </div>
  );
}

// Circular Progress Component
function CircularProgress({ label, current, goal, percent, color, unit }) {
  const colorClasses = {
    orange: 'text-orange-400',
    green: 'text-green-400',
    yellow: 'text-yellow-400',
    red: 'text-red-400',
    blue: 'text-blue-400'
  };
  
  const strokeColors = {
    orange: '#fb923c',
    green: '#4ade80',
    yellow: '#facc15',
    red: '#f87171',
    blue: '#60a5fa'
  };
  
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;
  
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-28">
        <svg className="transform -rotate-90 w-full h-full">
          {/* Background circle */}
          <circle
            cx="56"
            cy="56"
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-gray-700"
          />
          {/* Progress circle */}
          <circle
            cx="56"
            cy="56"
            r={radius}
            stroke={strokeColors[color]}
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-bold ${colorClasses[color]}`}>
            {current}
          </span>
          <span className="text-xs text-gray-400">/ {goal}</span>
        </div>
      </div>
      <p className="text-sm text-gray-300 mt-2 font-medium">{label}</p>
      <p className="text-xs text-gray-500">{unit}</p>
    </div>
  );
}