/* eslint-disable no-unused-vars, react-refresh/only-export-components */
import React, { useState, useEffect } from 'react';
import { useUserProfile, useUpdateUser } from '../store/queries/userQueries';
import { 
  useSaveActiveWorkout, 
  useCompleteWorkout, 
  useWorkoutHistory 
} from '../store/queries/activityQueries';
import { BentoCard } from '../components/ui/BentoCard';
import { Button } from '../components/ui/Button';
import { RestTimer } from '../components/ui/RestTimer';
import { WorkoutCalendar } from '../components/ui/WorkoutCalendar';
import { WORKOUT_PROGRAMS } from '../data/workoutPrograms';
import { prefillExerciseSets } from '../features/workout/workoutHelpers';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, Flame, Dumbbell, CheckCircle, Trophy, Award, Sparkles,
  History, Plus, Trash2, ArrowRight, X, ChevronRight, ChevronDown, Calendar
} from 'lucide-react';

export const FITNESS_PARK_MACHINES = {
  Pecho: [
    'Press de Pecho Convergente (Máquina)',
    'Press Inclinado Convergente (Máquina)',
    'Aperturas en Pec Deck (Máquina)',
    'Cruces de Polea Alta',
    'Flexiones de Brazo (Suelo)',
    'Flexiones Inclinadas (Apoyo en Silla)',
    'Flexiones Declinadas (Pies Elevados)',
    'Aperturas de Pecho en Suelo con Mancuernas'
  ],
  Espalda: [
    'Jalón al Pecho Convergente (Máquina)',
    'Remo Divergente Apoyo Pecho (Máquina)',
    'Remo Gironda (Polea Baja)',
    'Pull Over en Polea Alta',
    'Dominadas en Barra de Puerta',
    'Remo Invertido (Bajo Mesa)',
    'Remo con Mochila Lastrada',
    'Supermans (Extensión de Espalda en Suelo)'
  ],
  Hombros: [
    'Press de Hombros Convergente (Máquina)',
    'Elevaciones Laterales (Máquina/Polea)',
    'Pájaro en Pec Deck (Hombro Posterior)',
    'Flexiones en Pica (Hombros)',
    'Press de Hombros con Botellas/Mancuernas',
    'Elevaciones Laterales con Botellas/Mancuernas',
    'Elevaciones Frontales con Mochila'
  ],
  Biceps: [
    'Curl de Bíceps en Banco Predicador (Máquina)',
    'Curl de Bíceps en Polea Baja',
    'Curl de Bíceps con Mochila Lastrada',
    'Curl de Bíceps Concentrado con Botellas',
    'Dominadas Supinas (Agarre Supino)'
  ],
  Triceps: [
    'Extensión de Tríceps en Polea Alta (Cuerda)',
    'Press de Tríceps en Máquina (Fondos)',
    'Fondos de Tríceps en Silla',
    'Flexiones Diamante (Suelo)',
    'Extensión de Tríceps tras Cabeza con Botella'
  ],
  Piernas: [
    'Prensa de Piernas de Discos',
    'Sentadilla Hack (Máquina Hack)',
    'Extensión de Cuádriceps (Máquina)',
    'Curl Femoral Tumbado/Sentado (Máquina)',
    'Elevación de Gemelos en Prensa',
    'Sentadillas con Peso Corporal',
    'Zancadas Dinámicas (Suelo)',
    'Sentadilla Búlgara en Silla',
    'Puente de Glúteos (Suelo)',
    'Elevaciones de Talones de Pie (Gemelos)'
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

const WEEKDAYS_CONFIG = [
  { label: 'Lunes', value: 1 },
  { label: 'Martes', value: 2 },
  { label: 'Miércoles', value: 3 },
  { label: 'Jueves', value: 4 },
  { label: 'Viernes', value: 5 },
  { label: 'Sábado', value: 6 },
  { label: 'Domingo', value: 0 }
];

export default function DashboardPage() {
  const { data: userData, isLoading: userLoading, isError } = useUserProfile();
  const updateUser = useUpdateUser();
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

  // Program scheduling setup modal
  const [configuringProgram, setConfiguringProgram] = useState(null);
  const [selectedTrainingDays, setSelectedTrainingDays] = useState([]);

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

  const { profile, activeProgram } = userData;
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
      sets: prefillExerciseSets(ex.name, ex.sets, historyData)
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
      sets: prefillExerciseSets(name, 3, historyData)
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

        // Check if this was a program workout to advance the progress
        if (localWorkout.isProgramWorkout && activeProgram) {
          const programConfig = WORKOUT_PROGRAMS.find(p => p.id === activeProgram.id);
          const daysPerWeek = programConfig ? programConfig.daysPerWeek : 4;
          const totalWeeks = programConfig ? programConfig.totalWeeks : 10;

          let nextDay = activeProgram.day + 1;
          let nextWeek = activeProgram.week;
          let isFinished = false;

          if (nextDay > daysPerWeek) {
            nextDay = 1;
            nextWeek += 1;
          }

          if (nextWeek > totalWeeks) {
            isFinished = true;
          }

          if (isFinished) {
            alert(`¡FELICIDADES TITÁN! Has completado con éxito las ${totalWeeks} semanas de la rutina ${activeProgram.name}. ¡Increíble logro deportivo! 🎉🏆`);
            updateUser.mutate({ activeProgram: null });
          } else {
            updateUser.mutate({
              activeProgram: {
                ...activeProgram,
                week: nextWeek,
                day: nextDay
              }
            });
          }
        }
      }
    });
  };

  // Cancel workout session without saving
  const handleCancelWorkout = () => {
    if (!window.confirm('¿Seguro que deseas borrar este entrenamiento activo? Perderás todo el progreso de hoy.')) return;
    saveWorkout.mutate(null, {
      onSuccess: () => {
        alert('Entrenamiento activo cancelado y eliminado.');
      }
    });
  };

  // Start configuring a program's schedule
  const handleStartConfiguringProgram = (program) => {
    setConfiguringProgram(program);
    setSelectedTrainingDays([]);
  };

  const handleToggleTrainingDay = (dayVal) => {
    setSelectedTrainingDays(prev => {
      if (prev.includes(dayVal)) {
        return prev.filter(d => d !== dayVal);
      } else {
        if (prev.length >= configuringProgram.daysPerWeek) {
          alert(`Este plan requiere seleccionar exactamente ${configuringProgram.daysPerWeek} días de entrenamiento.`);
          return prev;
        }
        return [...prev, dayVal];
      }
    });
  };

  const handleConfirmSchedule = () => {
    if (selectedTrainingDays.length !== configuringProgram.daysPerWeek) {
      alert(`Por favor, selecciona exactamente ${configuringProgram.daysPerWeek} días.`);
      return;
    }

    updateUser.mutate({
      activeProgram: {
        id: configuringProgram.id,
        name: configuringProgram.name,
        week: 1,
        day: 1,
        trainingDays: selectedTrainingDays
      }
    }, {
      onSuccess: () => {
        alert(`¡Plan "${configuringProgram.name}" iniciado con éxito! Tus sesiones se han programado en el calendario. 💪`);
        setConfiguringProgram(null);
        setSelectedTrainingDays([]);
      }
    });
  };

  // Abandon active program
  const handleAbandonProgram = () => {
    if (!window.confirm('¿Seguro que deseas abandonar tu plan actual? Se perderá tu progreso en el plan.')) return;
    updateUser.mutate({ activeProgram: null });
  };

  // Launch a workout from the active program (Today's Scheduled Day)
  const handleLaunchProgramWorkout = () => {
    if (!activeProgram) return;
    const programConfig = WORKOUT_PROGRAMS.find(p => p.id === activeProgram.id);
    if (!programConfig) return;
    
    const workoutConfig = programConfig.workouts[activeProgram.day];
    if (!workoutConfig) return;

    const exercises = workoutConfig.exercises.map(ex => ({
      name: ex.name,
      sets: prefillExerciseSets(ex.name, ex.sets, historyData)
    }));

    const workout = {
      name: `S${activeProgram.week}D${activeProgram.day} - ${workoutConfig.name}`,
      date: new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
      exercises,
      isProgramWorkout: true,
      programId: activeProgram.id,
      programWeek: activeProgram.week,
      programDay: activeProgram.day
    };

    saveWorkout.mutate(workout);
  };

  // Launch a scheduled workout selected directly from the calendar
  const handleLaunchScheduledWorkout = (sched) => {
    const exercises = sched.exercises.map(ex => ({
      name: ex.name,
      sets: prefillExerciseSets(ex.name, ex.sets, historyData)
    }));

    const workout = {
      name: `S${sched.week}D${sched.day} - ${sched.name}`,
      date: new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
      exercises,
      isProgramWorkout: true,
      programId: sched.id,
      programWeek: sched.week,
      programDay: sched.day
    };

    saveWorkout.mutate(workout, {
      onSuccess: () => {
        alert(`¡Sesión programada S${sched.week}D${sched.day} iniciada! 💪`);
      }
    });
  };

  // Progress calculations
  const programConfig = activeProgram ? WORKOUT_PROGRAMS.find(p => p.id === activeProgram.id) : null;
  const totalWorkouts = programConfig ? (programConfig.totalWeeks * programConfig.daysPerWeek) : 40;
  const programWorkoutCount = activeProgram && programConfig ? ((activeProgram.week - 1) * programConfig.daysPerWeek + (activeProgram.day - 1)) : 0;
  const progressPercent = Math.round((programWorkoutCount / totalWorkouts) * 100);

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Dynamic Header */}
      <BentoCard className="bg-gradient-to-br from-blue-900/40 to-black border-blue-500/30">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white mb-2 flex items-center gap-3">
              <Dumbbell className="text-blue-500 w-8 h-8" />
              Diario de Entrenamiento
            </h1>
            <p className="text-sm text-gray-400 font-medium">
              {localWorkout ? 'Entrenamiento activo' : 'Organizador de entrenamiento personalizado'}
            </p>
          </div>
          {localWorkout && (
            <div className="flex flex-col sm:flex-row w-full md:w-auto gap-2 mt-4 md:mt-0">
              <Button variant="danger" onClick={handleCancelWorkout} disabled={completeWorkout.isPending} className="w-full sm:w-auto">
                Cancelar
              </Button>
              <Button 
                onClick={handleFinishWorkout} 
                disabled={completeWorkout.isPending}
                isLoading={completeWorkout.isPending}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer w-full sm:w-auto"
              >
                Finalizar Entrenamiento
              </Button>
            </div>
          )}
        </div>
      </BentoCard>

      {/* RENDER CASE 1: Active Workout Mode */}
      {localWorkout ? (
        <div className="space-y-6">
          <BentoCard className="p-0 overflow-hidden" hover={false}>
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
                className="flex items-center gap-2 cursor-pointer"
              >
                <Plus size={16} /> Añadir Ejercicio
              </Button>
            </div>

            <div className="p-4 md:p-6 space-y-6 bg-black/40">
              {localWorkout.exercises.length === 0 ? (
                <div className="text-center py-12 text-gray-500 border border-dashed border-white/5 rounded-2xl mx-4 sm:mx-0">
                  <p className="font-bold text-sm">No hay ejercicios para hoy.</p>
                  <p className="text-sm mt-1">Usa "Añadir Ejercicio" para cargar un ejercicio.</p>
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
                          className="p-2 text-gray-500 hover:text-red-400 transition hover:bg-white/5 rounded-lg cursor-pointer"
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
                              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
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
                          className="w-full mt-2 py-2 flex items-center justify-center gap-2 text-sm font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-dashed border-white/20 cursor-pointer"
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
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* COLUMN 1 & 2: Program Catalog or Program Tracker */}
            <div className="lg:col-span-2 space-y-6">
              {activeProgram && programConfig ? (
                <BentoCard className="border-blue-500/20 bg-gradient-to-br from-blue-950/10 via-black to-black" hover={false}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider mb-2">
                        <Trophy size={12} />
                        Plan Activo
                      </span>
                      <h2 className="text-2xl font-black text-white">{activeProgram.name}</h2>
                      <p className="text-xs text-gray-400 mt-1">
                        Sincronizado con tu calendario de entrenamiento
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="danger" size="sm" onClick={handleAbandonProgram}>
                        Abandonar Plan
                      </Button>
                    </div>
                  </div>

                  {/* Progress Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-500 uppercase font-bold">Semana</p>
                      <p className="text-2xl font-mono font-black text-white mt-1">
                        {activeProgram.week} <span className="text-xs text-gray-500">/ {programConfig.totalWeeks}</span>
                      </p>
                    </div>
                    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-500 uppercase font-bold">Entrenamiento</p>
                      <p className="text-2xl font-mono font-black text-white mt-1">
                        Día {activeProgram.day} <span className="text-xs text-gray-500">/ {programConfig.daysPerWeek}</span>
                      </p>
                    </div>
                    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4">
                      <p className="text-xs text-gray-500 uppercase font-bold">Completado</p>
                      <p className="text-2xl font-mono font-black text-emerald-400 mt-1">
                        {progressPercent}%
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden mb-6">
                    <div className="bg-blue-500 h-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
                  </div>

                  {/* Next Session Box */}
                  <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-blue-400 font-bold uppercase tracking-wider">Hoy toca entrenar</p>
                      <h3 className="text-lg font-bold text-white mt-1">
                        {programConfig.workouts[activeProgram.day]?.name || 'Entrenamiento'}
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {programConfig.workouts[activeProgram.day]?.description || ''}
                      </p>
                    </div>
                    <Button onClick={handleLaunchProgramWorkout} className="bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 px-6 py-3 rounded-xl cursor-pointer">
                      Iniciar Día {activeProgram.day} <ArrowRight size={16} />
                    </Button>
                  </div>
                </BentoCard>
              ) : (
                <BentoCard className="bg-black/40 border-white/5" hover={false}>
                  <h2 className="text-2xl font-black text-white mb-2 flex items-center gap-2">
                    <Award className="text-blue-500" />
                    Biblioteca de Planes Lógicos
                  </h2>
                  <p className="text-xs text-gray-400 mb-6">
                    Elige un plan de entrenamiento estructurado y selecciona tus días de entrenamiento semanales para organizarlo en el calendario.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {WORKOUT_PROGRAMS.map((prog) => (
                      <div 
                        key={prog.id}
                        className="p-5 bg-white/[0.02] border border-white/5 hover:border-blue-500/30 rounded-2xl flex flex-col justify-between space-y-4 transition-all"
                      >
                        <div>
                          <h3 className="font-bold text-white text-base leading-tight">{prog.name}</h3>
                          <p className="text-[10px] text-blue-400 font-bold uppercase mt-1 font-mono">
                            {prog.totalWeeks} semanas • {prog.daysPerWeek} días/sem
                          </p>
                          <p className="text-xs text-gray-400 mt-3 leading-relaxed">
                            {prog.description}
                          </p>
                        </div>
                        <Button 
                          onClick={() => handleStartConfiguringProgram(prog)} 
                          className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl w-full cursor-pointer"
                        >
                          Elegir Plan
                        </Button>
                      </div>
                    ))}
                  </div>
                </BentoCard>
              )}
            </div>

            {/* COLUMN 3: Free Workout / Splits Launcher */}
            <div className="space-y-6">
              <BentoCard className="flex flex-col justify-between h-full" hover={false}>
                <div>
                  <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                    <Dumbbell className="text-blue-500" />
                    Entrenamientos Libres
                  </h2>
                  <p className="text-xs text-gray-400 mb-6">
                    Inicia un entrenamiento libre de los splits por defecto o define el tuyo propio.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                    <button 
                      onClick={() => handleLaunchSplit('push')}
                      className="p-3 bg-white/[0.02] hover:bg-blue-900/10 border border-white/5 hover:border-blue-500/30 rounded-xl text-center transition cursor-pointer"
                    >
                      <Flame className="text-orange-400 mx-auto mb-1.5" size={20} />
                      <p className="font-bold text-xs text-white">Push</p>
                    </button>
                    <button 
                      onClick={() => handleLaunchSplit('pull')}
                      className="p-3 bg-white/[0.02] hover:bg-purple-900/10 border border-white/5 hover:border-purple-500/30 rounded-xl text-center transition cursor-pointer"
                    >
                      <Dumbbell className="text-purple-400 mx-auto mb-1.5" size={20} />
                      <p className="font-bold text-xs text-white">Pull</p>
                    </button>
                    <button 
                      onClick={() => handleLaunchSplit('legs')}
                      className="p-3 bg-white/[0.02] hover:bg-emerald-900/10 border border-white/5 hover:border-emerald-500/30 rounded-xl text-center transition cursor-pointer"
                    >
                      <Zap className="text-emerald-400 mx-auto mb-1.5" size={20} />
                      <p className="font-bold text-xs text-white">Legs</p>
                    </button>
                  </div>
                </div>

                <div>
                  {!showCustomWorkoutForm ? (
                    <Button 
                      variant="secondary" 
                      className="w-full flex items-center justify-center gap-2 border border-dashed border-white/10 text-xs py-2.5 cursor-pointer"
                      onClick={() => setShowCustomWorkoutForm(true)}
                    >
                      <Plus size={14} /> Crear Entrenamiento Libre
                    </Button>
                  ) : (
                    <form onSubmit={handleLaunchCustomWorkout} className="bg-white/[0.02] border border-white/5 rounded-2xl p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-gray-400">Nuevo Entrenamiento Libre</p>
                        <button 
                          type="button" 
                          onClick={() => setShowCustomWorkoutForm(false)} 
                          className="text-gray-500 hover:text-white cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <input 
                        type="text" 
                        placeholder="Ej. Torso, Full Body, Pecho y Bíceps..." 
                        value={customWorkoutName}
                        onChange={(e) => setCustomWorkoutName(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl p-2.5 text-xs text-white focus:border-blue-500 outline-none"
                      />
                      <Button type="submit" className="w-full text-xs py-2 cursor-pointer">
                        Empezar Entrenamiento
                      </Button>
                    </form>
                  )}
                </div>
              </BentoCard>
            </div>

          </div>

          {/* CALENDAR SECTION: Full-width bento calendar widget */}
          <div className="pt-2">
            <WorkoutCalendar 
              historyData={historyData} 
              activeProgram={activeProgram}
              onLaunchScheduledWorkout={handleLaunchScheduledWorkout}
            />
          </div>

        </div>
      )}

      {/* RENDER CASE 3: Add Exercise Modal (Fitness Park Machines Selector) */}
      {showAddExerciseModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-white/10 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Dumbbell className="text-blue-500" /> Directorio de Ejercicios
              </h3>
              <button 
                onClick={() => {
                  setCustomExerciseName('');
                  setShowAddExerciseModal(false);
                }} 
                className="text-gray-500 hover:text-white cursor-pointer"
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
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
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
                    className="p-3 text-left bg-white/[0.02] border border-white/5 hover:border-blue-500/40 rounded-xl text-xs font-bold text-gray-300 hover:text-white hover:bg-blue-900/10 transition-all cursor-pointer"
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
                    className="flex items-center justify-center p-3 font-bold cursor-pointer"
                  >
                    <Plus size={20} />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RENDER CASE 4: Program Calendar Config Setup Modal */}
      {configuringProgram && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-white/10 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-6">
            <div>
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <Calendar className="text-blue-500" />
                Configurar Calendario
              </h3>
              <p className="text-xs text-gray-400 mt-1 leading-normal">
                Selecciona exactamente **{configuringProgram.daysPerWeek} días** de la semana en los que planeas entrenar para el plan **"{configuringProgram.name}"**.
              </p>
            </div>

            <div className="space-y-2">
              {WEEKDAYS_CONFIG.map((day) => {
                const isSelected = selectedTrainingDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    onClick={() => handleToggleTrainingDay(day.value)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-sm font-bold transition cursor-pointer ${
                      isSelected 
                        ? 'bg-blue-600/10 border-blue-500 text-white shadow-lg' 
                        : 'bg-white/[0.02] border-white/5 text-gray-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <span>{day.label}</span>
                    <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                      isSelected ? 'border-blue-500 bg-blue-500 text-white' : 'border-gray-600'
                    }`}>
                      {isSelected ? '✓' : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs text-gray-400 font-mono border-t border-white/5 pt-4">
              <span>Seleccionados: {selectedTrainingDays.length} / {configuringProgram.daysPerWeek}</span>
              {selectedTrainingDays.length === configuringProgram.daysPerWeek && (
                <span className="text-emerald-400 font-bold">¡Listo!</span>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button 
                variant="secondary" 
                onClick={() => setConfiguringProgram(null)}
                className="w-1/3 text-xs py-3"
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleConfirmSchedule}
                disabled={selectedTrainingDays.length !== configuringProgram.daysPerWeek}
                className="w-2/3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-3 cursor-pointer"
              >
                Iniciar Plan
              </Button>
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
