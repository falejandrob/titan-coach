import React, { useState } from 'react';
import { useUserProfile, useUpdateUser } from '../store/queries/userQueries';
import { BentoCard } from '../components/ui/BentoCard';
import { Button } from '../components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, Flame, Utensils, Calendar, Trophy, 
  ChevronLeft, ChevronRight, Activity, Dumbbell, CheckCircle, Circle
} from 'lucide-react';
import { writeWorkoutToGoogleFit } from '../services/googleFitService';

export default function DashboardPage() {
  const { data: userData, isLoading, isError } = useUserProfile();
  const updateUser = useUpdateUser();
  
  const [currentWeekView, setCurrentWeekView] = useState(1);
  const [expandedDay, setExpandedDay] = useState(null);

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

  const { profile, macros, plan } = userData;
  const currentWeekData = plan?.[currentWeekView - 1];
  const firstName = profile?.name?.split(' ')[0] || 'Titán';

  // Strict check function
  const handleToggleExercise = async (dayIndex, exerciseIndex) => {
    if (!currentWeekData) return;
    
    // Create deep copy
    const newPlan = JSON.parse(JSON.stringify(plan));
    const exercise = newPlan[currentWeekView - 1].days[dayIndex].exercises[exerciseIndex];
    
    exercise.completed = !exercise.completed;

    if (exercise.completed) {
      await writeWorkoutToGoogleFit(exercise.name, 300); // Default 5 mins
    }

    updateUser.mutate({ plan: newPlan });
  };

  const calculateCompletion = () => {
    if (!currentWeekData) return 0;
    const total = currentWeekData.days.reduce((acc, day) => acc + (day.isRest ? 0 : day.exercises.length), 0);
    const completed = currentWeekData.days.reduce((acc, day) => acc + (day.isRest ? 0 : day.exercises.filter(ex => ex.completed).length), 0);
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
              Hola, {firstName}
            </h1>
            <div className="flex gap-3">
              <span className="px-3 py-1 bg-white/10 rounded-full text-sm font-bold border border-white/10">
                Semana {currentWeekView} de {plan?.length || 10}
              </span>
              <span className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm font-bold border border-blue-500/30">
                {profile?.goal === 'lose_fat' ? 'Perder Grasa' : 'Ganar Músculo'}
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

      {/* Macros Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <BentoCard delay={0.1} className="flex flex-col justify-center items-center text-center">
          <Flame className="w-8 h-8 text-orange-500 mb-2" />
          <p className="text-sm text-gray-400 font-bold uppercase tracking-wider">Calorías</p>
          <p className="text-3xl font-black text-white">{macros?.calories || 0}</p>
        </BentoCard>
        
        <BentoCard delay={0.2} className="flex flex-col justify-center items-center text-center bg-blue-900/10 border-blue-500/20">
          <Dumbbell className="w-8 h-8 text-blue-400 mb-2" />
          <p className="text-sm text-blue-400/80 font-bold uppercase tracking-wider">Proteína</p>
          <p className="text-3xl font-black text-blue-400">{macros?.protein || 0}g</p>
        </BentoCard>

        <BentoCard delay={0.3} className="flex flex-col justify-center items-center text-center bg-yellow-900/10 border-yellow-500/20">
          <Utensils className="w-8 h-8 text-yellow-400 mb-2" />
          <p className="text-sm text-yellow-400/80 font-bold uppercase tracking-wider">Carbos</p>
          <p className="text-3xl font-black text-yellow-400">{macros?.carbs || 0}g</p>
        </BentoCard>

        <BentoCard delay={0.4} className="flex flex-col justify-center items-center text-center bg-red-900/10 border-red-500/20">
          <Activity className="w-8 h-8 text-red-400 mb-2" />
          <p className="text-sm text-red-400/80 font-bold uppercase tracking-wider">Grasas</p>
          <p className="text-3xl font-black text-red-400">{macros?.fat || 0}g</p>
        </BentoCard>
      </div>

      {/* Routine Planner */}
      <BentoCard delay={0.5} className="p-0 overflow-hidden">
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Calendar className="text-blue-500" />
            Plan de Entrenamiento
          </h2>
          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              size="icon" 
              onClick={() => setCurrentWeekView(Math.max(1, currentWeekView - 1))}
              disabled={currentWeekView === 1}
            >
              <ChevronLeft size={20} />
            </Button>
            <Button 
              variant="secondary" 
              size="icon" 
              onClick={() => setCurrentWeekView(Math.min(plan?.length || 10, currentWeekView + 1))}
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
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg ${day.isRest ? 'bg-white/5 text-gray-500' : 'bg-blue-600 text-white'}`}>
                    {dayIndex + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-white flex items-center gap-2">
                      {day.dayName}
                      {!day.isRest && day.exercises?.every(ex => ex.completed) && <CheckCircle className="w-5 h-5 text-emerald-400" />}
                    </h3>
                    <p className="text-sm text-gray-500 font-medium">
                      {day.isRest ? 'Día de Recuperación' : `${day.exercises?.length || 0} ejercicios programados`}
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
                    <div className="p-4 md:p-6 bg-white/[0.01] space-y-3">
                      {day.exercises?.map((ex, exIndex) => (
                        <div 
                          key={exIndex}
                          onClick={() => handleToggleExercise(dayIndex, exIndex)}
                          className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                            ex.completed 
                              ? 'bg-emerald-900/10 border-emerald-500/30' 
                              : 'bg-white/5 border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div>
                            <p className={`font-bold ${ex.completed ? 'text-gray-500 line-through' : 'text-white'}`}>
                              {ex.name}
                            </p>
                            <p className="text-sm text-blue-400 mt-1 font-mono">
                              {ex.sets} series × {ex.reps} reps
                            </p>
                          </div>
                          {ex.completed ? (
                            <CheckCircle className="w-8 h-8 text-emerald-500" />
                          ) : (
                            <Circle className="w-8 h-8 text-white/20" />
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </BentoCard>

    </div>
  );
}
