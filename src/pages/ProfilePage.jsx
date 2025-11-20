import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { doc, getDoc, updateDoc, deleteField } from 'firebase/firestore';
import { User, Settings, LogOut, RefreshCw, MapPin, Target, Scale, Ruler, Calendar as CalendarIcon, UserCircle, Activity, TrendingDown, Flame, Droplet, Lightbulb } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { calculateMacros } from '../utils/planGenerator';

export default function ProfilePage() {
  const { currentUser, logout, setHasPlan } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [showResetModal, setShowResetModal] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(0);
  const dailyTip = "Tip: Bebe al menos 2 litros de agua al día para mantenerte hidratado.";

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

      setUserData({ ...userData, profile: newProfile, macros: newMacros });
      setIsEditing(false);
      alert('Perfil y macros actualizados correctamente');
    } catch (error) {
      console.error("Error updating profile:", error);
      alert('Error al actualizar el perfil');
    }
  };

  const handleResetPlan = async () => {
    setShowResetModal(true);
  };

  const confirmResetPlan = async () => {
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
      setShowResetModal(false);
    }
  };

  if (loading) return <div className="text-center text-white mt-20">Cargando perfil...</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      {/* Header Profile */}
      <div className="bg-gray-800 rounded-2xl p-8 border border-gray-700 flex flex-col md:flex-row items-center gap-6 shadow-lg">
        <div className="relative group">
          <img 
            src={currentUser?.photoURL || `https://ui-avatars.com/api/?name=${currentUser?.displayName}&background=random`} 
            alt="Profile" 
            className="w-24 h-24 rounded-full border-4 border-gray-700 shadow-xl transition transform group-hover:scale-105"
          />
          <div className="absolute bottom-0 right-0 bg-emerald-500 p-1.5 rounded-full border-2 border-gray-800">
            <User size={16} className="text-white" />
          </div>
        </div>
        <div className="text-center md:text-left flex-1">
          <h1 className="text-3xl font-bold text-white">{currentUser?.displayName}</h1>
          <p className="text-gray-400">{currentUser?.email}</p>
          <div className="flex items-center justify-center md:justify-start gap-2 mt-3">
            <span className="px-3 py-1 bg-blue-900/50 text-blue-400 text-xs font-semibold rounded-full border border-blue-800">
              MIEMBRO TITÁN
            </span>
            <span className="px-3 py-1 bg-gray-700 text-gray-300 text-xs rounded-full">
              Unido el {new Date(currentUser?.metadata.creationTime).toLocaleDateString()}
            </span>
          </div>
        </div>
        <button 
          onClick={logout}
          className="px-4 py-2 bg-gray-700 hover:bg-red-900/30 hover:text-red-400 text-gray-300 rounded-lg transition flex items-center gap-2 border border-transparent hover:border-red-900/50"
        >
          <LogOut size={18} />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Stats Form */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Settings className="text-blue-500" /> Datos Físicos
            </h2>
            <button 
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              className={`text-sm font-medium px-4 py-1.5 rounded-lg transition shadow-md ${
                isEditing 
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500' 
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {isEditing ? 'Guardar Cambios' : 'Editar'}
            </button>
          </div>

          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <InputGroupWithIcon 
                label="Peso" 
                name="weight" 
                value={formData.weight} 
                onChange={handleInputChange} 
                disabled={!isEditing}
                icon={<Scale size={18} />}
                tooltip="Tu peso actual en kilogramos"
                unit="kg"
              />
              <InputGroupWithIcon 
                label="Altura" 
                name="height" 
                value={formData.height} 
                onChange={handleInputChange} 
                disabled={!isEditing}
                icon={<Ruler size={18} />}
                tooltip="Tu altura en centímetros"
                unit="cm"
              />
            </div>
            <InputGroupWithIcon 
              label="Edad" 
              name="age" 
              value={formData.age} 
              onChange={handleInputChange} 
              disabled={!isEditing}
              icon={<CalendarIcon size={18} />}
              tooltip="Tu edad actual"
            />
            
            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wider font-semibold flex items-center gap-2">
                <UserCircle size={16} />
                Género
              </label>
              <select 
                name="gender" 
                value={formData.gender} 
                onChange={handleInputChange}
                disabled={!isEditing}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-500 outline-none transition"
              >
                <option value="male">Hombre</option>
                <option value="female">Mujer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wider font-semibold flex items-center gap-2">
                <Activity size={16} />
                Nivel de Actividad
              </label>
              <select 
                name="activityLevel" 
                value={formData.activityLevel || 'sedentary'} 
                onChange={handleInputChange}
                disabled={!isEditing}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white disabled:opacity-50 focus:ring-2 focus:ring-blue-500 outline-none transition"
              >
                <option value="sedentary">Sedentario</option>
                <option value="light">Ligero</option>
                <option value="moderate">Moderado</option>
                <option value="active">Activo</option>
                <option value="very_active">Muy Activo</option>
              </select>
            </div>
          </div>
        </div>

        {/* Plan Info & Danger Zone */}
        <div className="space-y-6">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Target className="text-purple-500" /> Tu Plan Actual
            </h2>
            
            {/* Motivational Banner */}
            <div className="mb-4 p-4 bg-gradient-to-r from-blue-600/20 to-emerald-600/20 border border-blue-500/30 rounded-lg">
              <p className="text-emerald-400 font-bold text-sm flex items-center gap-2">
                <Flame size={18} className="text-orange-400" />
                ¡Sigue así, Titán! Estás en camino a {userData?.profile?.goal === 'lose_fat' ? 'perder grasa' : 'ganar músculo'}
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl border border-gray-700/50 hover:bg-gray-700/40 transition">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400">
                    <TrendingDown size={24} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Objetivo</p>
                    <p className="font-bold text-white text-lg">
                      {userData?.profile?.goal === 'lose_fat' ? 'Perder Grasa' : 'Ganar Músculo'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-700/30 rounded-xl border border-gray-700/50 hover:bg-gray-700/40 transition">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/20 rounded-xl text-emerald-400">
                    <MapPin size={24} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Lugar</p>
                    <p className="font-bold text-white text-lg capitalize">
                      {userData?.profile?.location === 'home' ? 'Casa' : 'Gimnasio'}
                    </p>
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
                      style={{ width: '20%' }}
                    ></div>
                  </div>
                  <span className="text-sm text-white font-bold">20%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Widgets */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Droplet className="text-blue-400" />
              Hidratación Diaria
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                {[...Array(8)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setWaterGlasses(i + 1)}
                    className={`p-2 rounded-lg transition ${
                      i < waterGlasses 
                        ? 'bg-blue-500 text-white' 
                        : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                    }`}
                  >
                    <Droplet size={20} />
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400">
                {waterGlasses} / 8 vasos (Objetivo: 2L al día)
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 rounded-xl p-6 border border-indigo-800 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Lightbulb className="text-yellow-400" />
              Tip del Día
            </h3>
            <p className="text-indigo-200 text-sm">
              {dailyTip}
            </p>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-900/10 rounded-xl p-6 border border-red-900/30">
            <h3 className="text-red-400 font-bold mb-2 flex items-center gap-2">
              <RefreshCw size={18} /> Reiniciar Progreso
            </h3>
            <p className="text-red-200/60 text-sm mb-4">
              ¿Quieres cambiar de objetivo o empezar de cero? Esto te llevará de vuelta al cuestionario inicial.
            </p>
            <button 
              onClick={handleResetPlan}
              className="w-full py-3 border border-red-800 text-red-400 rounded-lg hover:bg-red-900/20 transition font-medium flex items-center justify-center gap-2"
            >
              Reiniciar Plan y Onboarding
            </button>
          </div>
        </div>
      </div>
      
      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-700 shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-3">¿Estás seguro?</h3>
            <p className="text-gray-400 mb-6">
              Esto borrará tu plan actual y progreso. Tendrás que configurar un nuevo plan desde cero.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={confirmResetPlan}
                className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg transition font-medium"
              >
                Sí, Reiniciar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InputGroupWithIcon({ label, name, value, onChange, disabled, icon, tooltip, unit }) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wider font-semibold flex items-center gap-2" title={tooltip}>
        {icon}
        {label}
      </label>
      <div className="relative">
        <input
          type="number"
          name={name}
          value={value || ''}
          onChange={onChange}
          disabled={disabled}
          className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50 disabled:cursor-not-allowed transition"
        />
        {unit && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

function InputGroup({ label, name, value, onChange, disabled }) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1 uppercase tracking-wider font-semibold">{label}</label>
      <input
        type="number"
        name={name}
        value={value || ''}
        onChange={onChange}
        disabled={disabled}
        className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2.5 text-white focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50 disabled:cursor-not-allowed transition"
      />
    </div>
  );
}