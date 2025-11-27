import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNutrition } from '../hooks/useNutrition';
import { db } from '../services/firebase';
import { doc, getDoc, updateDoc, deleteField, setDoc } from 'firebase/firestore';
import {
  User, Settings, LogOut, RefreshCw, MapPin, Target,
  Scale, Ruler, Calendar, Activity, Home, Flame,
  TrendingDown, Award, Droplets, Lightbulb, Camera,
  Info, Check, AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { calculateMacros } from '../utils/planGenerator';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

export default function ProfilePage() {
  const { currentUser, logout, setHasPlan } = useAuth();
  const navigate = useNavigate();
  const { hydrationGlasses, updateHydration } = useNutrition();

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [showResetModal, setShowResetModal] = useState(false);
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [dailySteps, setDailySteps] = useState(0);

  // Fetch data
  useEffect(() => {
    async function fetchProfile() {
      if (currentUser) {
        const docRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserData(data);
          setFormData(data.profile || {});
        }

        // Fetch today's steps
        const today = new Date().toISOString().split('T')[0];
        const stepsRef = doc(db, 'activity', `${currentUser.uid}_${today}`);
        const stepsSnap = await getDoc(stepsRef);
        if (stepsSnap.exists()) {
          setDailySteps(stepsSnap.data().steps || 0);
        } else {
          setDailySteps(0);
        }
      }
      setLoading(false);
    }
    fetchProfile();
  }, [currentUser]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    // Validate inputs
    if (!formData.weight || !formData.height || !formData.age) {
      alert('Por favor completa todos los campos requeridos');
      return;
    }

    if (formData.weight < 30 || formData.weight > 300) {
      alert('El peso debe estar entre 30 y 300 kg');
      return;
    }

    if (formData.height < 100 || formData.height > 250) {
      alert('La altura debe estar entre 100 y 250 cm');
      return;
    }

    if (formData.age < 13 || formData.age > 100) {
      alert('La edad debe estar entre 13 y 100 años');
      return;
    }

    try {
      const docRef = doc(db, 'users', currentUser.uid);

      // Recalcular macros con los nuevos datos
      const newProfile = {
        ...userData.profile,
        ...formData,
        weight: Number(formData.weight),
        height: Number(formData.height),
        age: Number(formData.age)
      };

      const newMacros = calculateMacros(newProfile);

      await updateDoc(docRef, {
        profile: newProfile,
        macros: newMacros
      });

      // Save weight history
      const today = new Date().toISOString().split('T')[0];
      const weightRef = doc(db, 'weight_history', `${currentUser.uid}_${today}`);
      await setDoc(weightRef, {
        userId: currentUser.uid,
        date: today,
        weight: Number(formData.weight),
        timestamp: new Date().toISOString()
      }, { merge: true });

      setUserData({ ...userData, profile: newProfile, macros: newMacros });
      setIsEditing(false);
      alert('Perfil y macros actualizados correctamente');
    } catch (error) {
      console.error("Error updating profile:", error);
      alert('Error al actualizar el perfil');
    }
  };

  const handleResetPlan = async () => {
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      // Eliminamos los campos relacionados con el plan
      await updateDoc(docRef, {
        plan: deleteField(),
        macros: deleteField(),
        hasPlan: false,
        currentWeek: 1,
        currentDay: 1
      });

      // Actualizamos el estado local y redirigimos
      setHasPlan(false);
      setShowResetModal(false);
      navigate('/onboarding');
    } catch (error) {
      console.error("Error resetting plan:", error);
      alert("Hubo un error al reiniciar el plan.");
    }
  };

  const handleResetOnboarding = async () => {
    try {
      const docRef = doc(db, 'users', currentUser.uid);
      await updateDoc(docRef, {
        plan: deleteField(),
        profile: deleteField(),
        macros: deleteField(),
        hasPlan: false,
        currentWeek: 1,
        currentDay: 1
      });

      setHasPlan(false);
      setShowOnboardingModal(false);
      navigate('/onboarding');
    } catch (error) {
      console.error("Error resetting onboarding:", error);
      alert("Hubo un error al reiniciar el onboarding.");
    }
  };

  // Steps persistence
  const saveSteps = async (newSteps) => {
    if (!currentUser) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      const stepsRef = doc(db, 'activity', `${currentUser.uid}_${today}`);
      await setDoc(stepsRef, {
        userId: currentUser.uid,
        date: today,
        steps: newSteps,
        lastUpdated: new Date().toISOString()
      }, { merge: true });
    } catch (error) {
      console.error("Error saving steps:", error);
    }
  };

  const handleUpdateSteps = () => {
    const newSteps = dailySteps + 100;
    setDailySteps(newSteps);
    saveSteps(newSteps);
  };

  // Calculate weekly progress
  const calculateWeeklyProgress = () => {
    if (!userData?.plan || !userData?.currentWeek) return 0;
    const currentWeekData = userData.plan[userData.currentWeek - 1];
    if (!currentWeekData) return 0;

    let totalExercises = 0;
    let completedExercises = 0;

    currentWeekData.days.forEach(day => {
      if (!day.isRest && day.exercises) {
        day.exercises.forEach(ex => {
          totalExercises++;
          if (ex.completed) completedExercises++;
        });
      }
    });

    return totalExercises > 0 ? Math.round((completedExercises / totalExercises) * 100) : 0;
  };

  // Motivational message based on progress
  const getMotivationalMessage = () => {
    if (!userData?.profile) return "¡Bienvenido, Titán!";

    const progress = calculateWeeklyProgress();
    const firstName = currentUser?.displayName?.split(' ')[0] || 'Titán';

    if (progress >= 80) return `¡Excelente trabajo, ${firstName}! Estás dominando esta semana 💪`;
    if (progress >= 50) return `¡Sigue así, ${firstName}! Ya llevas más de la mitad 🔥`;
    if (progress >= 20) return `¡Buen comienzo, ${firstName}! Mantén el impulso ⚡`;
    return `¡Hola ${firstName}! Es hora de entrenar hoy 🎯`;
  };

  const dailyTips = [
    "💧 Bebe al menos 2 litros de agua al día para mantener tu cuerpo hidratado",
    "🥗 Las proteínas ayudan a construir y reparar tus músculos después del entrenamiento",
    "😴 Duerme 7-8 horas diarias para una recuperación óptima",
    "🔥 El calentamiento previene lesiones y mejora tu rendimiento",
    "🏃 La constancia es más importante que la intensidad",
    "🥑 Las grasas saludables son esenciales para tu metabolismo"
  ];

  const [currentTip] = useState(() => dailyTips[Math.floor(Math.random() * dailyTips.length)]);

  if (loading) return <div className="text-center text-white mt-20">Cargando perfil...</div>;

  const weeklyProgress = calculateWeeklyProgress();
  const progressData = [
    { name: 'Completado', value: weeklyProgress },
    { name: 'Pendiente', value: 100 - weeklyProgress }
  ];
  const COLORS = ['#10b981', '#374151'];

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      {/* Motivational Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-emerald-600 rounded-2xl p-6 border border-blue-500 shadow-lg">
        <div className="flex items-center gap-3">
          <Award className="w-8 h-8 text-white" />
          <div>
            <h2 className="text-xl font-bold text-white">{getMotivationalMessage()}</h2>
            <p className="text-blue-100 text-sm">Progreso Semanal: {weeklyProgress}% completado</p>
          </div>
        </div>
      </div>

      {/* Header Profile */}
      <div className="glass-card rounded-2xl p-6 md:p-8 border border-gray-700/50 shadow-lg">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative group">
            <img
              src={currentUser?.photoURL || `https://ui-avatars.com/api/?name=${currentUser?.displayName}&background=random`}
              alt="Profile"
              className="w-28 h-28 md:w-32 md:h-32 rounded-full border-4 border-blue-600 shadow-2xl transition transform group-hover:scale-105"
            />
            <button
              title="Cambiar foto de perfil"
              className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-500 p-2.5 rounded-full border-4 border-gray-800 transition group"
            >
              <Camera size={18} className="text-white" />
            </button>
          </div>
          <div className="text-center md:text-left flex-1">
            <h1 className="text-3xl font-bold text-white mb-1">{currentUser?.displayName}</h1>
            <p className="text-gray-400 mb-3">{currentUser?.email}</p>
            <div className="flex items-center flex-wrap justify-center md:justify-start gap-2">
              <span className="px-3 py-1.5 bg-blue-900/50 text-blue-400 text-xs font-bold rounded-full border border-blue-700 flex items-center gap-1">
                <Award size={14} />
                MIEMBRO TITÁN
              </span>
              <span className="px-3 py-1.5 bg-gray-700 text-gray-300 text-xs rounded-full">
                📅 Unido el {new Date(currentUser?.metadata.creationTime).toLocaleDateString('es-ES')}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="px-4 py-2 bg-gray-700 hover:bg-red-900/30 hover:text-red-400 text-gray-300 rounded-lg transition flex items-center gap-2 border border-transparent hover:border-red-900/50 font-medium"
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
          <div className="glass-card rounded-xl p-6 border border-gray-700/50 shadow-lg">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Settings className="text-blue-500" size={24} /> Datos Físicos
              </h2>
              <button
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                className={`text-sm font-bold px-5 py-2 rounded-lg transition shadow-md flex items-center gap-2 ${isEditing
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
              />
              <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-700 hover:border-gray-600 transition group">
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-300">
                    <User className="w-6 h-6 text-orange-400" />
                    Género
                  </label>
                  <Info size={14} className="text-gray-500 group-hover:text-gray-400 transition" title="Tu género biológico" />
                </div>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2.5 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-500 outline-none transition font-medium"
                >
                  <option value="male">👨 Hombre</option>
                  <option value="female">👩 Mujer</option>
                </select>
              </div>
              <div className="md:col-span-2 p-4 bg-gray-900/50 rounded-xl border border-gray-700 hover:border-gray-600 transition group">
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-300">
                    <Activity className="w-6 h-6 text-yellow-400" />
                    Nivel de Actividad
                  </label>
                  <Info size={14} className="text-gray-500 group-hover:text-gray-400 transition" title="Tu nivel de actividad física diaria" />
                </div>
                <select
                  name="activityLevel"
                  value={formData.activityLevel || 'sedentary'}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2.5 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-500 outline-none transition font-medium"
                >
                  <option value="sedentary">🪑 Sedentario (poco o ningún ejercicio)</option>
                  <option value="light">🚶 Ligero (ejercicio 1-3 días/semana)</option>
                  <option value="moderate">🏃 Moderado (ejercicio 3-5 días/semana)</option>
                  <option value="active">💪 Activo (ejercicio 6-7 días/semana)</option>
                  <option value="very_active">🔥 Muy Activo (ejercicio intenso diario)</option>
                </select>
              </div>
            </div>

            {isEditing && (
              <button
                onClick={() => setIsEditing(false)}
                className="w-full mt-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition font-medium"
              >
                Cancelar
              </button>
            )}
          </div>

          {/* Current Plan Card */}
          <div className="glass-card rounded-xl p-6 border border-gray-700/50 shadow-lg">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Target className="text-purple-500" size={24} /> Tu Plan Actual
            </h2>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-orange-900/30 to-red-900/30 rounded-xl border border-orange-800/50">
                <div className="p-3 bg-orange-500/20 rounded-xl">
                  <Flame size={28} className="text-orange-400" />
                </div>
                <div>
                  <p className="text-xs text-orange-300 uppercase tracking-wider font-semibold">Objetivo</p>
                  <p className="font-bold text-white text-lg">
                    {userData?.profile?.goal === 'lose_fat' ? '🔥 Perder Grasa' : '💪 Ganar Músculo'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-emerald-900/30 to-teal-900/30 rounded-xl border border-emerald-800/50">
                <div className="p-3 bg-emerald-500/20 rounded-xl">
                  {userData?.profile?.location === 'home' ? <Home size={28} className="text-emerald-400" /> : <MapPin size={28} className="text-emerald-400" />}
                </div>
                <div>
                  <p className="text-xs text-emerald-300 uppercase tracking-wider font-semibold">Lugar</p>
                  <p className="font-bold text-white text-lg">
                    {userData?.profile?.location === 'home' ? '🏠 Casa' : '🏋️ Gimnasio'}
                  </p>
                </div>
              </div>
            </div>

            {/* Progress Chart */}
            <div className="bg-gray-900/50 rounded-xl p-4 border border-gray-700">
              <h3 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
                <TrendingDown size={16} className="text-blue-400" />
                Progreso de la Semana Actual
              </h3>
              <div className="flex items-center gap-6">
                <div className="w-32 h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={progressData}
                        cx="50%"
                        cy="50%"
                        innerRadius={35}
                        outerRadius={55}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {progressData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1">
                  <p className="text-3xl font-black text-emerald-400 mb-1">{weeklyProgress}%</p>
                  <p className="text-sm text-gray-400">Ejercicios completados esta semana</p>
                  <div className="mt-3 w-full bg-gray-700 rounded-full h-2.5">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-blue-500 h-2.5 rounded-full transition-all duration-500"
                      style={{ width: `${weeklyProgress}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Progress indicator */}
              <div className="p-4 bg-gray-700/30 rounded-xl border border-gray-700/50">
                <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-2">Progreso Semanal</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 bg-gray-600 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${weeklyProgress}%` }}
                    ></div>
                  </div>
                  <span className="text-sm text-white font-bold">{weeklyProgress}%</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid md:grid-cols-2 gap-3 mt-6">
              <button
                onClick={() => setShowResetModal(true)}
                className="py-3 px-4 border border-yellow-800 text-yellow-400 bg-yellow-900/20 rounded-lg hover:bg-yellow-900/30 transition font-medium flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} />
                Reiniciar Progreso
              </button>
              <button
                onClick={() => setShowOnboardingModal(true)}
                className="py-3 px-4 border border-red-800 text-red-400 bg-red-900/20 rounded-lg hover:bg-red-900/30 transition font-medium flex items-center justify-center gap-2"
              >
                <AlertCircle size={18} />
                Reiniciar Onboarding
              </button>
            </div>
          </div>
        </div>

        {/* Right Column - Widgets */}
        <div className="space-y-6">
          {/* Hydration Widget */}
          <div className="bg-gradient-to-br from-blue-900/50 to-cyan-900/50 rounded-xl p-6 border border-blue-800 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Droplets className="text-cyan-400" size={22} />
                Hidratación
              </h3>
            </div>
            <p className="text-sm text-blue-200 mb-4">Meta: 8 vasos de agua (2L)</p>
            <div className="flex gap-2 mb-3 flex-wrap">
              {[...Array(8)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => updateHydration(i + 1)}
                  className={`w-10 h-10 rounded-lg transition ${i < hydrationGlasses
                    ? 'bg-cyan-500 text-white'
                    : 'bg-gray-700 text-gray-500 hover:bg-gray-600'
                    }`}
                >
                  💧
                </button>
              ))}
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2.5">
              <div
                className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2.5 rounded-full transition-all"
                style={{ width: `${(hydrationGlasses / 8) * 100}%` }}
              ></div>
            </div>
            <p className="text-xs text-blue-300 mt-2">{hydrationGlasses}/8 vasos completados</p>
          </div>

          {/* Steps Counter Widget */}
          <div className="bg-gradient-to-br from-purple-900/50 to-pink-900/50 rounded-xl p-6 border border-purple-800 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="text-purple-400" size={22} />
                Pasos de Hoy
              </h3>
            </div>
            <div className="text-center">
              <p className="text-4xl font-black text-purple-400 mb-1">{dailySteps.toLocaleString()}</p>
              <p className="text-sm text-purple-200">de 10,000 pasos</p>
              <div className="mt-3 w-full bg-gray-700 rounded-full h-2.5">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-2.5 rounded-full transition-all"
                  style={{ width: `${Math.min((dailySteps / 10000) * 100, 100)}%` }}
                ></div>
              </div>
              <button
                onClick={handleUpdateSteps}
                className="mt-4 w-full py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition font-medium"
              >
                Actualizar Pasos
              </button>
            </div>
          </div>

          {/* Daily Tip */}
          <div className="bg-gradient-to-br from-emerald-900/50 to-green-900/50 rounded-xl p-6 border border-emerald-800 shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <Lightbulb className="text-yellow-400" size={28} />
              <h3 className="text-lg font-bold text-white">Consejo del Día</h3>
            </div>
            <p className="text-sm text-emerald-100 leading-relaxed">{currentTip}</p>
          </div>
        </div>
      </div>

      {/* Reset Plan Modal */}
      {showResetModal && (
        <ConfirmModal
          title="¿Reiniciar Progreso?"
          message="Esto borrará tu progreso actual de entrenamiento, pero mantendrá tu perfil y configuración. Tendrás que empezar tu plan desde la semana 1."
          confirmText="Sí, Reiniciar Progreso"
          cancelText="Cancelar"
          onConfirm={handleResetPlan}
          onCancel={() => setShowResetModal(false)}
          type="warning"
        />
      )}

      {/* Reset Onboarding Modal */}
      {showOnboardingModal && (
        <ConfirmModal
          title="¿Reiniciar Onboarding?"
          message="Esto borrará TODOS tus datos incluyendo perfil, plan y progreso. Tendrás que configurar todo desde cero. Esta acción no se puede deshacer."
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
function PhysicalDataCard({ icon, label, value, unit, name, onChange, disabled, tooltip, color }) {
  return (
    <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-700 hover:border-gray-600 transition group">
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
          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2.5 text-white text-lg font-bold focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50 disabled:cursor-not-allowed transition"
        />
        <span className="text-gray-400 text-sm font-medium">{unit}</span>
      </div>
    </div>
  );
}

// Confirmation Modal Component
function ConfirmModal({ title, message, confirmText, cancelText, onConfirm, onCancel, type = 'warning' }) {
  const bgColor = type === 'danger' ? 'from-red-900/20 to-red-800/20' : 'from-yellow-900/20 to-orange-800/20';
  const borderColor = type === 'danger' ? 'border-red-700' : 'border-yellow-700';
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
        <p className="text-gray-300 mb-6 leading-relaxed">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className={`flex-1 py-3 ${buttonColor} text-white rounded-lg font-bold transition`}
          >
            {confirmText}
          </button>
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-bold transition"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}