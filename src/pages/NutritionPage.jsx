import React, { useState, useRef, useEffect } from 'react';
import { Camera, Search, Plus, X, Trash2, Flame, ChevronDown, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import { searchFoods } from '../data/foodDatabase';

export default function NutritionPage() {
  const { currentUser } = useAuth();
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedFood, setAnalyzedFood] = useState(null);
  const [todayLogs, setTodayLogs] = useState([]);
  const [userData, setUserData] = useState(null);
  const [selectedMeal, setSelectedMeal] = useState('breakfast');
  const [showMealSelector, setShowMealSelector] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const fileInputRef = useRef(null);

  // Load user data and today's logs
  useEffect(() => {
    async function loadData() {
      if (!currentUser) return;
      
      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setUserData(userDoc.data());
        }
        
        // Load today's nutrition logs
        const today = new Date().toISOString().split('T')[0];
        const logDoc = await getDoc(doc(db, 'nutrition_logs', `${currentUser.uid}_${today}`));
        if (logDoc.exists()) {
          setTodayLogs(logDoc.data().foods || []);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      }
    }
    loadData();
  }, [currentUser]);

  const handleCameraClick = () => {
    fileInputRef.current.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('La imagen es demasiado grande. Por favor, selecciona una imagen menor a 5MB.');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecciona un archivo de imagen válido.');
      return;
    }

    const imageUrl = URL.createObjectURL(file);
    setSelectedImage(imageUrl);
    setAnalyzing(true);
    setAnalyzedFood(null);

    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64Image = reader.result;
          
          // Call the API endpoint
          const response = await fetch('/api/analyze-food', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ imageBase64: base64Image }),
          });

          if (!response.ok) {
            throw new Error('Error al analizar la imagen');
          }

          const data = await response.json();
          setAnalyzedFood({
            name: data.name,
            cal: Math.round(data.calories),
            p: Math.round(data.protein),
            c: Math.round(data.carbs),
            f: Math.round(data.fat),
            meal: selectedMeal,
          });
          setAnalyzing(false);
        } catch (error) {
          console.error("Error analyzing image:", error);
          toast.error('Error al analizar la imagen. Por favor, intenta de nuevo o usa la búsqueda manual.');
          setAnalyzing(false);
        }
      };
      
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error processing image:", error);
      toast.error('Error al procesar la imagen. Por favor, intenta de nuevo.');
      setAnalyzing(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setAnalyzedFood(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const addFoodToLog = async (food, meal = selectedMeal) => {
    if (!currentUser) return;

    const today = new Date().toISOString().split('T')[0];
    const foodEntry = {
      ...food,
      meal,
      timestamp: new Date().toISOString(),
      id: Date.now().toString(),
    };

    try {
      const logRef = doc(db, 'nutrition_logs', `${currentUser.uid}_${today}`);
      const logDoc = await getDoc(logRef);

      if (logDoc.exists()) {
        await updateDoc(logRef, {
          foods: arrayUnion(foodEntry),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(logRef, {
          userId: currentUser.uid,
          date: today,
          foods: [foodEntry],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setTodayLogs([...todayLogs, foodEntry]);
      toast.success(`✓ ${food.name} añadido a ${mealTypes.find(m => m.value === meal)?.label}`);
      
      // Clear analyzed food if adding from camera
      if (analyzedFood && food === analyzedFood) {
        clearImage();
      }
    } catch (error) {
      console.error("Error adding food:", error);
      toast.error('Error al añadir alimento. Intenta de nuevo.');
    }
  };

  const removeFoodFromLog = async (foodId) => {
    if (!currentUser) return;

    const today = new Date().toISOString().split('T')[0];
    const newLogs = todayLogs.filter(f => f.id !== foodId);

    try {
      await updateDoc(doc(db, 'nutrition_logs', `${currentUser.uid}_${today}`), {
        foods: newLogs,
        updatedAt: serverTimestamp(),
      });
      setTodayLogs(newLogs);
      toast.success('Alimento eliminado');
    } catch (error) {
      console.error("Error removing food:", error);
      toast.error('Error al eliminar alimento');
    }
  };

  const filteredFoods = searchFoods(searchQuery).filter(food => 
    selectedCategory === 'all' || food.category === selectedCategory
  );

  const foodCategories = [
    { value: 'all', label: 'Todos', emoji: '🍽️' },
    { value: 'protein', label: 'Proteínas', emoji: '🥩' },
    { value: 'carbs', label: 'Carbohidratos', emoji: '🍚' },
    { value: 'vegetables', label: 'Verduras', emoji: '🥬' },
    { value: 'fats', label: 'Grasas', emoji: '🥑' },
  ];

  // Calculate today's totals
  const todayTotals = todayLogs.reduce(
    (acc, food) => ({
      cal: acc.cal + (food.cal || 0),
      p: acc.p + (food.p || 0),
      c: acc.c + (food.c || 0),
      f: acc.f + (food.f || 0),
    }),
    { cal: 0, p: 0, c: 0, f: 0 }
  );

  const targetMacros = userData?.macros || { calories: 2000, protein: 150, carbs: 200, fat: 60 };

  const mealTypes = [
    { value: 'breakfast', label: 'Desayuno', emoji: '🌅' },
    { value: 'lunch', label: 'Comida', emoji: '☀️' },
    { value: 'dinner', label: 'Cena', emoji: '🌙' },
    { value: 'snack', label: 'Snack', emoji: '🍎' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-white mb-2">Nutrición Inteligente</h1>
        <p className="text-gray-400">Registra tus comidas y alcanza tus objetivos.</p>
      </header>

      {/* Today's Progress */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-6 border border-blue-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Flame className="text-orange-400" />
            Progreso de Hoy
          </h2>
          <div className="text-right">
            <p className="text-sm text-blue-300">Calorías</p>
            <p className="text-2xl font-bold text-white">
              {Math.round(todayTotals.cal)} / {targetMacros.calories}
            </p>
          </div>
        </div>

        {/* Progress Bars */}
        <div className="space-y-3">
          <MacroProgressBar 
            label="Proteína" 
            current={Math.round(todayTotals.p)} 
            target={targetMacros.protein} 
            color="blue" 
            unit="g"
          />
          <MacroProgressBar 
            label="Carbohidratos" 
            current={Math.round(todayTotals.c)} 
            target={targetMacros.carbs} 
            color="yellow" 
            unit="g"
          />
          <MacroProgressBar 
            label="Grasas" 
            current={Math.round(todayTotals.f)} 
            target={targetMacros.fat} 
            color="red" 
            unit="g"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Camera Section */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 rounded-2xl p-6 border border-emerald-800 relative overflow-hidden">
          <div className="relative z-10">
            <input 
              type="file" 
              accept="image/*" 
              capture="environment" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            
            {!selectedImage ? (
              <>
                <Camera className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <h2 className="text-xl font-bold text-white mb-2 text-center">Escanear con IA</h2>
                <p className="text-emerald-200 text-sm mb-4 text-center">
                  Toma una foto de tu comida y obtén los valores nutricionales al instante.
                </p>
                
                {/* Meal Selector */}
                <div className="mb-4">
                  <button
                    onClick={() => setShowMealSelector(!showMealSelector)}
                    className="w-full bg-emerald-800/50 text-white px-4 py-2 rounded-lg flex items-center justify-between"
                  >
                    <span>{mealTypes.find(m => m.value === selectedMeal)?.emoji} {mealTypes.find(m => m.value === selectedMeal)?.label}</span>
                    <ChevronDown className={`transition-transform ${showMealSelector ? 'rotate-180' : ''}`} />
                  </button>
                  {showMealSelector && (
                    <div className="mt-2 bg-emerald-800 rounded-lg overflow-hidden">
                      {mealTypes.map(meal => (
                        <button
                          key={meal.value}
                          onClick={() => {
                            setSelectedMeal(meal.value);
                            setShowMealSelector(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-emerald-700 text-white flex items-center gap-2"
                        >
                          <span>{meal.emoji}</span>
                          <span>{meal.label}</span>
                          {selectedMeal === meal.value && <CheckCircle className="ml-auto w-4 h-4" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button 
                  onClick={handleCameraClick}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-6 rounded-full shadow-lg transition transform hover:scale-105"
                >
                  📸 Abrir Cámara
                </button>
              </>
            ) : (
              <div>
                <div className="relative rounded-xl overflow-hidden shadow-2xl border-2 border-emerald-500 mb-4">
                  <img src={selectedImage} alt="Preview" className="w-full h-48 object-cover" />
                  <button 
                    onClick={clearImage}
                    className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white p-2 rounded-full transition"
                  >
                    <X size={18} />
                  </button>
                </div>
                
                {analyzing ? (
                  <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400 mb-2"></div>
                    <p className="text-emerald-200">Analizando con IA...</p>
                  </div>
                ) : analyzedFood ? (
                  <div className="bg-emerald-800/50 rounded-lg p-4">
                    <p className="font-bold text-white text-lg mb-2">{analyzedFood.name}</p>
                    <p className="text-sm text-emerald-200 mb-3">
                      {analyzedFood.cal} kcal • P: {analyzedFood.p}g • C: {analyzedFood.c}g • G: {analyzedFood.f}g
                    </p>
                    <button
                      onClick={() => addFoodToLog(analyzedFood)}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-2 rounded-lg transition"
                    >
                      Añadir a {mealTypes.find(m => m.value === selectedMeal)?.label}
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
          <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 right-0 w-40 h-40 bg-teal-500/10 rounded-full translate-x-1/3 translate-y-1/3"></div>
        </div>

        {/* Manual Search Section */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-xl font-bold text-white mb-4">Buscar Alimento</h3>
          
          {/* Category Filter */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
            {foodCategories.map(cat => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${
                  selectedCategory === cat.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Buscar (ej: Pollo, Arroz, Huevo...)" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredFoods.slice(0, 20).map(food => (
              <div key={food.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition">
                <div className="flex-1">
                  <p className="font-semibold text-white text-sm">{food.name}</p>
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
              <p className="text-center text-gray-500 py-8">No se encontraron alimentos.</p>
            )}
            {filteredFoods.length > 20 && (
              <p className="text-center text-gray-400 text-sm py-2">
                Mostrando 20 de {filteredFoods.length} resultados. Refina tu búsqueda.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Today's Log */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-xl font-bold text-white mb-4">Registro de Hoy</h3>
        
        {todayLogs.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No has registrado ningún alimento hoy. ¡Empieza ahora!</p>
        ) : (
          <div className="space-y-4">
            {['breakfast', 'lunch', 'dinner', 'snack'].map(mealType => {
              const mealFoods = todayLogs.filter(f => f.meal === mealType);
              if (mealFoods.length === 0) return null;
              
              const mealLabel = mealTypes.find(m => m.value === mealType);
              const mealTotals = mealFoods.reduce((acc, f) => ({
                cal: acc.cal + f.cal,
                p: acc.p + f.p,
                c: acc.c + f.c,
                f: acc.f + f.f,
              }), { cal: 0, p: 0, c: 0, f: 0 });

              return (
                <div key={mealType} className="bg-gray-700/30 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-white flex items-center gap-2">
                      <span className="text-2xl">{mealLabel?.emoji}</span>
                      {mealLabel?.label}
                    </h4>
                    <p className="text-sm text-gray-400">
                      {Math.round(mealTotals.cal)} kcal
                    </p>
                  </div>
                  <div className="space-y-2">
                    {mealFoods.map(food => (
                      <div key={food.id} className="flex items-center justify-between p-2 bg-gray-800 rounded-lg">
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium">{food.name}</p>
                          <p className="text-xs text-gray-400">
                            {food.cal} kcal • P: {food.p}g • C: {food.c}g • G: {food.f}g
                          </p>
                        </div>
                        <button
                          onClick={() => removeFoodFromLog(food.id)}
                          className="p-1 text-red-400 hover:text-red-300 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function MacroProgressBar({ label, current, target, color, unit }) {
  const percentage = Math.min((current / target) * 100, 100);
  const colorClasses = {
    blue: 'bg-blue-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
  };

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-white font-medium">{label}</span>
        <span className="text-gray-300">{current}{unit} / {target}{unit}</span>
      </div>
      <div className="w-full bg-gray-700 rounded-full h-2">
        <div 
          className={`h-2 rounded-full ${colorClasses[color]} transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
}