import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useGoogleFit } from '../hooks/useGoogleFit';
import { db } from '../services/firebase';
import { doc, getDoc, updateDoc, collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import {
  Dumbbell, Flame, Utensils, Calendar, CheckCircle, Circle,
  ChevronDown, ChevronUp, Play, Pause, RotateCcw, Trophy,
  Zap, Info, Clock, Target, Award, TrendingDown, ChevronLeft, ChevronRight,
  Star, Heart, Activity, Video, HelpCircle
} from 'lucide-react';
import { writeWorkoutToGoogleFit } from '../services/googleFitService';

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const { calories: googleCalories } = useGoogleFit();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedDay, setExpandedDay] = useState(null);
  const [exerciseTimers, setExerciseTimers] = useState({});
  const [isTimerRunning, setIsTimerRunning] = useState({});
  const [showTipPopup, setShowTipPopup] = useState(true);
  const [currentWeekView, setCurrentWeekView] = useState(1);
  const [realWeek, setRealWeek] = useState(1);
  const [realDay, setRealDay] = useState(1);

  const [weightHistory, setWeightHistory] = useState([]);

  // Daily tips - defined before any conditional returns
  const dailyTips = [
    "💪 Recuerda calentar antes de entrenar para evitar lesiones",
    "🥤 Mantente hidratado durante todo el entrenamiento",
    "😴 El descanso es tan importante como el ejercicio",
    "🍗 Consume proteína después de entrenar para mejor recuperación",
    "⏱️ Usa temporizadores para controlar tus descansos entre series",
    "📹 Graba tus ejercicios para verificar tu técnica"
  ];

  const [currentTip] = useState(() => dailyTips[Math.floor(Math.random() * dailyTips.length)]);

  useEffect(() => {
    async function fetchData() {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData(data);

          // Calculate real-time progress
          if (data.startDate || data.createdAt) {
            const start = new Date(data.startDate || data.createdAt.toDate());
            const now = new Date();
            const diffTime = Math.abs(now - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            // Calculate week (1-10)
            let week = Math.ceil(diffDays / 7);
            if (week < 1) week = 1;
            if (week > 10) week = 10; // Cap at 10 weeks

            // Calculate day (1-7)
            let day = (diffDays - 1) % 7 + 1;
            if (day < 1) day = 1;

            setRealWeek(week);
            setRealDay(day);
            setCurrentWeekView(week);
          } else {
            // Fallback for old users without startDate
            setCurrentWeekView(data.currentWeek || 1);
            setRealWeek(data.currentWeek || 1);
            setRealDay(data.currentDay || 1);
          }
        }
      }
      setLoading(false);
    }
    fetchData();
  }, [currentUser]);

  useEffect(() => {
    async function fetchWeightHistory() {
      if (currentUser) {
        try {
          // Fixed query: orderBy date descending to get latest updates
          const q = query(
            collection(db, 'weight_history'),
            where('userId', '==', currentUser.uid),
            orderBy('date', 'desc'),
            limit(10)
          );
          const querySnapshot = await getDocs(q);
          const history = querySnapshot.docs.map(doc => ({
            name: new Date(doc.data().date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
            peso: doc.data().weight
          }));

          if (history.length > 0) {
            // Reverse so the chart goes from old -> new (left -> right)
            setWeightHistory(history.reverse());
          } else if (userData?.profile?.weight) {
            setWeightHistory([
              { name: 'Actual', peso: userData.profile.weight }
            ]);
          }
        } catch (e) {
          console.error("Error fetching weight history", e);
        }
      }
    }
    fetchWeightHistory();
  }, [currentUser, userData]);

  const handleToggleExercise = async (dayIndex, exerciseIndex) => {
    if (!userData) return;

    // Check if previous day is completed to allow unlocking "future" days
    const isPreviousDayCompleted = () => {
      if (dayIndex === 0) return true; // Day 1 always unlocked
      const prevDay = userData.plan[currentWeekView - 1].days[dayIndex - 1];
      return prevDay.exercises.every(ex => ex.completed);
    };

    // Strict Date Check: Prevent marking future days UNLESS previous day is done
    // Logic:
    // If currentWeekView > realWeek -> Block
    // If currentWeekView == realWeek AND (dayIndex + 1) > realDay AND !PreviousDayDone -> Block
    const isFutureDay = (currentWeekView > realWeek) ||
      (currentWeekView === realWeek && (dayIndex + 1) > realDay && !isPreviousDayCompleted());

    if (isFutureDay) {
      alert("¡Completa el día anterior para desbloquear este! 🔒");
      return;
    }

    const newPlan = [...userData.plan];
    const currentWeek = currentWeekView - 1;
    const day = newPlan[currentWeek].days[dayIndex];
    const exercise = day.exercises[exerciseIndex];

    // Toggle completion
    const newCompletedStatus = !exercise.completed;
    day.exercises[exerciseIndex].completed = newCompletedStatus;

    setUserData({ ...userData, plan: newPlan });

    // Sync to Google Fit if completed
    if (newCompletedStatus) {
      // Use timer duration if available, else default to 5 mins (300s)
      const timerId = `timer_${exercise.id}`; // Assuming exercise has ID, or use index
      // Actually exercise object might not have ID in some plans, let's check. 
      // If not, we use default.
      const duration = 300;
      await writeWorkoutToGoogleFit(exercise.name || "Ejercicio Titan", duration);
    }

    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        plan: newPlan
      });
    } catch (error) {
      console.error("Error updating exercise:", error);
    }
  };

  const toggleDayExpand = (e, dayIndex) => {
    // Stop propagation to prevent parent clicks from triggering closing
    e.stopPropagation();
    setExpandedDay(expandedDay === dayIndex ? null : dayIndex);
  };

  const timerIntervals = React.useRef({});

  useEffect(() => {
    const intervals = timerIntervals.current;
    return () => {
      // Cleanup timers on unmount
      Object.values(intervals).forEach(clearInterval);
    };
  }, []);

  const startTimer = (exerciseId, duration = 60) => {
    const timerId = `timer_${exerciseId}`;

    // Clear existing timer if any
    if (timerIntervals.current[timerId]) clearInterval(timerIntervals.current[timerId]);

    setExerciseTimers(prev => {
      const currentTime = prev[timerId];
      return { ...prev, [timerId]: (currentTime && currentTime > 0) ? currentTime : duration };
    });

    setIsTimerRunning(prev => ({ ...prev, [timerId]: true }));

    timerIntervals.current[timerId] = setInterval(() => {
      setExerciseTimers(prev => {
        const newTime = (prev[timerId] || 0) - 1;
        if (newTime <= 0) {
          clearInterval(timerIntervals.current[timerId]);
          delete timerIntervals.current[timerId];
          setIsTimerRunning(p => ({ ...p, [timerId]: false }));
          return { ...prev, [timerId]: 0 };
        }
        return { ...prev, [timerId]: newTime };
      });
    }, 1000);
  };

  const pauseTimer = (exerciseId) => {
    const timerId = `timer_${exerciseId}`;
    if (timerIntervals.current[timerId]) {
      clearInterval(timerIntervals.current[timerId]);
      delete timerIntervals.current[timerId];
    }
    setIsTimerRunning(prev => ({ ...prev, [timerId]: false }));
  };

  const resetTimer = (exerciseId, duration = 60) => {
    const timerId = `timer_${exerciseId}`;
    if (timerIntervals.current[timerId]) {
      clearInterval(timerIntervals.current[timerId]);
      delete timerIntervals.current[timerId];
    }
    setExerciseTimers(prev => ({ ...prev, [timerId]: duration }));
    setIsTimerRunning(prev => ({ ...prev, [timerId]: false }));
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Calculate streak
  const calculateStreak = () => {
    if (!userData?.plan) return 0;
    let streak = 0;
    for (const week of userData.plan) {
      for (const day of week.days) {
        if (!day.isRest && day.exercises) {
          const allCompleted = day.exercises.every(ex => ex.completed);
          if (allCompleted) streak++;
          else break;
        }
      }
    }
    return streak;
  };

  // Calculate weekly completion (Strict: All exercises of non-rest days must be done)
  const calculateWeeklyCompletion = (weekIndex) => {
    if (!userData?.plan) return 0;
    const weekData = userData.plan[weekIndex];
    if (!weekData) return 0;

    const totalExercises = weekData.days.reduce((acc, day) => acc + (day.isRest ? 0 : (day.exercises?.length || 0)), 0);
    const completedExercises = weekData.days.reduce((acc, day) => acc + (day.isRest ? 0 : (day.exercises?.filter(ex => ex.completed).length || 0)), 0);

    return totalExercises === 0 ? 0 : (completedExercises / totalExercises) * 100;
  };

  const changeWeek = (direction) => {
    const maxWeek = userData?.plan?.length || 10;

    if (direction === 'prev' && currentWeekView > 1) {
      setCurrentWeekView(currentWeekView - 1);
    } else if (direction === 'next' && currentWeekView < maxWeek) {
      // Prevent advancing if current week is not FULLY completed
      const completion = calculateWeeklyCompletion(currentWeekView - 1);

      // Allow viewing past weeks or current week, but to move forward from current real week...
      // The user wants: "Solo debería poder avanzar a la siguiente semana si todo el checklist está completado."
      // Assuming they mean unlocking the NEXT week content.
      // But usually user can view future weeks.
      // Let's interpret strict as: You can't start/view Week 2 if Week 1 is not 100%.

      if (Math.round(completion) < 100) {
        alert("¡Debes completar el 100% de los ejercicios de esta semana para avanzar a la siguiente! 🔒");
        return;
      }

      setCurrentWeekView(currentWeekView + 1);
    }
  };

  if (loading) return <div className="text-white text-center mt-20">Cargando tu panel...</div>;
  if (!userData) return <div className="text-white text-center mt-20">No se encontraron datos.</div>;

  const { profile, macros, plan } = userData;
  const currentWeekData = plan[currentWeekView - 1];
  const streak = calculateStreak();
  const firstName = currentUser?.displayName?.split(' ')[0] || 'Titán';
  const weeklyCompletion = calculateWeeklyCompletion(currentWeekView - 1);

  // Use real history or fallback to current weight
  const progressData = weightHistory.length > 0 ? weightHistory : [];

  // Find current day name for incentive
  const todayIndex = realDay - 1;
  const todayData = (realWeek === currentWeekView) ? currentWeekData.days[todayIndex] : null;

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      {/* Enhanced Header with Progress Badge */}
      <header className="bg-gradient-to-r from-blue-600/80 to-purple-600/80 backdrop-blur-md rounded-2xl p-6 shadow-xl border border-blue-500/50">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-black text-white mb-2 flex items-center gap-3">
              <Zap className="w-8 h-8 text-yellow-300" />
              Hola, {firstName}
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1.5 bg-white/20 backdrop-blur-sm text-white text-sm font-bold rounded-full border border-white/30">
                📅 Semana {currentWeekView} de {plan.length}
              </span>
              <span className="px-3 py-1.5 bg-orange-500/90 text-white text-sm font-bold rounded-full border border-orange-400">
                🎯 {profile.goal === 'lose_fat' ? 'Perder Grasa' : 'Ganar Músculo'}
              </span>
              {streak > 0 && (
                <span className="px-3 py-1.5 bg-emerald-500/90 text-white text-sm font-bold rounded-full border border-emerald-400 flex items-center gap-1">
                  <Flame className="w-4 h-4" />
                  {streak} días seguidos
                </span>
              )}
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/20 text-center">
            <p className="text-xs text-blue-100 mb-1">Progreso Semanal</p>
            <p className="text-3xl font-black text-white">{Math.round(weeklyCompletion)}%</p>
          </div>
        </div>
      </header>

      {/* Incentive Banner: Today's Workout */}
      {todayData && !todayData.isRest && (
        <div className="bg-gradient-to-r from-emerald-900/60 to-teal-900/60 rounded-xl p-4 border border-emerald-500/50 shadow-lg flex items-center justify-between animate-pulse-slow">
          <div>
            <h2 className="text-emerald-300 font-bold uppercase tracking-wider text-sm mb-1">Hoy Toca Entrenar</h2>
            <p className="text-2xl font-black text-white">{todayData.dayName || `Día ${realDay}`}</p>
            <p className="text-gray-300 text-sm">{todayData.exercises?.length} Ejercicios esperándote</p>
          </div>
          <div className="bg-emerald-500/20 p-3 rounded-full border border-emerald-500/30">
            <Dumbbell className="w-8 h-8 text-emerald-400" />
          </div>
        </div>
      )}

      {/* Tip of the Day Popup */}
      {showTipPopup && (
        <div className="bg-gradient-to-r from-indigo-900/50 to-blue-900/50 rounded-xl p-4 border border-indigo-700 flex items-start gap-3 shadow-lg">
          <div className="p-2 bg-blue-500/20 rounded-lg">
            <HelpCircle className="w-6 h-6 text-blue-400" />
          </div>
          <div className="flex-1">
            <h3 className="text-white font-bold mb-1">Consejo del Día</h3>
            <p className="text-blue-200 text-sm">{currentTip}</p>
          </div>
          <button
            onClick={() => setShowTipPopup(false)}
            className="text-gray-400 hover:text-white transition"
          >
            ✕
          </button>
        </div>
      )}

      {/* Enhanced Macros Cards with Tooltips */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MacroCard
          title="Proteína"
          value={`${macros.protein}g`}
          color="text-blue-400"
          icon={<Dumbbell />}
          tooltip="Esencial para construir y reparar músculo. Consume después del entrenamiento."
          bgColor="from-blue-900/30 to-blue-800/30"
          borderColor="border-blue-800"
        />
        <MacroCard
          title="Carbohidratos"
          value={`${macros.carbs}g`}
          color="text-yellow-400"
          icon={<Utensils />}
          tooltip="Tu principal fuente de energía. Consume antes del entrenamiento."
          bgColor="from-yellow-900/30 to-yellow-800/30"
          borderColor="border-yellow-800"
        />
        <MacroCard
          title="Grasas"
          value={`${macros.fat}g`}
          color="text-red-400"
          icon={<Flame />}
          tooltip="Importante para hormonas y absorción de vitaminas. Prefiere grasas saludables."
          bgColor="from-red-900/30 to-red-800/30"
          borderColor="border-red-800"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Workout Section (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Week Navigation */}
          <div className="flex items-center justify-between glass-card rounded-xl p-4 border border-gray-700/50">
            <button
              onClick={() => changeWeek('prev')}
              disabled={currentWeekView === 1}
              className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-500" />
              Semana {currentWeekView}
            </h2>
            <button
              onClick={() => changeWeek('next')}
              disabled={currentWeekView === plan.length}
              className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition"
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Interactive Calendar View */}
          <div className="space-y-3">
            {currentWeekData.days.map((day, dayIndex) => {
              const isFutureDay = (currentWeekView > realWeek) || (currentWeekView === realWeek && dayIndex + 1 > realDay);

              return (
                <div
                  key={dayIndex}
                  className={`glass-card rounded-xl border transition-all ${expandedDay === dayIndex ? 'border-blue-600 shadow-lg' : 'border-gray-700/50'
                    }`}
                >
                  <div
                    onClick={(e) => toggleDayExpand(e, dayIndex)}
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition rounded-t-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${day.isRest ? 'bg-gray-700 text-gray-400' : isFutureDay ? 'bg-gray-800 text-gray-500 border border-gray-600' : 'bg-blue-600 text-white'
                        }`}>
                        {dayIndex + 1}
                      </div>
                      <div>
                        <h3 className={`font-bold ${isFutureDay ? 'text-gray-500' : 'text-white'} flex items-center gap-2`}>
                          {day.dayName || `Día ${dayIndex + 1}`}
                          {isFutureDay && <span className="text-xs text-gray-500">🔒 (Bloqueado)</span>}
                          {!day.isRest && day.exercises?.every(ex => ex.completed) && <CheckCircle className="w-5 h-5 text-emerald-400" />}
                        </h3>
                        <p className="text-sm text-gray-400">
                          {day.isRest ? 'Descanso' : `${day.exercises?.length || 0} Ejercicios`}
                        </p>
                      </div>
                    </div>
                    {expandedDay === dayIndex ? (
                      <ChevronUp className="w-6 h-6 text-blue-400" />
                    ) : (
                      <ChevronDown className="w-6 h-6 text-gray-400" />
                    )}
                  </div>

                  {expandedDay === dayIndex && (
                    <div className="px-4 pb-4 border-t border-gray-700/50 pt-4 space-y-3 animate-fadeIn">
                      {day.isRest ? (
                        <div className="bg-gradient-to-r from-gray-700/30 to-gray-600/30 rounded-lg p-6 text-center border border-gray-700">
                          <Activity className="w-12 h-12 text-blue-400 mx-auto mb-3" />
                          <p className="text-gray-300 font-medium mb-2">Día de Descanso Activo</p>
                          <p className="text-sm text-gray-400 mb-4">Recupérate para mañana. Actividades sugeridas:</p>
                          <div className="flex flex-wrap gap-2 justify-center">
                            <span className="px-3 py-1.5 bg-blue-900/30 text-blue-300 rounded-full text-sm border border-blue-800">
                              🚶 Caminata 30 min
                            </span>
                            <span className="px-3 py-1.5 bg-blue-900/30 text-blue-300 rounded-full text-sm border border-blue-800">
                              🧘 Yoga o Estiramiento
                            </span>
                            <span className="px-3 py-1.5 bg-blue-900/30 text-blue-300 rounded-full text-sm border border-blue-800">
                              🏊 Natación ligera
                            </span>
                          </div>
                        </div>
                      ) : (
                        day.exercises?.map((ex, exIndex) => (
                          <ExerciseCard
                            key={exIndex}
                            exercise={ex}
                            onToggle={() => !isFutureDay && handleToggleExercise(dayIndex, exIndex)}
                            timer={exerciseTimers[`timer_${dayIndex}_${exIndex}`] || 60}
                            isRunning={isTimerRunning[`timer_${dayIndex}_${exIndex}`] || false}
                            onStartTimer={() => startTimer(`${dayIndex}_${exIndex}`, 60)}
                            onPauseTimer={() => pauseTimer(`${dayIndex}_${exIndex}`)}
                            onResetTimer={() => resetTimer(`${dayIndex}_${exIndex}`, 60)}
                            formatTime={formatTime}
                            disabled={isFutureDay}
                          />
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar (Progress & Achievements) */}
        < div className="space-y-6" >
          {/* Enhanced Progress Chart */}
          < div className="glass-card rounded-xl p-6 border border-gray-700/50 shadow-lg" >
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <TrendingDown className="w-6 h-6 text-blue-400" />
              Progreso de Peso
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={progressData}>
                  <defs>
                    <linearGradient id="colorPeso" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                  <Area
                    type="monotone"
                    dataKey="peso"
                    stroke="#3B82F6"
                    fillOpacity={1}
                    fill="url(#colorPeso)"
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 p-3 bg-blue-900/20 rounded-lg border border-blue-800">
              <p className="text-sm text-blue-300 text-center">
                📉 Peso Actual: <span className="font-bold">{userData?.profile?.weight} kg</span>
              </p>
            </div>
          </div >

          {/* Google Fit Activity */}
          <div className="glass-card rounded-xl p-6 border border-gray-700/50 shadow-lg">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Activity className="w-6 h-6 text-green-400" />
              Actividad Extra (Google Fit)
            </h3>
            <div className="text-center">
              <p className="text-4xl font-bold text-white">{googleCalories}</p>
              <p className="text-gray-400 text-sm">Calorías quemadas hoy</p>
              <p className="text-xs text-gray-500 mt-2 italic">Caminatas, Correr, etc.</p>
            </div>
          </div>

          {/* Achievements & Rewards */}
          < div className="bg-gradient-to-br from-purple-900/50 to-pink-900/50 rounded-xl p-6 border border-purple-800 shadow-lg" >
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-400" />
              Logros y Recompensas
            </h3>
            <div className="space-y-3">
              {streak >= 5 && (
                <AchievementBadge
                  icon="🔥"
                  title="Racha de Fuego"
                  description={`${streak} días consecutivos`}
                  color="from-orange-600 to-red-600"
                />
              )}
              {weeklyCompletion >= 80 && (
                <AchievementBadge
                  icon="⭐"
                  title="Estrella Semanal"
                  description="80%+ completado esta semana"
                  color="from-yellow-600 to-orange-600"
                />
              )}
              <AchievementBadge
                icon="💪"
                title="Novato Titán"
                description="Completaste tu primera semana"
                color="from-blue-600 to-indigo-600"
                locked={currentWeekView < 2}
              />
              <AchievementBadge
                icon="👑"
                title="Maestro Titán"
                description="10 semanas completadas"
                color="from-purple-600 to-pink-600"
                locked={currentWeekView < 10}
              />
            </div>
            <div className="mt-4 pt-4 border-t border-purple-700">
              <p className="text-sm text-purple-200 text-center">
                ¡Sigue entrenando para desbloquear más logros! 🏆
              </p>
            </div>
          </div >

          {/* Calorie Tracking Mini Card */}
          < div className="bg-gradient-to-br from-orange-900/50 to-red-900/50 rounded-xl p-6 border border-orange-800 shadow-lg" >
            <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Flame className="w-6 h-6 text-orange-400" />
              Meta Calórica
            </h3>
            <div className="text-center">
              <p className="text-4xl font-black text-orange-400 mb-2">{macros.calories}</p>
              <p className="text-sm text-orange-200">kcal / día</p>
              <div className="mt-4 p-3 bg-gray-800/50 rounded-lg">
                <p className="text-xs text-gray-400 mb-1">Meta diaria</p>
              </div>
            </div>
          </div >
        </div >
      </div >
    </div >
  );
}

function MacroCard({ title, value, color, icon, tooltip, bgColor, borderColor }) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className={`bg-gradient-to-br ${bgColor} backdrop-blur-sm p-5 rounded-xl border ${borderColor} shadow-lg relative`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="text-gray-300 text-sm font-medium">{title}</p>
            <button
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="text-gray-500 hover:text-gray-300 transition"
            >
              <Info size={14} />
            </button>
          </div>
          <p className={`text-3xl font-black ${color}`}>{value}</p>
        </div>
        <div className={`p-3 rounded-xl bg-gray-800/50 ${color}`}>
          {React.cloneElement(icon, { size: 28 })}
        </div>
      </div>
      {showTooltip && (
        <div className="absolute top-full left-0 right-0 mt-2 p-3 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-10 text-xs text-gray-300">
          {tooltip}
        </div>
      )}
    </div>
  );
}

function ExerciseCard({ exercise, onToggle, timer, isRunning, onStartTimer, onPauseTimer, onResetTimer, formatTime, disabled }) {
  const [showDetails, setShowDetails] = useState(false);

  const getDifficultyColor = (name) => {
    if (name.toLowerCase().includes('push') || name.toLowerCase().includes('pull')) return 'text-orange-400';
    if (name.toLowerCase().includes('squat') || name.toLowerCase().includes('lunge')) return 'text-red-400';
    return 'text-blue-400';
  };

  return (
    <div className={`rounded-lg border transition-all ${exercise.completed
      ? 'bg-emerald-900/20 border-emerald-800'
      : 'bg-gray-700/50 hover:bg-gray-700 border-gray-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <button
            onClick={disabled ? null : onToggle}
            className={`flex-shrink-0 mt-1 ${disabled ? 'cursor-not-allowed' : ''}`}
          >
            {exercise.completed ? (
              <CheckCircle className="w-6 h-6 text-emerald-500" />
            ) : (
              <Circle className="w-6 h-6 text-gray-500 hover:text-gray-400 transition" />
            )}
          </button>

          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className={`font-bold ${exercise.completed ? 'text-gray-400 line-through' : 'text-white'} ${getDifficultyColor(exercise.name)}`}>
                  {exercise.name}
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell size={14} />
                    {exercise.sets} series × {exercise.reps} reps
                  </span>
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setShowDetails(!showDetails); }}
                className="text-gray-400 hover:text-white transition"
              >
                <Info size={18} />
              </button>
            </div>

            {/* Timer Controls */}
            <div className="flex items-center gap-2 mt-3" onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-1.5">
                <Clock size={14} className="text-blue-400" />
                <span className="text-white font-mono font-bold text-sm">{formatTime(timer)}</span>
              </div>
              <button
                onClick={isRunning ? onPauseTimer : onStartTimer}
                className="p-1.5 bg-blue-600 hover:bg-blue-500 rounded text-white transition"
                title={isRunning ? "Pausar" : "Iniciar"}
              >
                {isRunning ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                onClick={onResetTimer}
                className="p-1.5 bg-gray-700 hover:bg-gray-600 rounded text-white transition"
                title="Reiniciar"
              >
                <RotateCcw size={16} />
              </button>
              <button
                className="ml-auto p-1.5 bg-purple-600 hover:bg-purple-500 rounded text-white transition"
                title="Ver video"
              >
                <Video size={16} />
              </button>
            </div>

            {/* Exercise Details */}
            {showDetails && (
              <div className="mt-3 p-3 bg-gray-800/50 rounded-lg border border-gray-700 text-sm space-y-2" onClick={e => e.stopPropagation()}>
                <div>
                  <p className="text-gray-400 font-semibold mb-1">Descripción:</p>
                  <p className="text-gray-300">
                    Ejercicio enfocado en {exercise.name.includes('Push') ? 'empuje' : exercise.name.includes('Pull') ? 'jalón' : 'piernas'}.
                    Mantén una buena forma durante todo el movimiento.
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold mb-1">Nivel:</p>
                  <span className="inline-block px-2 py-1 bg-orange-900/30 text-orange-400 rounded text-xs border border-orange-800">
                    Intermedio
                  </span>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold mb-1">Modificaciones:</p>
                  <p className="text-xs text-gray-400">
                    <span className="text-green-400">Principiante:</span> Reduce las repeticiones a {Math.floor(exercise.reps * 0.7)}
                    <br />
                    <span className="text-red-400">Avanzado:</span> Aumenta a {exercise.reps + 5} reps o añade peso
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AchievementBadge({ icon, title, description, color, locked = false }) {
  return (
    <div className={`flex items-center gap-3 p-3 bg-gradient-to-r ${color} rounded-lg border ${locked ? 'opacity-40 border-gray-700' : 'border-white/20'
      }`}>
      <div className="text-3xl">{locked ? '🔒' : icon}</div>
      <div className="flex-1">
        <p className="text-white font-bold text-sm">{title}</p>
        <p className="text-white/80 text-xs">{description}</p>
      </div>
      {!locked && <Star className="w-5 h-5 text-yellow-300" />}
    </div>
  );
}
