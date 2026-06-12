/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUserProfile, useUpdateUser } from '../store/queries/userQueries';
import { 
  useSaveWeightHistory, 
  useResetPlan, 
  useResetOnboarding 
} from '../store/queries/activityQueries';
import { WORKOUT_PROGRAMS } from '../data/workoutPrograms';
import {
  User, Settings, LogOut, RefreshCw, Target,
  Scale, Ruler, Calendar, Activity, Award, Lightbulb, Camera,
  Info, Check, AlertCircle, CalendarDays, ActivitySquare, Flame, Droplets, HeartPulse
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { BentoCard } from '../components/ui/BentoCard';
import { generateProfileMetrics, getBMICategory, getBodyFatCategory, getWHRRisk } from '../utils/bodyMetrics';

export default function ProfilePage() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  // Queries & Mutations
  const { data: userData, isLoading: userLoading } = useUserProfile();
  const updateUser = useUpdateUser();
  
  const saveWeightHistory = useSaveWeightHistory();
  const resetPlan = useResetPlan();
  const resetOnboarding = useResetOnboarding();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  
  // Weight Tracking State
  const [weightInput, setWeightInput] = useState('');
  
  const [showResetModal, setShowResetModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  // Sync formData and weightInput when userData loads
  useEffect(() => {
    if (userData?.profile) {
      if (!isEditing) {
        setFormData(userData.profile);
      }
      setWeightInput(userData.profile.weight || '');
    }
  }, [userData, isEditing]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleUpdateWeight = () => {
    const weightNum = Number(weightInput);
    if (!weightInput || isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
      alert('Por favor, ingresa un peso válido (entre 30 y 300 kg).');
      return;
    }

    const dataToSave = {
      ...userData?.profile,
      weight: weightNum
    };

    // Recalculate macros and metrics with new weight
    const metrics = generateProfileMetrics(dataToSave);
    dataToSave.macros = metrics.macros;

    updateUser.mutate({
      profile: dataToSave
    }, {
      onSuccess: () => {
        saveWeightHistory.mutate({ weight: weightNum }, {
          onSuccess: () => alert('¡Peso actualizado y registrado correctamente!')
        });
      },
      onError: () => {
        alert('Error al actualizar el peso');
      }
    });
  };

  const handleSave = () => {
    const newErrors = {};

    const weightNum = Number(formData.weight);
    if (!formData.weight) {
      newErrors.weight = 'El peso es obligatorio';
    } else if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
      newErrors.weight = 'El peso debe estar entre 30 y 300 kg';
    }

    const heightNum = Number(formData.height);
    if (!formData.height) {
      newErrors.height = 'La altura es obligatoria';
    } else if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
      newErrors.height = 'La altura debe estar entre 100 y 250 cm';
    }

    const ageNum = Number(formData.age);
    if (!formData.age) {
      newErrors.age = 'La edad es obligatoria';
    } else if (isNaN(ageNum) || ageNum < 13 || ageNum > 100) {
      newErrors.age = 'La edad debe estar entre 13 y 100 años';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    const oldWeight = userData?.profile?.weight ? Number(userData.profile.weight) : null;
    const newWeight = formData.weight ? Number(formData.weight) : null;
    const weightChanged = newWeight && (oldWeight !== newWeight || !oldWeight);

    const dataToSave = {
      ...userData?.profile,
      ...formData,
      weight: Number(formData.weight),
      height: Number(formData.height),
      age: Number(formData.age),
      waistCircumference: formData.waistCircumference ? Number(formData.waistCircumference) : null,
      hipCircumference: formData.hipCircumference ? Number(formData.hipCircumference) : null,
      neckCircumference: formData.neckCircumference ? Number(formData.neckCircumference) : null,
    };

    // Recalculate macros and metrics with new data
    const metrics = generateProfileMetrics(dataToSave);
    dataToSave.macros = metrics.macros;

    // Update user profile
    updateUser.mutate({
      profile: dataToSave
    }, {
      onSuccess: () => {
        setIsEditing(false);
        if (weightChanged) {
          saveWeightHistory.mutate({ weight: newWeight });
        }
      },
      onError: () => {
        alert('Error al actualizar el perfil');
      }
    });
  };

  const handleResetPlan = () => {
    updateUser.mutate({ activeProgram: null }, {
      onSuccess: () => {
        setShowResetModal(false);
        alert("Plan reiniciado con éxito.");
      },
      onError: () => {
        alert("Hubo un error al reiniciar el plan.");
      }
    });
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleResetOnboarding = () => {
    resetOnboarding.mutate(undefined, {
      onSuccess: () => {
        setShowOnboardingModal(false);
        navigate('/onboarding');
      },
      onError: () => {
        alert("Hubo un error al reiniciar el onboarding.");
      }
    });
  };

  // Calculate plan progress
  const activeProgram = userData?.activeProgram;
  const programConfig = activeProgram ? WORKOUT_PROGRAMS.find(p => p.id === activeProgram.id) : null;
  const totalWorkouts = programConfig ? (programConfig.totalWeeks * programConfig.daysPerWeek) : 0;
  const programWorkoutCount = activeProgram && programConfig ? ((activeProgram.week - 1) * programConfig.daysPerWeek + (activeProgram.day - 1)) : 0;
  
  const planProgress = totalWorkouts > 0 ? Math.round((programWorkoutCount / totalWorkouts) * 100) : 0;

  // Real-time body metrics calculation
  const currentMetrics = useMemo(() => {
    const baseData = isEditing ? { ...formData, weight: Number(formData.weight) } : (userData?.profile || {});
    return generateProfileMetrics(baseData);
  }, [isEditing, formData, userData?.profile]);

  const bmiData = getBMICategory(currentMetrics.bmi);
  const bfCategory = getBodyFatCategory(currentMetrics.bodyFat, formData.gender || userData?.profile?.gender);
  const whrRisk = getWHRRisk(currentMetrics.whr, formData.gender || userData?.profile?.gender);

  const getMotivationalMessage = () => {
    const firstName = currentUser?.displayName?.split(' ')[0] || 'Titán';
    if (!activeProgram) return `¡Hola ${firstName}! Elige un plan en el Dashboard para empezar 🎯`;
    if (planProgress >= 80) return `¡Excelente trabajo, ${firstName}! Estás dominando este plan 💪`;
    if (planProgress >= 50) return `¡Sigue así, ${firstName}! Ya llevas más de la mitad de tu plan de entrenamiento 🔥`;
    if (planProgress >= 20) return `¡Buen comienzo, ${firstName}! Mantén el impulso en tu rutina ⚡`;
    return `¡A por todas, ${firstName}! Estás en el día 1 de tu plan 🎯`;
  };

  const dailyTips = [
    "😴 Duerme 7-8 horas diarias para una recuperación óptima",
    "🔥 El calentamiento previene lesiones y mejora tu rendimiento",
    "🏃 La constancia es más importante que la intensidad",
    "💪 Utiliza la sobrecarga progresiva para seguir mejorando"
  ];

  const [currentTip] = useState(() => dailyTips[Math.floor(Math.random() * dailyTips.length)]);

  if (userLoading) return <div className="text-center text-white mt-20">Cargando perfil...</div>;

  const progressData = [
    { name: 'Completado', value: planProgress },
    { name: 'Pendiente', value: 100 - planProgress }
  ];
  const COLORS = ['#3b82f6', '#374151'];

  const getWeekdayLabels = (daysArray) => {
    if (!daysArray) return '';
    const labels = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return daysArray.map(d => labels[Number(d)]).join(', ');
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Motivational Banner */}
      <div className="bg-gradient-to-r from-blue-900/40 to-black rounded-2xl p-6 border border-blue-500/30 shadow-lg">
        <div className="flex items-center gap-3">
          <Award className="w-8 h-8 text-blue-500" />
          <div>
            <h2 className="text-xl font-bold text-white">{getMotivationalMessage()}</h2>
            {activeProgram && (
              <p className="text-blue-400 text-sm font-semibold mt-0.5">Plan de entrenamiento: {planProgress}% completado</p>
            )}
          </div>
        </div>
      </div>

      {/* Header Profile */}
      <BentoCard className="p-6 md:p-8" hover={false}>
        <div className="flex flex-col md:flex-row items-center gap-4 sm:gap-6 text-center sm:text-left">
          <div className="relative group mx-auto sm:mx-0">
            <img
              src={currentUser?.photoURL || `https://ui-avatars.com/api/?name=${currentUser?.displayName || 'Titan'}&background=random`}
              alt="Profile"
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-blue-600 shadow-2xl transition transform group-hover:scale-105"
            />
            <button
              title="Cambiar foto de perfil"
              className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-500 p-2 sm:p-2.5 rounded-full border-4 border-gray-900 transition group cursor-pointer"
            >
              <Camera size={18} className="text-white" />
            </button>
          </div>
          <div className="flex-1 w-full">
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">{currentUser?.displayName || 'Titán'}</h1>
            <p className="text-sm sm:text-base text-gray-400 mb-3">{currentUser?.email}</p>
            <div className="flex items-center flex-wrap justify-center sm:justify-start gap-2">
              <span className="px-3 py-1.5 bg-gray-800 text-gray-400 text-xs rounded-full">
                📅 Unido el {currentUser?.metadata?.creationTime ? new Date(currentUser.metadata.creationTime).toLocaleDateString('es-ES') : 'Recientemente'}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-4 sm:mt-0 px-4 py-2 bg-gray-800 hover:bg-red-950/20 hover:text-red-400 text-gray-300 rounded-lg transition flex items-center justify-center gap-2 border border-transparent hover:border-red-900/30 font-medium cursor-pointer w-full sm:w-auto"
          >
            <LogOut size={18} />
            <span className="inline">Cerrar Sesión</span>
          </button>
        </div>
      </BentoCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Physical Data & Body Comp */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Body Composition Dashboard (NEW) */}
          <BentoCard hover={false} className="bg-gradient-to-br from-blue-950/20 to-black border-blue-500/20">
            <h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6">
              <ActivitySquare className="text-blue-500" size={24} /> Composición Corporal
            </h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col items-center justify-center text-center">
                <Flame className="text-orange-400 mb-2" size={24} />
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">TDEE</p>
                <p className="text-xl font-black text-white mt-1">{currentMetrics.tdee} <span className="text-xs text-gray-500">kcal</span></p>
              </div>
              
              <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col items-center justify-center text-center">
                <Droplets className="text-blue-400 mb-2" size={24} />
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">% Grasa</p>
                <p className="text-xl font-black text-white mt-1">
                  {currentMetrics.bodyFat ? `${currentMetrics.bodyFat}%` : '--'}
                </p>
                {bfCategory && <span className="text-[10px] text-blue-400 font-bold mt-1 bg-blue-500/10 px-2 py-0.5 rounded-full">{bfCategory}</span>}
              </div>

              <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col items-center justify-center text-center">
                <Scale className="text-emerald-400 mb-2" size={24} />
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">IMC</p>
                <p className="text-xl font-black text-white mt-1">{currentMetrics.bmi}</p>
                <span className={`text-[10px] font-bold mt-1 px-2 py-0.5 rounded-full bg-white/5 ${bmiData?.color}`}>{bmiData?.category}</span>
              </div>

              <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col items-center justify-center text-center">
                <HeartPulse className="text-purple-400 mb-2" size={24} />
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">ICC (Cintura/Cadera)</p>
                <p className="text-xl font-black text-white mt-1">{currentMetrics.whr || '--'}</p>
                {whrRisk && <span className={`text-[10px] font-bold mt-1 px-2 py-0.5 rounded-full ${whrRisk === 'Riesgo Alto' ? 'text-red-400 bg-red-500/10' : 'text-emerald-400 bg-emerald-500/10'}`}>{whrRisk}</span>}
              </div>
            </div>

            <div className="bg-black/50 border border-white/5 rounded-2xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-gray-300">Macros Recomendados</h3>
                <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-1 rounded-full font-bold uppercase">
                  Objetivo: {formData.fitnessGoal === 'lose_fat' ? 'Perder Grasa' : formData.fitnessGoal === 'gain_muscle' ? 'Ganar Músculo' : formData.fitnessGoal === 'recomp' ? 'Recomposición' : 'Mantener'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 bg-blue-900/10 border border-blue-500/20 rounded-xl">
                  <p className="text-xs text-gray-500 font-bold mb-1">Proteína</p>
                  <p className="text-lg font-black text-blue-400">{currentMetrics.macros.p}g</p>
                </div>
                <div className="p-3 bg-purple-900/10 border border-purple-500/20 rounded-xl">
                  <p className="text-xs text-gray-500 font-bold mb-1">Carbos</p>
                  <p className="text-lg font-black text-purple-400">{currentMetrics.macros.c}g</p>
                </div>
                <div className="p-3 bg-orange-900/10 border border-orange-500/20 rounded-xl">
                  <p className="text-xs text-gray-500 font-bold mb-1">Grasa</p>
                  <p className="text-lg font-black text-orange-400">{currentMetrics.macros.f}g</p>
                </div>
              </div>
            </div>
          </BentoCard>

          {/* Physical Data Card */}
          <BentoCard hover={false}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Settings className="text-blue-500" size={24} /> Datos Base
              </h2>
              <button
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                className={`text-sm font-bold px-4 sm:px-5 py-2 rounded-lg transition shadow-md flex items-center gap-2 cursor-pointer ${isEditing
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-blue-600 text-white hover:bg-blue-500'
                  }`}
              >
                {isEditing ? <><Check size={16} /> <span className="hidden sm:inline">Guardar</span></> : 'Editar'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
              <PhysicalDataCard icon={<Scale className="w-5 h-5" />} label="Peso" value={formData.weight} unit="kg" name="weight" onChange={handleInputChange} disabled={!isEditing} color="text-blue-400" error={errors.weight} />
              <PhysicalDataCard icon={<Ruler className="w-5 h-5" />} label="Altura" value={formData.height} unit="cm" name="height" onChange={handleInputChange} disabled={!isEditing} color="text-emerald-400" error={errors.height} />
              <PhysicalDataCard icon={<Calendar className="w-5 h-5" />} label="Edad" value={formData.age} unit="años" name="age" onChange={handleInputChange} disabled={!isEditing} color="text-purple-400" error={errors.age} />
              
              <div className="p-4 bg-gray-900/20 rounded-xl border border-gray-800 transition sm:col-span-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-300 mb-2">
                  <User className="w-5 h-5 text-orange-400" /> Género
                </label>
                <select name="gender" value={formData.gender || 'male'} onChange={handleInputChange} disabled={!isEditing} className="w-full bg-gray-800/40 border border-gray-700 rounded-lg px-3 py-2.5 text-white disabled:opacity-50 outline-none transition font-medium">
                  <option value="male">👨 Hombre</option>
                  <option value="female">👩 Mujer</option>
                </select>
              </div>
            </div>

            {/* Antropometría opcional (solo se muestra o se edita) */}
            <div className="pt-5 border-t border-white/5">
              <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider">Antropometría (Medidas)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <PhysicalDataCard icon={null} label="Cintura" value={formData.waistCircumference} unit="cm" name="waistCircumference" onChange={handleInputChange} disabled={!isEditing} color="text-white" />
                <PhysicalDataCard icon={null} label="Cuello" value={formData.neckCircumference} unit="cm" name="neckCircumference" onChange={handleInputChange} disabled={!isEditing} color="text-white" />
                {(formData.gender === 'female' || isEditing) && (
                  <PhysicalDataCard icon={null} label="Cadera" value={formData.hipCircumference} unit="cm" name="hipCircumference" onChange={handleInputChange} disabled={!isEditing} color="text-white" />
                )}
              </div>
            </div>

            {/* Actividad y Objetivo */}
            {isEditing && (
              <div className="pt-5 mt-5 border-t border-white/5 space-y-4">
                <div>
                  <label className="text-sm font-bold text-gray-400 mb-2 block uppercase tracking-wider">Nivel de Actividad</label>
                  <select name="activityLevel" value={formData.activityLevel || 'sedentary'} onChange={handleInputChange} className="w-full bg-gray-800/40 border border-gray-700 rounded-lg px-3 py-3 text-white focus:border-blue-500 outline-none font-medium">
                    <option value="sedentary">Sedentario (Trabajo de oficina)</option>
                    <option value="light">Ligero (Ejercicio 1-3 días)</option>
                    <option value="moderate">Moderado (Ejercicio 3-5 días)</option>
                    <option value="active">Activo (Ejercicio intenso 6-7 días)</option>
                    <option value="athlete">Atleta (2x al día o trabajo físico)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-400 mb-2 block uppercase tracking-wider">Objetivo Físico</label>
                  <select name="fitnessGoal" value={formData.fitnessGoal || 'lose_fat'} onChange={handleInputChange} className="w-full bg-gray-800/40 border border-gray-700 rounded-lg px-3 py-3 text-white focus:border-blue-500 outline-none font-medium">
                    <option value="lose_fat">Perder Grasa</option>
                    <option value="gain_muscle">Ganar Músculo</option>
                    <option value="recomp">Recomposición Corporal</option>
                    <option value="maintain">Mantener Peso</option>
                  </select>
                </div>
              </div>
            )}

            {isEditing && (
              <button
                onClick={() => setIsEditing(false)}
                className="w-full mt-6 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl transition font-medium cursor-pointer"
              >
                Cancelar Edición
              </button>
            )}
          </BentoCard>

          {/* Current Plan Card */}
          <BentoCard hover={false}>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Target className="text-blue-500" size={24} /> Tu Plan de Entrenamiento
            </h2>

            {activeProgram && programConfig ? (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-4 p-4 bg-white/[0.01] rounded-xl border border-gray-800">
                    <div className="p-3 bg-blue-500/10 rounded-xl">
                      <Award size={24} className="text-blue-400" />
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Plan Seleccionado</p>
                      <p className="font-bold text-white text-sm">
                        {activeProgram.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-white/[0.01] rounded-xl border border-gray-800">
                    <div className="p-3 bg-purple-500/10 rounded-xl">
                      <CalendarDays size={24} className="text-purple-400" />
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Días de Entrenamiento</p>
                      <p className="font-bold text-white text-xs leading-normal">
                        {getWeekdayLabels(activeProgram.trainingDays)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Chart */}
                <div className="bg-gray-900/10 rounded-xl p-4 border border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <h3 className="text-sm font-bold text-gray-300 mb-1">
                      Progreso Global del Plan
                    </h3>
                    <p className="text-xs text-gray-500">
                      Entrenamientos completados: {programWorkoutCount} de {totalWorkouts}
                    </p>
                  </div>
                  <div className="w-24 h-24 sm:w-32 sm:h-32 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={progressData}
                          cx="50%"
                          cy="50%"
                          innerRadius={25}
                          outerRadius={40}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {progressData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 border border-dashed border-gray-800 rounded-xl">
                <Award className="mx-auto mb-3 text-white/5 w-10 h-10" />
                <p className="text-sm">No tienes ningún plan activo.</p>
                <p className="text-xs mt-1">Visita el Dashboard para elegir uno de la biblioteca.</p>
              </div>
            )}
          </BentoCard>
        </div>

        {/* Right Column - Actions & Weight */}
        <div className="space-y-6">

          {/* Weight Tracking */}
          <BentoCard className="border-blue-500/30" hover={false}>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Scale className="text-blue-500" size={24} /> Seguimiento de Peso
            </h2>
            <div className="bg-gray-900/40 p-4 rounded-xl border border-gray-800 mb-4">
              <label className="text-sm font-bold text-gray-400 mb-2 block uppercase tracking-wider">Tu Peso Actual</label>
              <div className="flex items-baseline gap-2">
                <input
                  type="number"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Ej. 75"
                  className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 pb-1 text-white text-3xl font-black outline-none transition"
                />
                <span className="text-gray-500 font-bold">kg</span>
              </div>
            </div>
            <button
              onClick={handleUpdateWeight}
              disabled={saveWeightHistory.isPending || updateUser.isPending}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={18} className={saveWeightHistory.isPending ? "animate-spin" : ""} /> 
              {saveWeightHistory.isPending ? "Actualizando..." : "Actualizar Peso"}
            </button>
            <p className="text-xs text-gray-500 mt-3 text-center">
              Actualizar tu peso recalculará automáticamente tus macros recomendados y tu TDEE.
            </p>
          </BentoCard>

          {/* Daily Tip */}
          <BentoCard className="bg-gradient-to-br from-blue-950/10 to-black" hover={false}>
            <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
              <Lightbulb className="text-yellow-400" size={24} /> Consejo del Día
            </h2>
            <p className="text-gray-300 italic text-sm">"{currentTip}"</p>
          </BentoCard>

          {/* Danger Zone */}
          <BentoCard className="border-red-950/20 bg-white/[0.01]" hover={false}>
            <h2 className="text-xl font-bold text-red-400 mb-4 flex items-center gap-2">
              <AlertCircle size={24} /> Zona de Peligro
            </h2>
            <div className="space-y-3">
              {activeProgram && (
                <button
                  onClick={() => setShowResetModal(true)}
                  className="w-full py-3 bg-gray-900 hover:bg-red-950/10 text-red-400 border border-red-950/20 rounded-xl font-medium transition flex items-center justify-center gap-2 cursor-pointer text-sm"
                >
                  <RefreshCw size={18} /> Detener Plan Activo
                </button>
              )}
              <button
                onClick={() => setShowOnboardingModal(true)}
                className="w-full py-3 bg-red-950/15 hover:bg-red-950/25 text-red-400 border border-red-950/30 rounded-xl font-medium transition flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <LogOut size={18} /> Reiniciar Todo (Onboarding)
              </button>
            </div>
          </BentoCard>
        </div>
      </div>

      {/* Reset Plan Modal */}
      {showResetModal && (
        <ConfirmModal
          title="¿Detener Plan Activo?"
          message="Esto cancelará tu plan activo actual y lo quitará del calendario. Se mantendrán tus registros históricos de entrenamiento."
          confirmText="Sí, Detener Plan"
          cancelText="Cancelar"
          onConfirm={handleResetPlan}
          onCancel={() => setShowResetModal(false)}
          type="warning"
        />
      )}

      {/* Reset Onboarding Modal */}
      {showOnboardingModal && (
        <ConfirmModal
          title="¿Reiniciar Aplicación?"
          message="Esto borrará TODOS tus datos de perfil, plan activo e historial de entrenamientos de forma permanente. Tendrás que configurar tu perfil de nuevo."
          confirmText="Sí, Borrar Todo"
          cancelText="Cancelar"
          onConfirm={handleResetOnboarding}
          onCancel={() => setShowOnboardingModal(false)}
          type="danger"
        />
      )}
    </div>
  );
}

// Physical Data Card Component
function PhysicalDataCard({ icon, label, value, unit, name, onChange, disabled, color, error }) {
  return (
    <div className={`p-4 bg-gray-900/20 rounded-xl border transition group ${error ? 'border-red-500/50' : 'border-gray-800 hover:border-gray-700'}`}>
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-300">
          {icon && <span className={color}>{icon}</span>}
          {label}
        </label>
      </div>
      <div className="flex items-baseline gap-2">
        <input
          type="number"
          name={name}
          value={value || ''}
          onChange={onChange}
          disabled={disabled}
          placeholder="--"
          className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 pb-1 text-white text-lg sm:text-xl font-bold outline-none disabled:opacity-50 disabled:cursor-not-allowed transition"
        />
        <span className="text-gray-400 text-xs sm:text-sm font-medium">{unit}</span>
      </div>
      {error && <p className="text-red-400 text-xs mt-1.5 font-bold">{error}</p>}
    </div>
  );
}

// Confirmation Modal Component
function ConfirmModal({ title, message, confirmText, cancelText, onConfirm, onCancel, type = 'warning' }) {
  const bgColor = type === 'danger' ? 'from-red-950/10 to-red-900/10' : 'from-yellow-950/10 to-orange-900/10';
  const borderColor = type === 'danger' ? 'border-red-900/30' : 'border-yellow-900/30';
  const iconColor = type === 'danger' ? 'text-red-400' : 'text-yellow-400';
  const buttonColor = type === 'danger'
    ? 'bg-red-600 hover:bg-red-500'
    : 'bg-yellow-600 hover:bg-yellow-500';

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className={`bg-gradient-to-br ${bgColor} backdrop-blur-md rounded-2xl p-6 border ${borderColor} max-w-md w-full shadow-2xl`}>
        <div className="flex items-center gap-3 mb-4">
          <AlertCircle className={`${iconColor} w-8 h-8`} />
          <h3 className="text-xl font-bold text-white">{title}</h3>
        </div>
        <p className="text-gray-300 mb-6 leading-relaxed text-sm">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 ${buttonColor} text-white rounded-lg font-bold transition cursor-pointer text-xs`}
          >
            {confirmText}
          </button>
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-bold transition cursor-pointer text-xs"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}