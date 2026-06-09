import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCreateUser } from '../../store/queries/userQueries';
import { generatePlan } from './utils/planGenerator';
import { BentoCard } from '../../components/ui/BentoCard';
import { Button } from '../../components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Target, User as UserIcon, Dumbbell } from 'lucide-react';

export default function OnboardingForm() {
  const { currentUser, hasPlan, setHasPlan } = useAuth();
  const createUser = useCreateUser();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  
  const [formData, setFormData] = useState({
    name: currentUser?.displayName || '',
    age: '',
    gender: 'male',
    weight: '',
    height: '',
    goal: 'lose_fat',
    activityLevel: 'sedentary'
  });

  if (hasPlan) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNext = () => setStep(s => Math.min(4, s + 1));
  const handleBack = () => setStep(s => Math.max(1, s - 1));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const dataToSave = {
      ...formData,
      age: Number(formData.age),
      weight: Number(formData.weight),
      height: Number(formData.height)
    };

    const { macros, weeks } = generatePlan(dataToSave);
    
    const fullUserProfile = {
      profile: dataToSave,
      macros,
      plan: weeks,
      currentWeek: 1,
      currentDay: 1,
      hasPlan: true
    };

    createUser.mutate({ userId: currentUser.uid, data: fullUserProfile }, {
      onSuccess: () => {
        setHasPlan(true);
        navigate('/dashboard');
      }
    });
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <BentoCard className="w-full max-w-lg relative overflow-hidden" hover={false}>
        <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
          <motion.div 
            className="h-full bg-blue-500"
            initial={{ width: 0 }}
            animate={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="p-4 md:p-8">
          <h1 className="text-3xl font-black text-white mb-2 tracking-tighter">
            Configura tu <span className="text-blue-500">Plan</span>
          </h1>
          <p className="text-gray-400 mb-8">Paso {step} de 4</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <UserIcon size={16} className="text-blue-500"/> Nombre
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-white uppercase tracking-wider">Edad</label>
                      <input
                        type="number"
                        name="age"
                        value={formData.age}
                        onChange={handleChange}
                        required min="16" max="100"
                        className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-white uppercase tracking-wider">Sexo</label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl p-4 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none appearance-none"
                      >
                        <option value="male">Hombre</option>
                        <option value="female">Mujer</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Activity size={16} className="text-blue-500"/> Peso (kg)
                    </label>
                    <input
                      type="number"
                      name="weight"
                      value={formData.weight}
                      onChange={handleChange}
                      required min="30" max="250"
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white text-3xl font-black text-center focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Activity size={16} className="text-blue-500"/> Altura (cm)
                    </label>
                    <input
                      type="number"
                      name="height"
                      value={formData.height}
                      onChange={handleChange}
                      required min="100" max="250"
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white text-3xl font-black text-center focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-4">
                    <Target size={16} className="text-blue-500"/> Tu Objetivo Principal
                  </label>
                  <div className="grid grid-cols-1 gap-4">
                    <label className={`cursor-pointer p-6 rounded-2xl border-2 transition-all ${formData.goal === 'lose_fat' ? 'border-blue-500 bg-blue-500/10' : 'border-white/10 bg-white/5 hover:border-white/30'}`}>
                      <input type="radio" name="goal" value="lose_fat" checked={formData.goal === 'lose_fat'} onChange={handleChange} className="hidden" />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-lg text-white">Perder Grasa</p>
                          <p className="text-sm text-gray-400">Déficit calórico y rutinas de alta intensidad.</p>
                        </div>
                        <span className="text-2xl">🔥</span>
                      </div>
                    </label>
                    <label className={`cursor-pointer p-6 rounded-2xl border-2 transition-all ${formData.goal === 'gain_muscle' ? 'border-blue-500 bg-blue-500/10' : 'border-white/10 bg-white/5 hover:border-white/30'}`}>
                      <input type="radio" name="goal" value="gain_muscle" checked={formData.goal === 'gain_muscle'} onChange={handleChange} className="hidden" />
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-lg text-white">Ganar Músculo</p>
                          <p className="text-sm text-gray-400">Superávit calórico e hipertrofia.</p>
                        </div>
                        <span className="text-2xl">💪</span>
                      </div>
                    </label>
                  </div>
                </motion.div>
              )}

              {step === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <label className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-4">
                    <Dumbbell size={16} className="text-blue-500"/> Nivel de Actividad Actual
                  </label>
                  <select
                    name="activityLevel"
                    value={formData.activityLevel}
                    onChange={handleChange}
                    className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl p-4 text-white focus:border-blue-500 outline-none appearance-none"
                    size="5"
                  >
                    <option value="sedentary" className="p-3 my-1 rounded-lg">Sedentario (Poco o nada de ejercicio)</option>
                    <option value="light" className="p-3 my-1 rounded-lg">Ligero (1-3 días/sem)</option>
                    <option value="moderate" className="p-3 my-1 rounded-lg">Moderado (3-5 días/sem)</option>
                    <option value="active" className="p-3 my-1 rounded-lg">Activo (6-7 días/sem)</option>
                    <option value="very_active" className="p-3 my-1 rounded-lg">Muy Activo (Entrenamiento doble/trabajo físico)</option>
                  </select>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-4 pt-8">
              {step > 1 && (
                <Button type="button" variant="secondary" onClick={handleBack} className="w-full">
                  Atrás
                </Button>
              )}
              {step < 4 ? (
                <Button type="button" onClick={handleNext} className="w-full">
                  Continuar
                </Button>
              ) : (
                <Button type="submit" isLoading={createUser.isPending} className="w-full">
                  Generar Mi Plan
                </Button>
              )}
            </div>
          </form>
        </div>
      </BentoCard>
    </div>
  );
}
