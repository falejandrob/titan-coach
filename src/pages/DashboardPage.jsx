/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useUserProfile, useUpdateUser } from '../store/queries/userQueries';
import { BentoCard } from '../components/ui/BentoCard';
import { Button } from '../components/ui/Button';
import { RestTimer } from '../components/ui/RestTimer';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, Flame, Utensils, Calendar, 
  ChevronLeft, ChevronRight, Dumbbell, CheckCircle, Circle, History, Plus
} from 'lucide-react';

export default function DashboardPage() {
  const { data: userData, isLoading, isError } = useUserProfile();
  const updateUser = useUpdateUser();
  
  const [currentWeekView, setCurrentWeekView] = useState(1);
  const [expandedDay, setExpandedDay] = useState(null);
  const [expandedExercise, setExpandedExercise] = useState(null);
  
  // Local plan state to prevent refetch overlap, latency, and cursor resets
  const [localPlan, setLocalPlan] = useState(null);

  // Timer state
  const [showTimer, setShowTimer] = useState(false);
  const [timerKey, setTimerKey] = useState(0); // Used to force reset the timer

  // Sync with TanStack Query data once loaded
  useEffect(() => {
    if (userData?.plan) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalPlan(userData.plan);
    }
  }, [userData?.plan]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (isError || !userData) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] text-red-400">
        Error al cargar los datos del usuario.
      </div>
    );
  }

  const { profile, plan } = userData;
  const planToUse = localPlan || plan;
  const currentWeekData = planToUse?.[currentWeekView - 1];
  const firstName = profile?.name?.split(' ')[0] || 'Titán';

  // Helper to ensure modern structure (for legacy plans)
  const ensureModernStructure = (exercise) => {
    if (typeof exercise.sets === 'number' || !Array.isArray(exercise.sets)) {
      exercise.targetSets = exercise.sets || 3;
      exercise.targetReps = exercise.reps || '8-12';
      exercise.sets = Array.from({ length: exercise.targetSets }, () => ({
        weight: '',
        reps: '',
        completed: false
      }));
    }
    return exercise;
  };

  // Helper to get previous week performance
  const getPreviousPerformance = (exerciseName) => {
    if (!planToUse || currentWeekView <= 1) return null;
    
    for (let w = currentWeekView - 2; w >= 0; w--) {
      const week = planToUse[w];
      for (const day of week.days) {
        if (day.isRest || !day.exercises) continue;
        const ex = day.exercises.find(e => e.name === exerciseName);
        if (ex && Array.isArray(ex.sets)) {
          const completedSets = ex.sets.filter(s => s.completed && s.weight && s.reps);
          if (completedSets.length > 0) {
            // Get the heaviest set
            const bestSet = [...completedSets].sort((a, b) => Number(b.weight) - Number(a.weight))[0];
            return { week: w + 1, weight: bestSet.weight, reps: bestSet.reps };
          }
        }
      }
    }
    return null;
  };

  const handleSetChange = (dayIndex, exerciseIndex, setIndex, field, value) => {
    if (!currentWeekData) return;
    const newPlan = JSON.parse(JSON.stringify(planToUse));
    const exercise = ensureModernStructure(newPlan[currentWeekView - 1].days[dayIndex].exercises[exerciseIndex]);
    
    exercise.sets[setIndex][field] = value;
    
    // Update local state instantly for a smooth typing experience
    setLocalPlan(newPlan);
  };

  const handleSetBlur = () => {
    if (localPlan) {
      updateUser.mutate({ plan: localPlan });
    }
  };

  const handleAddSet = (dayIndex, exerciseIndex) => {
    if (!currentWeekData) return;
    const newPlan = JSON.parse(JSON.stringify(planToUse));
    const exercise = ensureModernStructure(newPlan[currentWeekView - 1].days[dayIndex].exercises[exerciseIndex]);
    
    exercise.sets.push({
      weight: '',
      reps: '',
      completed: false
    });
    
    exercise.targetSets = exercise.sets.length;
    exercise.completed = exercise.sets.every(s => s.completed);

    setLocalPlan(newPlan);
    updateUser.mutate({ plan: newPlan });
  };

  const handleToggleSet = (dayIndex, exerciseIndex, setIndex) => {
    if (!currentWeekData) return;
    const newPlan = JSON.parse(JSON.stringify(planToUse));
    const exercise = ensureModernStructure(newPlan[currentWeekView - 1].days[dayIndex].exercises[exerciseIndex]);
    
    const currentSet = exercise.sets[setIndex];
    
    // Validate weight and reps before marking a set as completed
    if (!currentSet.completed) {
      const weightVal = Number(currentSet.weight);
      const repsVal = Number(currentSet.reps);
      if (!currentSet.weight || isNaN(weightVal) || weightVal <= 0 || !currentSet.reps || isNaN(repsVal) || repsVal <= 0) {
        alert('Por favor, ingresa valores numéricos de Peso y Repeticiones mayores a 0 antes de marcar la serie como completada.');
        return;
      }
    }

    currentSet.completed = !currentSet.completed;

    // Check if exercise is fully completed now
    exercise.completed = exercise.sets.every(s => s.completed);

    setLocalPlan(newPlan);
    updateUser.mutate({ plan: newPlan });

    // Trigger Rest Timer if the set was just marked as completed (and not un-marked)
    if (currentSet.completed && !exercise.completed) {
      setShowTimer(true);
      setTimerKey(prev => prev + 1); // Force reset timer component
    }
  };

  const calculateCompletion = () => {
    if (!currentWeekData) return 0;
    const total = currentWeekData.days.reduce((acc, day) => acc + (day.isRest ? 0 : day.exercises.length), 0);
    const completed = currentWeekData.days.reduce((acc, day) => {
      if (day.isRest) return acc;
      return acc + day.exercises.filter(ex => ensureModernStructure(ex).completed).length;
    }, 0);
    return total === 0 ? 0 : Math.round((completed / total) * 100);
  };

  const progressPct = calculateCompletion();

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header Bento */}
      <BentoCard className="bg-gradient-to-br from-blue-900/40 to-black border-blue-500/30">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 flex items-center gap-3">
              <Zap className="text-yellow-400 w-8 h-8" />
              Gym Tracker
            </h1>
            <div className="flex gap-3 mt-2">
              <span className="px-3 py-1 bg-white/10 rounded-full text-sm font-bold border border-white/10 text-gray-300">
                {firstName}
              </span>
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm font-bold border border-blue-500/30">
                Semana {currentWeekView} de {plan?.length || 10}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-gray-400 font-medium">Progreso Semanal</p>
              <p className="text-4xl font-black text-white">{progressPct}%</p>
            </div>
            <div className="w-16 h-16 rounded-full border-4 border-white/10 flex items-center justify-center relative overflow-hidden">
              <motion.div 
                initial={{ height: 0 }}
                animate={{ height: `${progressPct}%` }}
                className="absolute bottom-0 w-full bg-blue-500"
              />
            </div>
          </div>
        </div>
      </BentoCard>

      {/* Routine Planner */}
      <BentoCard delay={0.2} className="p-0 overflow-hidden">
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Dumbbell className="text-blue-500" />
            Entrenamiento
          </h2>
          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              size="icon" 
              onClick={() => {
                setCurrentWeekView(Math.max(1, currentWeekView - 1));
                setExpandedDay(null);
                setExpandedExercise(null);
              }}
              disabled={currentWeekView === 1}
            >
              <ChevronLeft size={20} />
            </Button>
            <Button 
              variant="secondary" 
              size="icon" 
              onClick={() => {
                setCurrentWeekView(Math.min(plan?.length || 10, currentWeekView + 1));
                setExpandedDay(null);
                setExpandedExercise(null);
              }}
              disabled={currentWeekView === (plan?.length || 10)}
            >
              <ChevronRight size={20} />
            </Button>
          </div>
        </div>

        <div className="divide-y divide-white/5">
          {currentWeekData?.days.map((day, dayIndex) => (
            <div key={dayIndex} className="bg-black/20">
              <div 
                onClick={() => setExpandedDay(expandedDay === dayIndex ? null : dayIndex)}
                className="p-4 md:p-6 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg ${day.isRest ? 'bg-white/5 text-gray-500' : 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'}`}>
                    {dayIndex + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-white flex items-center gap-2">
                      {day.dayName}
                      {!day.isRest && day.exercises?.every(ex => ensureModernStructure(ex).completed) && <CheckCircle className="w-5 h-5 text-emerald-400" />}
                    </h3>
                    <p className="text-sm text-gray-500 font-medium">
                      {day.isRest ? 'Descanso' : `${day.exercises?.length || 0} ejercicios programados`}
                    </p>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {expandedDay === dayIndex && !day.isRest && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 md:p-6 bg-white/[0.01] space-y-4">
                      {day.exercises?.map((rawEx, exIndex) => {
                        const ex = ensureModernStructure(rawEx);
                        const isExExpanded = expandedExercise === `${dayIndex}-${exIndex}`;
                        const prevPerf = getPreviousPerformance(ex.name);
                        
                        return (
                          <div key={exIndex} className="bg-black/40 border border-white/10 rounded-2xl overflow-hidden">
                            {/* Exercise Header */}
                            <div 
                              onClick={() => setExpandedExercise(isExExpanded ? null : `${dayIndex}-${exIndex}`)}
                              className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition-colors ${
                                ex.completed ? 'bg-emerald-900/10' : 'hover:bg-white/5'
                              }`}
                            >
                              <div>
                                <p className={`font-bold text-lg ${ex.completed ? 'text-emerald-400' : 'text-white'}`}>
                                  {ex.name}
                                </p>
                                <div className="flex flex-wrap items-center gap-3 mt-1">
                                  <p className="text-sm text-blue-400 font-mono font-medium">
                                    Meta: {ex.targetSets} × {ex.targetReps}
                                  </p>
                                  {prevPerf && (
                                    <span className="text-xs bg-yellow-500/10 text-yellow-500 px-2 py-0.5 rounded flex items-center gap-1 font-mono font-bold">
                                      <History size={12} />
                                      {prevPerf.weight}kg × {prevPerf.reps} (Sem {prevPerf.week})
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 self-end md:self-center">
                                <span className="text-xs font-bold text-gray-500 uppercase">
                                  {ex.sets.filter(s => s.completed).length}/{ex.targetSets}
                                </span>
                                {ex.completed ? (
                                  <CheckCircle className="w-6 h-6 text-emerald-500" />
                                ) : (
                                  <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isExExpanded ? 'rotate-90' : ''}`} />
                                )}
                              </div>
                            </div>

                            {/* Sets Logger */}
                            <AnimatePresence>
                              {isExExpanded && (
                                <motion.div
                                  initial={{ height: 0 }}
                                  animate={{ height: 'auto' }}
                                  exit={{ height: 0 }}
                                  className="overflow-hidden border-t border-white/5"
                                >
                                  <div className="p-4 space-y-3 bg-white/[0.02]">
                                    {/* Header Row */}
                                    <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-4 px-2 text-xs font-bold text-gray-500 uppercase">
                                      <span className="w-6 text-center">Set</span>
                                      <span>Peso (kg)</span>
                                      <span>Reps</span>
                                      <span className="w-10 text-center">✓</span>
                                    </div>

                                    {/* Sets Rows */}
                                    {ex.sets.map((set, setIndex) => (
                                      <div 
                                        key={setIndex} 
                                        className={`grid grid-cols-[auto_1fr_1fr_auto] gap-4 items-center p-2 rounded-xl transition-colors ${
                                          set.completed ? 'bg-emerald-900/20 border border-emerald-500/20' : 'bg-black/50 border border-white/5'
                                        }`}
                                      >
                                        <span className={`w-6 text-center font-bold ${set.completed ? 'text-emerald-500' : 'text-gray-400'}`}>
                                          {setIndex + 1}
                                        </span>
                                        
                                        <input 
                                          type="number"
                                          placeholder={prevPerf ? prevPerf.weight : '0.0'}
                                          value={set.weight}
                                          onChange={(e) => handleSetChange(dayIndex, exIndex, setIndex, 'weight', e.target.value)}
                                          onBlur={handleSetBlur}
                                          disabled={set.completed}
                                          className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 outline-none text-white font-mono text-center pb-1 disabled:opacity-50"
                                        />
                                        
                                        <input 
                                          type="number"
                                          placeholder={prevPerf ? prevPerf.reps : '0'}
                                          value={set.reps}
                                          onChange={(e) => handleSetChange(dayIndex, exIndex, setIndex, 'reps', e.target.value)}
                                          onBlur={handleSetBlur}
                                          disabled={set.completed}
                                          className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 outline-none text-white font-mono text-center pb-1 disabled:opacity-50"
                                        />

                                        <button
                                          onClick={() => handleToggleSet(dayIndex, exIndex, setIndex)}
                                          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${
                                            set.completed 
                                              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                                              : 'bg-white/10 text-gray-400 hover:bg-white/20 hover:text-white'
                                          }`}
                                        >
                                          <CheckCircle size={20} />
                                        </button>
                                      </div>
                                    ))}
                                    
                                    <button 
                                      onClick={() => handleAddSet(dayIndex, exIndex)}
                                      className="w-full mt-2 py-2 flex items-center justify-center gap-2 text-sm font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-dashed border-white/20"
                                    >
                                      <Plus size={16} /> Añadir Serie Adicional
                                    </button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </BentoCard>

      {/* Floating Rest Timer */}
      <RestTimer 
        key={timerKey}
        isActive={showTimer} 
        initialSeconds={90} 
        onClose={() => setShowTimer(false)} 
      />

    </div>
  );
}
