/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCreateUser, useUserProfile } from '../../store/queries/userQueries';
import { useSaveWeightHistory } from '../../store/queries/activityQueries';
import { BentoCard } from '../../components/ui/BentoCard';
import { Button } from '../../components/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { User as UserIcon, Calendar, Scale, Ruler, Activity, Target } from 'lucide-react';
import { generateProfileMetrics } from '../../utils/bodyMetrics';

export default function OnboardingForm() {
  const { currentUser } = useAuth();
  const { data: userProfile, isLoading: profileLoading } = useUserProfile();
  const createUser = useCreateUser();
  const saveWeightHistory = useSaveWeightHistory();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [errors, setErrors] = useState({});
  
  const [formData, setFormData] = useState({
    name: currentUser?.displayName || '',
    age: '',
    gender: 'male',
    weight: '',
    height: '',
    waistCircumference: '',
    hipCircumference: '',
    neckCircumference: '',
    activityLevel: 'sedentary',
    fitnessGoal: 'lose_fat'
  });

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const hasPlan = !!userProfile?.hasPlan;
  if (hasPlan) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateStep = (currentStep) => {
    const newErrors = {};

    if (currentStep === 1) {
      if (!formData.name || formData.name.trim() === '') newErrors.name = 'El nombre es obligatorio';
      const ageNum = Number(formData.age);
      if (!formData.age) newErrors.age = 'La edad es obligatoria';
      else if (isNaN(ageNum) || ageNum < 13 || ageNum > 100) newErrors.age = 'La edad debe estar entre 13 y 100';
    }

    if (currentStep === 2) {
      const weightNum = Number(formData.weight);
      if (!formData.weight) newErrors.weight = 'El peso es obligatorio';
      else if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) newErrors.weight = 'El peso debe estar entre 30 y 300 kg';

      const heightNum = Number(formData.height);
      if (!formData.height) newErrors.height = 'La altura es obligatoria';
      else if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) newErrors.height = 'La altura debe estar entre 100 y 250 cm';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setDirection(1);
      setStep(s => Math.min(4, s + 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setDirection(-1);
    setStep(s => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(step)) return;

    const dataToSave = {
      ...formData,
      age: Number(formData.age),
      weight: Number(formData.weight),
      height: Number(formData.height),
      waistCircumference: formData.waistCircumference ? Number(formData.waistCircumference) : null,
      hipCircumference: formData.hipCircumference ? Number(formData.hipCircumference) : null,
      neckCircumference: formData.neckCircumference ? Number(formData.neckCircumference) : null,
    };
    
    const metrics = generateProfileMetrics(dataToSave);
    dataToSave.macros = metrics.macros;

    const fullUserProfile = {
      profile: dataToSave,
      hasPlan: true
    };

    createUser.mutate({ userId: currentUser.uid, data: fullUserProfile }, {
      onSuccess: () => {
        saveWeightHistory.mutate({ weight: dataToSave.weight }, {
          onSuccess: () => {
            navigate('/dashboard');
          },
          onError: () => {
            navigate('/dashboard');
          }
        });
      }
    });
  };

  const variants = {
    enter: (dir) => ({ x: dir > 0 ? 50 : -50, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir) => ({ x: dir < 0 ? 50 : -50, opacity: 0 })
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-3 sm:p-4 pb-safe">
      <BentoCard className="w-full max-w-lg relative overflow-hidden p-0" hover={false}>
        <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
          <motion.div 
            className="h-full bg-blue-500"
            initial={{ width: 0 }}
            animate={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <div className="p-6 md:p-8">
          <h1 className="text-2xl sm:text-3xl font-black text-white mb-2 tracking-tighter">
            Configura tu <span className="text-blue-500">Perfil</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mb-8">Paso {step} de 4</p>

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <AnimatePresence mode="wait" custom={direction}>
              {step === 1 && (
                <motion.div key="step1" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                      <UserIcon size={16} className="text-blue-500"/> Nombre
                    </label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Tu nombre" className={`w-full bg-white/5 border rounded-xl p-3 sm:p-4 text-white focus:border-blue-500 focus:ring-1 outline-none ${errors.name ? 'border-red-500/50' : 'border-white/10'}`} />
                    {errors.name && <p className="text-red-400 text-xs font-bold mt-1">{errors.name}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                        <Calendar size={16} className="text-blue-500"/> Edad
                      </label>
                      <input type="number" name="age" value={formData.age} onChange={handleChange} required min="13" max="100" placeholder="Ej. 25" className={`w-full bg-white/5 border rounded-xl p-3 sm:p-4 text-white focus:border-blue-500 focus:ring-1 outline-none ${errors.age ? 'border-red-500/50' : 'border-white/10'}`} />
                      {errors.age && <p className="text-red-400 text-xs font-bold mt-1">{errors.age}</p>}
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider">Sexo</label>
                      <select name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl p-3 sm:p-4 text-white focus:border-blue-500 focus:ring-1 outline-none appearance-none font-medium">
                        <option value="male">Hombre</option>
                        <option value="female">Mujer</option>
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="step2" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                        <Scale size={16} className="text-blue-500"/> Peso (kg)
                      </label>
                      <input type="number" name="weight" value={formData.weight} onChange={handleChange} required min="30" max="300" placeholder="0.0" className={`w-full bg-white/5 border rounded-xl p-3 sm:p-4 text-white text-xl sm:text-3xl font-black text-center focus:border-blue-500 outline-none ${errors.weight ? 'border-red-500/50' : 'border-white/10'}`} />
                      {errors.weight && <p className="text-red-400 text-xs font-bold mt-1 text-center">{errors.weight}</p>}
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                        <Ruler size={16} className="text-blue-500"/> Altura (cm)
                      </label>
                      <input type="number" name="height" value={formData.height} onChange={handleChange} required min="100" max="250" placeholder="Ej. 175" className={`w-full bg-white/5 border rounded-xl p-3 sm:p-4 text-white text-xl sm:text-3xl font-black text-center focus:border-blue-500 outline-none ${errors.height ? 'border-red-500/50' : 'border-white/10'}`} />
                      {errors.height && <p className="text-red-400 text-xs font-bold mt-1 text-center">{errors.height}</p>}
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-white/5 space-y-4">
                    <p className="text-xs text-gray-500 font-bold uppercase">Medidas Opcionales (para calcular % grasa)</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cintura (cm)</label>
                        <input type="number" name="waistCircumference" value={formData.waistCircumference} onChange={handleChange} placeholder="Opcional" className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cuello (cm)</label>
                        <input type="number" name="neckCircumference" value={formData.neckCircumference} onChange={handleChange} placeholder="Opcional" className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none" />
                      </div>
                    </div>
                    {formData.gender === 'female' && (
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cadera (cm)</label>
                        <input type="number" name="hipCircumference" value={formData.hipCircumference} onChange={handleChange} placeholder="Opcional" className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-blue-500 outline-none" />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="step3" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 mb-4">
                      <Activity size={16} className="text-blue-500"/> Nivel de Actividad
                    </label>
                    <div className="space-y-2">
                      {[
                        { id: 'sedentary', label: 'Sedentario', desc: 'Trabajo de oficina, poco o ningún ejercicio' },
                        { id: 'light', label: 'Ligero', desc: 'Ejercicio suave 1-3 días por semana' },
                        { id: 'moderate', label: 'Moderado', desc: 'Ejercicio moderado 3-5 días por semana' },
                        { id: 'active', label: 'Activo', desc: 'Ejercicio intenso 6-7 días por semana' },
                        { id: 'athlete', label: 'Atleta', desc: 'Entrenamiento 2x al día o trabajo físico duro' }
                      ].map(act => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => setFormData({...formData, activityLevel: act.id})}
                          className={`w-full text-left p-3 sm:p-4 rounded-xl border transition-all cursor-pointer ${formData.activityLevel === act.id ? 'bg-blue-600/10 border-blue-500 text-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:border-white/20'}`}
                        >
                          <p className="font-bold">{act.label}</p>
                          <p className={`text-[10px] sm:text-xs mt-0.5 ${formData.activityLevel === act.id ? 'text-blue-200' : 'text-gray-500'}`}>{act.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 4 && (
                <motion.div key="step4" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2 }} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2 mb-4">
                      <Target size={16} className="text-blue-500"/> Objetivo Principal
                    </label>
                    <div className="space-y-2">
                      {[
                        { id: 'lose_fat', label: 'Perder Grasa', desc: 'Déficit calórico para reducir % de grasa', icon: '🔥' },
                        { id: 'gain_muscle', label: 'Ganar Músculo', desc: 'Superávit calórico para hipertrofia', icon: '💪' },
                        { id: 'recomp', label: 'Recomposición', desc: 'Mantener peso, cambiar grasa por músculo', icon: '⚖️' },
                        { id: 'maintain', label: 'Mantener', desc: 'Mantener peso y nivel actual de forma', icon: '✅' }
                      ].map(goal => (
                        <button
                          key={goal.id}
                          type="button"
                          onClick={() => setFormData({...formData, fitnessGoal: goal.id})}
                          className={`w-full text-left p-3 sm:p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${formData.fitnessGoal === goal.id ? 'bg-blue-600/10 border-blue-500 text-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:border-white/20'}`}
                        >
                          <span className="text-2xl">{goal.icon}</span>
                          <div>
                            <p className="font-bold">{goal.label}</p>
                            <p className={`text-[10px] sm:text-xs mt-0.5 ${formData.fitnessGoal === goal.id ? 'text-blue-200' : 'text-gray-500'}`}>{goal.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-3 sm:gap-4 pt-6">
              {step > 1 && (
                <Button type="button" variant="secondary" onClick={handleBack} className="w-1/3 text-xs sm:text-sm py-2 sm:py-3">
                  Atrás
                </Button>
              )}
              {step < 4 ? (
                <Button type="button" onClick={handleNext} className="flex-1 text-xs sm:text-sm py-2 sm:py-3">
                  Continuar
                </Button>
              ) : (
                <Button type="submit" isLoading={createUser.isPending} disabled={createUser.isPending} className="flex-1 text-xs sm:text-sm py-2 sm:py-3 cursor-pointer">
                  Comenzar
                </Button>
              )}
            </div>
          </form>
        </div>
      </BentoCard>
    </div>
  );
}
