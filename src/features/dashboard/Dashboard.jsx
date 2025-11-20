import React, { useEffect, useState } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Dumbbell, Utensils, User, CalendarCheck } from 'lucide-react';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completedExercises, setCompletedExercises] = useState({});

  useEffect(() => {
    async function fetchUserData() {
      if (!currentUser) return;
      
      try {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setUserData(docSnap.data());
        } else {
          // Si no tiene datos, redirigir al onboarding
          navigate('/onboarding');
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchUserData();
  }, [currentUser, navigate]);

  const handleToggleExercise = (exerciseIndex) => {
    setCompletedExercises(prev => ({
      ...prev,
      [exerciseIndex]: !prev[exerciseIndex]
    }));
    // Aquí podrías guardar el progreso en Firestore si quisieras persistencia diaria
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Cargando tu plan...</div>;
  }

  if (!userData) return null;

  // 1. Obtener el entreno de hoy
  const { plan, currentWeek, currentDay, profile } = userData;
  const weekData = plan.find(w => w.weekNumber === currentWeek);
  // Ajuste de índice (currentDay 1 = índice 0)
  const todayWorkout = weekData?.days[currentDay - 1];

  // 2. Calcular Macros (Mifflin-St Jeor)
  // Hombres: (10 x peso) + (6.25 x altura) - (5 x edad) + 5
  // Mujeres: (10 x peso) + (6.25 x altura) - (5 x edad) - 161
  let bmr = (10 * profile.weight) + (6.25 * profile.height) - (5 * profile.age);
  bmr += profile.gender === 'male' ? 5 : -161;

  // Factor de actividad (estimado moderado por el plan)
  const tdee = bmr * 1.55; 
  
  // Ajuste por objetivo
  const targetCalories = profile.goal === 'lose_fat' ? tdee - 500 : tdee + 300;

  // Macros aproximados: Prot 2g/kg, Grasa 0.8g/kg, Resto Carbos
  const proteinGrams = profile.weight * 2;
  const fatGrams = profile.weight * 0.8;
  const carbGrams = (targetCalories - (proteinGrams * 4) - (fatGrams * 9)) / 4;

  const macroData = [
    { name: 'Proteína', value: Math.round(proteinGrams), color: '#34D399' }, // Emerald
    { name: 'Carbos', value: Math.round(carbGrams), color: '#60A5FA' },    // Blue
    { name: 'Grasas', value: Math.round(fatGrams), color: '#FBBF24' },     // Amber
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-20">
      {/* Header */}
      <header className="p-6 bg-gray-800 border-b border-gray-700">
        <h1 className="text-2xl font-bold">Hola, Titán 👋</h1>
        <p className="text-gray-400 text-sm">Semana {currentWeek} • Día {currentDay}</p>
      </header>

      <main className="p-4 space-y-6">
        {/* Tarjeta de Entreno de Hoy */}
        <section className="bg-gray-800 rounded-xl p-5 shadow-lg border border-gray-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-blue-400 flex items-center gap-2">
              <Dumbbell size={20} />
              Entreno de Hoy
            </h2>
            <span className="text-xs bg-blue-900 text-blue-200 px-2 py-1 rounded-full">
              {todayWorkout?.dayName}
            </span>
          </div>

          {todayWorkout?.isRest ? (
            <div className="text-center py-8 text-gray-400">
              <p className="text-lg">¡Día de Descanso! 😴</p>
              <p className="text-sm">Recupérate para mañana.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayWorkout?.exercises.map((ex, idx) => (
                <div 
                  key={idx} 
                  onClick={() => handleToggleExercise(idx)}
                  className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                    completedExercises[idx] ? 'bg-green-900/20 border-green-800' : 'bg-gray-700/50 hover:bg-gray-700'
                  }`}
                >
                  <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center flex-shrink-0 ${
                    completedExercises[idx] ? 'bg-green-500 border-green-500' : 'border-gray-500'
                  }`}>
                    {completedExercises[idx] && <span className="text-black text-xs font-bold">✓</span>}
                  </div>
                  <div>
                    <h3 className={`font-semibold ${completedExercises[idx] ? 'text-gray-500 line-through' : 'text-white'}`}>
                      {ex.name}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {ex.sets} series x {ex.reps} • {ex.rest} descanso
                    </p>
                    {ex.notes && <p className="text-xs text-blue-300 mt-1">{ex.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Tarjeta de Nutrición */}
        <section className="bg-gray-800 rounded-xl p-5 shadow-lg border border-gray-700">
          <h2 className="text-xl font-bold text-emerald-400 flex items-center gap-2 mb-4">
            <Utensils size={20} />
            Objetivo Diario
          </h2>
          
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="h-40 w-40 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroData}
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {macroData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className="text-xl font-bold">{Math.round(targetCalories)}</span>
                <span className="text-xs text-gray-400">Kcal</span>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-3 gap-2 w-full">
              {macroData.map((macro) => (
                <div key={macro.name} className="bg-gray-700/50 p-2 rounded-lg text-center">
                  <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: macro.color }}></div>
                  <p className="text-xs text-gray-400">{macro.name}</p>
                  <p className="font-bold">{macro.value}g</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-gray-800 border-t border-gray-700 pb-safe">
        <div className="flex justify-around items-center h-16">
          <button className="flex flex-col items-center justify-center w-full h-full text-blue-400">
            <CalendarCheck size={24} />
            <span className="text-xs mt-1">Hoy</span>
          </button>
          <button className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-white transition">
            <Dumbbell size={24} />
            <span className="text-xs mt-1">Rutina</span>
          </button>
          <button className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-white transition">
            <Utensils size={24} />
            <span className="text-xs mt-1">Dieta</span>
          </button>
          <button className="flex flex-col items-center justify-center w-full h-full text-gray-400 hover:text-white transition">
            <User size={24} />
            <span className="text-xs mt-1">Perfil</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
