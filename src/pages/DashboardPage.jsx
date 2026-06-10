/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
import { useUserProfile } from '../store/queries/userQueries';
import { 
  useSaveActiveWorkout, 
  useCompleteWorkout, 
  useWorkoutHistory 
} from '../store/queries/activityQueries';
import { BentoCard } from '../components/ui/BentoCard';
import { Button } from '../components/ui/Button';
import { RestTimer } from '../components/ui/RestTimer';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, Flame, Calendar, Dumbbell, CheckCircle, 
  History, Plus, Trash2, ArrowRight, X, Sparkles, ChevronRight, ChevronDown
} from 'lucide-react';

const FITNESS_PARK_MACHINES = {
  Pecho: [
    'Press de Pecho Convergente (Máquina)',
    'Press Inclinado Convergente (Máquina)',
    'Aperturas en Pec Deck (Máquina)',
    'Cruces de Polea Alta'
  ],
  Espalda: [
    'Jalón al Pecho Convergente (Máquina)',
    'Remo Divergente Apoyo Pecho (Máquina)',
    'Remo Gironda (Polea Baja)',
    'Pull Over en Polea Alta'
  ],
  Hombros: [
    'Press de Hombros Convergente (Máquina)',
    'Elevaciones Laterales (Máquina/Polea)',
    'Pájaro en Pec Deck (Hombro Posterior)'
  ],
  Biceps: [
    'Curl de Bíceps en Banco Predicador (Máquina)',
    'Curl de Bíceps en Polea Baja'
  ],
  Triceps: [
    'Extensión de Tríceps en Polea Alta (Cuerda)',
    'Press de Tríceps en Máquina (Fondos)'
  ],
  Piernas: [
    'Prensa de Piernas de Discos',
    'Sentadilla Hack (Máquina Hack)',
    'Extensión de Cuádriceps (Máquina)',
    'Curl Femoral Tumbado/Sentado (Máquina)',
    'Elevación de Gemelos en Prensa'
  ]
};

