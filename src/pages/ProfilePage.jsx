/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from 'react';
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
  Info, Check, AlertCircle, CalendarDays
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

export default function ProfilePage() {
  const { currentUser, logout, setHasPlan } = useAuth();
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
  const [showResetModal, setShowResetModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);

  // Sync formData when userData loads
  useEffect(() => {
    if (userData?.profile && !isEditing) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData(userData.profile);
    }
  }, [userData, isEditing]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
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

    const newProfile = {
      ...userData?.profile,
      ...formData,
      weight: Number(formData.weight),
      height: Number(formData.height),
      age: Number(formData.age)
    };

    // Update user profile
    updateUser.mutate({
      profile: newProfile
    }, {
      onSuccess: () => {
        setIsEditing(false);
        // Save weight history
        saveWeightHistory.mutate({ weight: Number(formData.weight) });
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

  const handleResetOnboarding = () => {
    resetOnboarding.mutate(undefined, {
      onSuccess: () => {
        setHasPlan(false);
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

  // Motivational message based on progress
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
    "💪 Utiliza la sobrecarga progresiva (aumenta peso, repeticiones o series gradualmente) para seguir mejorando"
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
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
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
      <div className="glass-card rounded-2xl p-6 md:p-8 border border-gray-800 shadow-lg bg-white/[0.02]">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative group">
            <img
              src={currentUser?.photoURL || `https://ui-avatars.com/api/?name=${currentUser?.displayName || 'Titan'}&background=random`}
              alt="Profile"
              className="w-28 h-28 md:w-32 md:h-32 rounded-full border-4 border-blue-600 shadow-2xl transition transform group-hover:scale-105"
            />
            <button
              title="Cambiar foto de perfil"
              className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-500 p-2.5 rounded-full border-4 border-gray-900 transition group cursor-pointer"
            >
              <Camera size={18} className="text-white" />
            </button>
          </div>
          <div className="text-center md:text-left flex-1">
            <h1 className="text-3xl font-bold text-white mb-1">{currentUser?.displayName || 'Titán'}</h1>
            <p className="text-gray-400 mb-3">{currentUser?.email}</p>
            <div className="flex items-center flex-wrap justify-center md:justify-start gap-2">
              <span className="px-3 py-1.5 bg-gray-800 text-gray-400 text-xs rounded-full">
                📅 Unido el {currentUser?.metadata?.creationTime ? new Date(currentUser.metadata.creationTime).toLocaleDateString('es-ES') : 'Recientemente'}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 bg-gray-800 hover:bg-red-950/20 hover:text-red-400 text-gray-300 rounded-lg transition flex items-center gap-2 border border-transparent hover:border-red-900/30 font-medium cursor-pointer"
          >
            <LogOut size={18} />
            <span className="hidden sm:inline">Cerrar Sesión</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Physical Data */}
        <div className="lg:col-span-2 space-y-6">
          {/* Physical Data Card */}
          <div className="glass-card rounded-xl p-6 border border-gray-800 shadow-lg bg-white/[0.02]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Settings className="text-blue-500" size={24} /> Datos Físicos
              </h2>
              <button
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                className={`text-sm font-bold px-5 py-2 rounded-lg transition shadow-md flex items-center gap-2 cursor-pointer ${isEditing
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-blue-600 text-white hover:bg-blue-500'
                  }`}
              >
                {isEditing ? <><Check size={16} /> Guardar</> : 'Editar'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <PhysicalDataCard
                icon={<Scale className="w-6 h-6" />}
                label="Peso"
                value={formData.weight}
                unit="kg"
                name="weight"
                onChange={handleInputChange}
                disabled={!isEditing}
                tooltip="Tu peso actual en kilogramos"
                color="text-blue-400"
                error={errors.weight}
              />
              <PhysicalDataCard
                icon={<Ruler className="w-6 h-6" />}
                label="Altura"
                value={formData.height}
                unit="cm"
                name="height"
                onChange={handleInputChange}
                disabled={!isEditing}
                tooltip="Tu altura en centímetros"
                color="text-emerald-400"
                error={errors.height}
              />
              <PhysicalDataCard
                icon={<Calendar className="w-6 h-6" />}
                label="Edad"
                value={formData.age}
                unit="años"
                name="age"
                onChange={handleInputChange}
                disabled={!isEditing}
                tooltip="Tu edad actual"
                color="text-purple-400"
                error={errors.age}
              />
              <div className="p-4 bg-gray-900/20 rounded-xl border border-gray-800 hover:border-gray-700 transition group">
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-300">
                    <User className="w-6 h-6 text-orange-400" />
                    Género
                  </label>
                  <Info size={14} className="text-gray-500 group-hover:text-gray-400 transition" title="Tu género biológico" />
                </div>
                <select
                  name="gender"
                  value={formData.gender || 'male'}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full bg-gray-800/40 border border-gray-700 rounded-lg px-3 py-2.5 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-500 outline-none transition font-medium"
                >
                  <option value="male">👨 Hombre</option>
                  <option value="female">👩 Mujer</option>
                </select>
              </div>
            </div>

            {isEditing && (
              <button
                onClick={() => setIsEditing(false)}
                className="w-full mt-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition font-medium cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>

          {/* Current Plan Card */}
          <div className="glass-card rounded-xl p-6 border border-gray-800 shadow-lg bg-white/[0.02]">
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
                <div className="bg-gray-900/10 rounded-xl p-4 border border-gray-800 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-gray-300 mb-1">
                      Progreso Global del Plan
                    </h3>
                    <p className="text-xs text-gray-500">
                      Entrenamientos completados: {programWorkoutCount} de {totalWorkouts}
                    </p>
                  </div>
                  <div className="w-32 h-32 shrink-0">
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
                <p className="text-sm">No tienes ningún plan de entrenamiento activo.</p>
                <p className="text-xs mt-1">Visita el Dashboard para elegir uno de la biblioteca.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Actions */}
        <div className="space-y-6">

          {/* Daily Tip */}
          <div className="glass-card rounded-xl p-6 border border-gray-800 shadow-lg bg-gradient-to-br from-blue-950/10 to-black">
            <h2 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
              <Lightbulb className="text-yellow-400" size={24} /> Consejo del Día
            </h2>
            <p className="text-gray-300 italic text-sm">"{currentTip}"</p>
          </div>

          {/* Danger Zone */}
          <div className="glass-card rounded-xl p-6 border border-red-950/20 shadow-lg bg-white/[0.01]">
            <h2 className="text-xl font-bold text-red-400 mb-4 flex items-center gap-2">
              <AlertCircle size={24} /> Zona de Peligro
            </h2>
            <div className="space-y-3">
              {activeProgram && (
                <button
                  onClick={() => setShowResetModal(true)}
                  className="w-full py-3 bg-gray-900 hover:bg-red-950/10 text-red-400 border border-red-950/20 rounded-xl font-medium transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw size={18} /> Detener Plan Activo
                </button>
              )}
              <button
                onClick={() => setShowOnboardingModal(true)}
                className="w-full py-3 bg-red-950/15 hover:bg-red-950/25 text-red-400 border border-red-950/30 rounded-xl font-medium transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut size={18} /> Reiniciar Todo (Onboarding)
              </button>
            </div>
          </div>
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
function PhysicalDataCard({ icon, label, value, unit, name, onChange, disabled, tooltip, color, error }) {
  return (
    <div className={`p-4 bg-gray-900/20 rounded-xl border transition group ${error ? 'border-red-500/50' : 'border-gray-800 hover:border-gray-700'}`}>
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-300">
          <span className={color}>{icon}</span>
          {label}
        </label>
        <Info size={14} className="text-gray-500 group-hover:text-gray-400 transition" title={tooltip} />
      </div>
      <div className="flex items-baseline gap-2">
        <input
          type="number"
          name={name}
          value={value || ''}
          onChange={onChange}
          disabled={disabled}
          className="w-full bg-gray-800/40 border border-gray-700 rounded-lg px-3 py-2.5 text-white text-lg font-bold focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50 disabled:cursor-not-allowed transition"
        />
        <span className="text-gray-400 text-sm font-medium">{unit}</span>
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
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className={`bg-gradient-to-br ${bgColor} backdrop-blur-sm rounded-2xl p-6 border ${borderColor} max-w-md w-full shadow-2xl`}>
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