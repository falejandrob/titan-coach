import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Dumbbell, Flame, Utensils, Calendar, CheckCircle, Circle, Award, TrendingDown, Info, ChevronDown, ChevronUp
} from 'lucide-react';

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedDay, setExpandedDay] = useState(null);

  useEffect(() => {
    async function fetchData() {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserData(docSnap.data());
        }
      }
      setLoading(false);
    }
    fetchData();
  }, [currentUser]);

  const handleToggleExercise = async (dayIndex, exerciseIndex) => {
    if (!userData) return;

    const newPlan = [...userData.plan];
    const currentWeek = userData.currentWeek - 1; // 0-indexed
    const day = newPlan[currentWeek].days[dayIndex];
    
    // Toggle completed status
    day.exercises[exerciseIndex].completed = !day.exercises[exerciseIndex].completed;

    // Optimistic update
    setUserData({ ...userData, plan: newPlan });

    // Save to Firestore
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        plan: newPlan
      });
    } catch (error) {
      console.error("Error updating exercise:", error);
      // Revert if error (optional implementation)
    }
  };

  if (loading) return <div className="text-white text-center mt-20">Cargando tu panel...</div>;
  if (!userData) return <div className="text-white text-center mt-20">No se encontraron datos.</div>;

  const { profile, macros, plan, currentWeek } = userData;
  const currentWeekData = plan[currentWeek - 1];
  
  // Datos simulados para el gráfico de progreso
  const progressData = [
    { name: 'Sem 1', peso: profile.weight },
    { name: 'Sem 2', peso: profile.weight - 0.5 },
    { name: 'Sem 3', peso: profile.weight - 1.2 },
    { name: 'Sem 4', peso: profile.weight - 1.8 },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Header - Enhanced */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-white">Hola, Titán</h1>
            <span className="px-3 py-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-bold rounded-full flex items-center gap-1">
              <Award size={14} />
              Semana {currentWeek}/10
            </span>
          </div>
          <p className="text-gray-400 flex items-center gap-2">
            <TrendingDown size={16} className="text-emerald-400" />
            Objetivo: {profile.goal === 'lose_fat' ? 'Perder Grasa' : 'Ganar Músculo'}
          </p>
        </div>
        <div className="bg-gradient-to-br from-orange-900/50 to-red-900/50 p-4 rounded-xl border border-orange-800 flex items-center gap-3 shadow-lg">
          <div className="text-right">
            <p className="text-xs text-orange-200">Calorías Diarias</p>
            <p className="text-2xl font-bold text-orange-400">{macros.calories} kcal</p>
          </div>
          <Flame className="text-orange-500 w-8 h-8" />
        </div>
      </header>

      {/* Macros Cards - Enhanced with tooltips */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MacroCard 
          title="Proteína" 
          value={`${macros.protein}g`} 
          color="text-blue-400" 
          icon={<Dumbbell />}
          tooltip="Esencial para construir y reparar músculos"
        />
        <MacroCard 
          title="Carbohidratos" 
          value={`${macros.carbs}g`} 
          color="text-yellow-400" 
          icon={<Utensils />}
          tooltip="Tu principal fuente de energía para entrenar"
        />
        <MacroCard 
          title="Grasas" 
          value={`${macros.fat}g`} 
          color="text-red-400" 
          icon={<Flame />}
          tooltip="Necesarias para hormonas y absorción de vitaminas"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Workout Section (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-500" />
            Tu Semana
          </h2>
          
          <div className="space-y-4">
            {currentWeekData.days.map((day, dayIndex) => {
              const isExpanded = expandedDay === dayIndex;
              return (
                <div key={dayIndex} className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden transition-all hover:border-gray-600">
                  <div 
                    className="flex justify-between items-center p-5 cursor-pointer"
                    onClick={() => setExpandedDay(isExpanded ? null : dayIndex)}
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold text-white">{day.dayName}</h3>
                      {day.isRest && <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">Descanso</span>}
                    </div>
                    {!day.isRest && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-400">{day.exercises.length} ejercicios</span>
                        {isExpanded ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                      </div>
                    )}
                  </div>

                  {isExpanded && !day.isRest && (
                    <div className="px-5 pb-5 space-y-3 animate-fadeIn">
                      {day.exercises.map((ex, exIndex) => (
                        <div 
                          key={exIndex} 
                          onClick={() => handleToggleExercise(dayIndex, exIndex)}
                          className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition-all ${
                            ex.completed ? 'bg-emerald-900/20 border border-emerald-800' : 'bg-gray-700/50 hover:bg-gray-700 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            {ex.completed ? (
                              <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                            ) : (
                              <Circle className="w-5 h-5 text-gray-500 flex-shrink-0" />
                            )}
                            <div className="flex-1">
                              <p className={`font-medium ${ex.completed ? 'text-gray-400 line-through' : 'text-white'}`}>
                                {ex.name}
                              </p>
                              <p className="text-xs text-gray-400">{ex.sets} series x {ex.reps} reps</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {isExpanded && day.isRest && (
                    <div className="px-5 pb-5">
                      <p className="text-gray-500 text-sm italic">
                        Recupérate para mañana. Considera una caminata ligera de 30 minutos.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar (Progress & Stats) */}
        <div className="space-y-6">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <TrendingDown className="text-blue-400" />
              Progreso de Peso
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                    labelStyle={{ color: '#9CA3AF' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="peso" 
                    stroke="#3B82F6" 
                    strokeWidth={3} 
                    dot={{ r: 5, fill: '#3B82F6', strokeWidth: 2, stroke: '#1F2937' }} 
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Tendencia: {profile.goal === 'lose_fat' ? '↓ Perdiendo peso' : '↑ Ganando músculo'}
            </p>
          </div>

          {/* Achievements Section */}
          <div className="bg-gradient-to-br from-purple-900/50 to-pink-900/50 rounded-xl p-6 border border-purple-800 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Award className="text-yellow-400" />
              Logros Recientes
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
                <div className="text-2xl">🔥</div>
                <div>
                  <p className="text-white font-medium text-sm">Racha de 3 días</p>
                  <p className="text-gray-400 text-xs">¡Sigue así!</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
                <div className="text-2xl">💪</div>
                <div>
                  <p className="text-white font-medium text-sm">20 ejercicios completados</p>
                  <p className="text-gray-400 text-xs">Esta semana</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-900 to-indigo-900 rounded-xl p-6 border border-blue-800 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Info className="text-blue-300" />
              Consejo del Día
            </h3>
            <p className="text-blue-200 text-sm">
              "La consistencia vence a la intensidad. Recuerda calentar antes de entrenar y no te saltes el día de pierna."
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

function MacroCard({ title, value, color, icon, tooltip }) {
  return (
    <div className="bg-gray-800 p-5 rounded-xl border border-gray-700 flex items-center justify-between hover:border-gray-600 transition shadow-lg group" title={tooltip}>
      <div>
        <p className="text-gray-400 text-sm flex items-center gap-2">
          {title}
          <Info size={14} className="text-gray-600 opacity-0 group-hover:opacity-100 transition" />
        </p>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
      </div>
      <div className={`p-3 rounded-lg bg-gray-700/50 ${color}`}>
        {React.cloneElement(icon, { size: 24 })}
      </div>
    </div>
  );
}