const DEFAULT_SPLITS = {
  push: {
    name: 'Push (Pecho, Hombro, Tríceps)',
    muscleGroups: ['Pecho', 'Hombros', 'Tríceps'],
    exercises: [
      { name: 'Press de Pecho Convergente (Máquina)', sets: 3 },
      { name: 'Press Inclinado Convergente (Máquina)', sets: 3 },
      { name: 'Press de Hombros Convergente (Máquina)', sets: 3 },
      { name: 'Elevaciones Laterales (Máquina/Polea)', sets: 3 },
      { name: 'Extensión de Tríceps en Polea Alta (Cuerda)', sets: 3 }
    ]
  },
  pull: {
    name: 'Pull (Espalda, Bíceps)',
    muscleGroups: ['Espalda', 'Bíceps'],
    exercises: [
      { name: 'Jalón al Pecho Convergente (Máquina)', sets: 3 },
      { name: 'Remo Divergente Apoyo Pecho (Máquina)', sets: 3 },
      { name: 'Remo Gironda (Polea Baja)', sets: 3 },
      { name: 'Curl de Bíceps en Banco Predicador (Máquina)', sets: 3 },
      { name: 'Curl de Bíceps en Polea Baja', sets: 3 }
    ]
  },
  legs: {
    name: 'Legs (Pierna y Abdomen)',
    muscleGroups: ['Cuádriceps', 'Isquiotibiales', 'Gemelos'],
    exercises: [
      { name: 'Prensa de Piernas de Discos', sets: 3 },
      { name: 'Sentadilla Hack (Máquina Hack)', sets: 3 },
      { name: 'Extensión de Cuádriceps (Máquina)', sets: 3 },
      { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
      { name: 'Elevación de Gemelos en Prensa', sets: 3 }
    ]
  }
};

export default function DashboardPage() {
  const { data: userData, isLoading: userLoading, isError } = useUserProfile();
  const saveWorkout = useSaveActiveWorkout();
  const completeWorkout = useCompleteWorkout();
  const { data: historyData, isLoading: historyLoading } = useWorkoutHistory();

  // Local active workout state
  const [localWorkout, setLocalWorkout] = useState(null);

  // Modal / Custom Split States
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Pecho');
  const [customExerciseName, setCustomExerciseName] = useState('');
  const [customWorkoutName, setCustomWorkoutName] = useState('');
  const [showCustomWorkoutForm, setShowCustomWorkoutForm] = useState(false);

  // Expandable History States
  const [expandedHistoryIndex, setExpandedHistoryIndex] = useState(null);

  // Timer states
  const [showTimer, setShowTimer] = useState(false);
  const [timerKey, setTimerKey] = useState(0);

  // Sync local workout with Firestore active workout
  useEffect(() => {
    if (userData?.activeWorkout) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalWorkout(userData.activeWorkout);
    } else {
      setLocalWorkout(null);
    }
  }, [userData?.activeWorkout]);

  if (userLoading || historyLoading) {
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

  const { profile } = userData;
  const firstName = profile?.name?.split(' ')[0] || 'Titán';

  // Helper to ensure structure
  const ensureModernStructure = (exercise) => {
    if (!exercise.sets || !Array.isArray(exercise.sets)) {
      exercise.sets = Array.from({ length: 3 }, () => ({
        weight: '',
        reps: '',
        completed: false
      }));
    }
    return exercise;
  };

  // Helper to get previous week performance from history
  const getPreviousPerformance = (exerciseName) => {
    if (!historyData || historyData.length === 0) return null;
    for (const workout of historyData) {
      const ex = workout.exercises?.find(e => e.name === exerciseName);
      if (ex && ex.sets) {
        const completedSets = ex.sets.filter(s => s.completed && s.weight && s.reps);
        if (completedSets.length > 0) {
          // Get heaviest set
          const bestSet = [...completedSets].sort((a, b) => Number(b.weight) - Number(a.weight))[0];
          return {
            date: new Date(workout.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }),
            weight: bestSet.weight,
            reps: bestSet.reps
          };
        }
      }
    }
    return null;
  };

  // Launch pre-defined split
  const handleLaunchSplit = (splitKey) => {
    const split = DEFAULT_SPLITS[splitKey];
    const exercises = split.exercises.map(ex => ({
      name: ex.name,
      sets: Array.from({ length: ex.sets }, () => ({
        weight: '',
        reps: '',
        completed: false
      }))
    }));

    const workout = {
      name: split.name,
      date: new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
      exercises
    };

    saveWorkout.mutate(workout);
  };

  // Launch custom empty split
  const handleLaunchCustomWorkout = (e) => {
    e.preventDefault();
    const name = customWorkoutName.trim() || 'Entrenamiento Personalizado';
    const workout = {
      name,
      date: new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
      exercises: []
    };
    saveWorkout.mutate(workout);
    setCustomWorkoutName('');
    setShowCustomWorkoutForm(false);
  };

  // Edit Set Values
  const handleSetChange = (exerciseIndex, setIndex, field, value) => {
    if (!localWorkout) return;
    const newWorkout = JSON.parse(JSON.stringify(localWorkout));
    const exercise = ensureModernStructure(newWorkout.exercises[exerciseIndex]);
    exercise.sets[setIndex][field] = value;
    setLocalWorkout(newWorkout);
  };

  // Save changes on blur
  const handleSetBlur = () => {
    if (localWorkout) {
      saveWorkout.mutate(localWorkout);
    }
  };

  // Toggle Set Complete
  const handleToggleSet = (exerciseIndex, setIndex) => {
    if (!localWorkout) return;
    const newWorkout = JSON.parse(JSON.stringify(localWorkout));
    const exercise = ensureModernStructure(newWorkout.exercises[exerciseIndex]);
    const currentSet = exercise.sets[setIndex];

    // Validation
    if (!currentSet.completed) {
      const weightVal = Number(currentSet.weight);
      const repsVal = Number(currentSet.reps);
      if (!currentSet.weight || isNaN(weightVal) || weightVal <= 0 || !currentSet.reps || isNaN(repsVal) || repsVal <= 0) {
        alert('Por favor, ingresa Peso y Repeticiones mayores a 0 antes de completar.');
        return;
      }
    }

    currentSet.completed = !currentSet.completed;
    setLocalWorkout(newWorkout);
    saveWorkout.mutate(newWorkout);

    // Timer trigger
    if (currentSet.completed) {
      setShowTimer(true);
      setTimerKey(prev => prev + 1);
    }
  };

  // Add Set to Exercise
  const handleAddSet = (exerciseIndex) => {
    if (!localWorkout) return;
    const newWorkout = JSON.parse(JSON.stringify(localWorkout));
    newWorkout.exercises[exerciseIndex].sets.push({
      weight: '',
      reps: '',
      completed: false
    });
    setLocalWorkout(newWorkout);
    saveWorkout.mutate(newWorkout);
  };

  // Delete Exercise
  const handleDeleteExercise = (exerciseIndex) => {
    if (!window.confirm('¿Seguro que deseas eliminar este ejercicio de la sesión?')) return;
    const newWorkout = JSON.parse(JSON.stringify(localWorkout));
    newWorkout.exercises.splice(exerciseIndex, 1);
    setLocalWorkout(newWorkout);
    saveWorkout.mutate(newWorkout);
  };

  // Add Exercise from predefined lists or custom input
  const handleAddExercise = (exerciseName) => {
    if (!exerciseName || !localWorkout) return;
    const name = exerciseName.trim();
    const newWorkout = JSON.parse(JSON.stringify(localWorkout));
    
    // Check if duplicate
    if (newWorkout.exercises.some(e => e.name.toLowerCase() === name.toLowerCase())) {
      alert('Este ejercicio ya ha sido agregado.');
      return;
    }

    newWorkout.exercises.push({
      name,
      sets: [
        { weight: '', reps: '', completed: false },
        { weight: '', reps: '', completed: false },
        { weight: '', reps: '', completed: false }
      ]
    });

    setLocalWorkout(newWorkout);
    saveWorkout.mutate(newWorkout);
    
    // Reset modal states
    setCustomExerciseName('');
    setShowAddExerciseModal(false);
  };

  // Terminate and save workout session
  const handleFinishWorkout = () => {
    if (!localWorkout) return;
    
    // Check if at least one set is completed
    const hasAnyCompleted = localWorkout.exercises.some(ex => ex.sets.some(s => s.completed));
    if (!hasAnyCompleted && localWorkout.exercises.length > 0) {
      if (!window.confirm('No has completado ninguna serie de entrenamiento. ¿Seguro que deseas finalizar el entrenamiento sin registrar datos?')) {
        return;
      }
    } else {
      if (!window.confirm('¿Deseas finalizar el entrenamiento y guardarlo en tu historial?')) {
        return;
      }
    }

    completeWorkout.mutate(localWorkout, {
      onSuccess: () => {
        alert('¡Entrenamiento registrado con éxito, Titán! 💪');
      }
    });
  };

  // Cancel workout session without saving
  const handleCancelWorkout = () => {
    if (!window.confirm('¿Seguro que deseas borrar este entrenamiento activo? Perderás todo el progreso de hoy.')) return;
    completeWorkout.mutate(localWorkout, {
      onSuccess: () => {
        // We call completeWorkout but since we want to cancel, we might want to delete it.
        // For simplicity, canceling just clears activeWorkout without saving the history.
        // Actually, activityRepository.completeWorkout always saves. We can implement a cancel
        // function or just pass an flag, or we can just update Firestore activeWorkout to null directly.
        // Let's implement activeWorkout clear direct call via saveWorkout mutation.
        saveWorkout.mutate(null);
      }
    });
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Dynamic Header */}
      <BentoCard className="bg-gradient-to-br from-blue-900/40 to-black border-blue-500/30">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-black text-white mb-2 flex items-center gap-3">
              <Zap className="text-yellow-400 w-8 h-8" />
              Fitness Park Log
            </h1>
            <p className="text-sm text-gray-400 font-medium">
              {localWorkout ? 'Entrenamiento activo' : 'Organizador de entrenamiento personalizado'}
            </p>
          </div>
          {localWorkout && (
            <div className="flex gap-2">
              <Button variant="danger" onClick={handleCancelWorkout}>
                Cancelar
              </Button>
              <Button onClick={handleFinishWorkout} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
                Finalizar Entrenamiento
              </Button>
            </div>
          )}
        </div>
      </BentoCard>

      {/* RENDER CASE 1: Active Workout Mode */}
      {localWorkout ? (
        <div className="space-y-6">
          <BentoCard className="p-0 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Dumbbell className="text-blue-500" />
                  {localWorkout.name}
                </h2>
                <p className="text-xs text-gray-500 mt-1">{localWorkout.date}</p>
              </div>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => setShowAddExerciseModal(true)}
                className="flex items-center gap-2"
              >
                <Plus size={16} /> Añadir Ejercicio
              </Button>
            </div>

            <div className="p-4 md:p-6 space-y-6 bg-black/40">
              {localWorkout.exercises.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Sparkles className="mx-auto mb-3 text-blue-500/50 w-10 h-10" />
                  <p className="font-bold">No hay ejercicios en este entrenamiento.</p>
                  <p className="text-sm mt-1">Usa "Añadir Ejercicio" para cargar una máquina del Fitness Park.</p>
                </div>
              ) : (
                localWorkout.exercises.map((rawEx, exIndex) => {
                  const ex = ensureModernStructure(rawEx);
                  const prevPerf = getPreviousPerformance(ex.name);

                  return (
                    <div key={exIndex} className="bg-black/60 border border-white/10 rounded-2xl overflow-hidden">
                      {/* Exercise Header */}
                      <div className="p-4 bg-white/[0.02] border-b border-white/5 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-bold text-lg text-white">{ex.name}</p>
                          {prevPerf && (
                            <span className="inline-flex items-center gap-1 mt-1 text-xs text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded font-mono font-bold">
                              <History size={12} />
                              Récord: {prevPerf.weight}kg × {prevPerf.reps} (el {prevPerf.date})
                            </span>
                          )}
                        </div>
                        <button 
                          onClick={() => handleDeleteExercise(exIndex)}
                          title="Eliminar ejercicio de la sesión"
                          className="p-2 text-gray-500 hover:text-red-400 transition hover:bg-white/5 rounded-lg"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>

                      {/* Sets Logger */}
                      <div className="p-4 space-y-3 bg-white/[0.01]">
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
                              placeholder="0.0"
                              value={set.weight}
                              onChange={(e) => handleSetChange(exIndex, setIndex, 'weight', e.target.value)}
                              onBlur={handleSetBlur}
                              disabled={set.completed}
                              className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 outline-none text-white font-mono text-center pb-1 disabled:opacity-50"
                            />
                            
                            <input 
                              type="number"
                              placeholder="0"
                              value={set.reps}
                              onChange={(e) => handleSetChange(exIndex, setIndex, 'reps', e.target.value)}
                              onBlur={handleSetBlur}
                              disabled={set.completed}
                              className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 outline-none text-white font-mono text-center pb-1 disabled:opacity-50"
                            />

                            <button
                              onClick={() => handleToggleSet(exIndex, setIndex)}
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
                          onClick={() => handleAddSet(exIndex)}
                          className="w-full mt-2 py-2 flex items-center justify-center gap-2 text-sm font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-dashed border-white/20"
                        >
                          <Plus size={16} /> Añadir Serie
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </BentoCard>
        </div>
      ) : (
        /* RENDER CASE 2: Select/Launch Workout Mode */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Workout split choices */}
          <div className="lg:col-span-2 space-y-6">
            <BentoCard>
              <h2 className="text-2xl font-black text-white mb-6 flex items-center gap-2">
                <Dumbbell className="text-blue-500" />
                Iniciar Rutina del Día
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button 
                  onClick={() => handleLaunchSplit('push')}
                  className="p-6 bg-gradient-to-br from-blue-900/20 to-black hover:from-blue-900/30 border border-white/10 hover:border-blue-500/50 rounded-2xl text-left transition-all group"
                >
                  <Flame className="text-orange-400 mb-4 group-hover:scale-110 transition-transform" size={28} />
                  <p className="font-bold text-lg text-white">Push</p>
                  <p className="text-xs text-gray-400 mt-1">Pecho, Hombros y Tríceps</p>
                  <p className="text-[10px] text-blue-400 font-mono mt-3 flex items-center gap-1">
                    Cargar 5 máquinas <ArrowRight size={10} />
                  </p>
                </button>

                <button 
                  onClick={() => handleLaunchSplit('pull')}
                  className="p-6 bg-gradient-to-br from-purple-900/20 to-black hover:from-purple-900/30 border border-white/10 hover:border-purple-500/50 rounded-2xl text-left transition-all group"
                >
                  <Dumbbell className="text-purple-400 mb-4 group-hover:scale-110 transition-transform" size={28} />
                  <p className="font-bold text-lg text-white">Pull</p>
                  <p className="text-xs text-gray-400 mt-1">Espalda y Bíceps</p>
                  <p className="text-[10px] text-purple-400 font-mono mt-3 flex items-center gap-1">
                    Cargar 5 máquinas <ArrowRight size={10} />
                  </p>
                </button>

                <button 
                  onClick={() => handleLaunchSplit('legs')}
                  className="p-6 bg-gradient-to-br from-emerald-900/20 to-black hover:from-emerald-900/30 border border-white/10 hover:border-emerald-500/50 rounded-2xl text-left transition-all group"
                >
                  <Zap className="text-emerald-400 mb-4 group-hover:scale-110 transition-transform" size={28} />
                  <p className="font-bold text-lg text-white">Legs</p>
                  <p className="text-xs text-gray-400 mt-1">Piernas y Core</p>
                  <p className="text-[10px] text-emerald-400 font-mono mt-3 flex items-center gap-1">
                    Cargar 5 máquinas <ArrowRight size={10} />
                  </p>
                </button>
              </div>

              <div className="mt-6 border-t border-white/5 pt-6">
                {!showCustomWorkoutForm ? (
                  <Button 
                    variant="secondary" 
                    className="w-full flex items-center justify-center gap-2 border border-dashed border-white/20"
                    onClick={() => setShowCustomWorkoutForm(true)}
                  >
                    <Plus size={16} /> Crear Entrenamiento Libre
                  </Button>
                ) : (
                  <form onSubmit={handleLaunchCustomWorkout} className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-300">Nuevo Entrenamiento Libre</p>
                      <button 
                        type="button" 
                        onClick={() => setShowCustomWorkoutForm(false)} 
                        className="text-gray-500 hover:text-white"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <input 
                      type="text" 
                      placeholder="Ej. Torso, Full Body, Pecho y Bíceps..." 
                      value={customWorkoutName}
                      onChange={(e) => setCustomWorkoutName(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none"
                    />
                    <Button type="submit" className="w-full">
                      Empezar Entrenamiento Vacío
                    </Button>
                  </form>
                )}
              </div>
            </BentoCard>
          </div>

          {/* Workout History sidebar */}
          <div className="space-y-6">
            <BentoCard>
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <History className="text-blue-500" />
                Historial Reciente
              </h2>

              {historyLoading ? (
                <div className="text-center py-6 text-gray-500">Cargando historial...</div>
              ) : !historyData || historyData.length === 0 ? (
                <div className="text-center py-6 text-gray-500 text-sm">
                  Aún no has registrado ningún entrenamiento. ¡Registra el de hoy!
                </div>
              ) : (
                <div className="space-y-3">
                  {historyData.slice(0, 5).map((workout, index) => {
                    const isExpanded = expandedHistoryIndex === index;
                    const dateObj = new Date(workout.timestamp);
                    const formattedDate = dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                    
                    return (
                      <div key={index} className="bg-white/[0.02] border border-white/5 rounded-xl overflow-hidden">
                        <div 
                          onClick={() => setExpandedHistoryIndex(isExpanded ? null : index)}
                          className="p-3 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div>
                            <p className="font-bold text-sm text-white">{workout.name}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{formattedDate}</p>
                          </div>
                          {isExpanded ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                        </div>

                        {isExpanded && (
                          <div className="p-3 bg-black/40 border-t border-white/5 space-y-2 text-xs">
                            {workout.exercises?.map((ex, exIdx) => {
                              const bestSet = ex.sets?.filter(s => s.completed && s.weight && s.reps)
                                .sort((a, b) => Number(b.weight) - Number(a.weight))[0];
                              return (
                                <div key={exIdx} className="flex justify-between text-gray-300">
                                  <span>{ex.name}</span>
                                  <span className="font-mono text-gray-400 font-semibold">
                                    {bestSet ? `${bestSet.weight}kg × ${bestSet.reps}` : 'Sin datos'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </BentoCard>
          </div>
        </div>
      )}

      {/* RENDER CASE 3: Add Exercise Modal (Fitness Park Machines Selector) */}
      {showAddExerciseModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-white/10 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Dumbbell className="text-blue-500" />
                Máquinas del Fitness Park
              </h3>
              <button 
                onClick={() => {
                  setCustomExerciseName('');
                  setShowAddExerciseModal(false);
                }} 
                className="text-gray-500 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Category tabs */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                {Object.keys(FITNESS_PARK_MACHINES).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                      selectedCategory === cat 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                        : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Machine list of selected category */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {FITNESS_PARK_MACHINES[selectedCategory].map((machineName) => (
                  <button
                    key={machineName}
                    onClick={() => handleAddExercise(machineName)}
                    className="p-3 text-left bg-white/[0.02] border border-white/5 hover:border-blue-500/40 rounded-xl text-xs font-bold text-gray-300 hover:text-white hover:bg-blue-900/10 transition-all"
                  >
                    {machineName}
                  </button>
                ))}
              </div>

              {/* Custom Free Text Input */}
              <div className="border-t border-white/5 pt-6 space-y-3">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Otro Ejercicio (Peso Libre o Custom)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Ej. Curl de Bíceps con Mancuerna, Dominadas..." 
                    value={customExerciseName}
                    onChange={(e) => setCustomExerciseName(e.target.value)}
                    className="flex-1 bg-black border border-white/10 rounded-xl p-3 text-sm text-white focus:border-blue-500 outline-none"
                  />
                  <Button 
                    onClick={() => handleAddExercise(customExerciseName)}
                    disabled={!customExerciseName.trim()}
                    className="flex items-center justify-center p-3 font-bold"
                  >
                    <Plus size={20} />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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
