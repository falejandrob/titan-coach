import React from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { generatePlan } from '../../utils/planGenerator';

const validationSchema = Yup.object({
  weight: Yup.number().required('El peso es requerido').positive(),
  height: Yup.number().required('La altura es requerida').positive(),
  age: Yup.number().required('La edad es requerida').positive().integer(),
  import React from 'react';
  import { useFormik } from 'formik';
  import * as Yup from 'yup';
  import { useNavigate } from 'react-router-dom';
  import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
  import { db } from '../../services/firebase';
  import { useAuth } from '../../context/AuthContext';
  import { generatePlan } from '../../utils/planGenerator';

  const validationSchema = Yup.object({
    weight: Yup.number().required('El peso es requerido').positive(),
    height: Yup.number().required('La altura es requerida').positive(),
    age: Yup.number().required('La edad es requerida').positive().integer(),
    gender: Yup.string().required('El género es requerido'),
    activityLevel: Yup.string().required('El nivel de actividad es requerido'),
    goal: Yup.string().required('El objetivo es requerido'),
    location: Yup.string().required('El lugar es requerido'),
  });

  export default function OnboardingForm() {
  const { currentUser, setHasPlan } = useAuth();
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: {
      weight: '',
      height: '',
      age: '',
      gender: 'male',
      activityLevel: 'sedentary',
      goal: 'lose_fat',
      location: 'home',
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        // 1. Generar el plan completo
        const { macros, weeks } = generatePlan({
          ...values,
          weight: Number(values.weight),
          height: Number(values.height),
          age: Number(values.age)
        });

        // 2. Guardar en Firestore
        await setDoc(doc(db, 'users', currentUser.uid), {
          profile: {
            ...values,
            weight: Number(values.weight),
            height: Number(values.height),
            age: Number(values.age),
          },
          macros: macros,
          plan: weeks,
          hasPlan: true,
          startDate: new Date().toISOString(),
          currentWeek: 1,
          currentDay: 1,
          createdAt: serverTimestamp(),
        });

        // 3. Actualizar contexto y redirigir
        setHasPlan(true);
        navigate('/dashboard');
      } catch (error) {
        console.error("Error saving profile:", error);
        alert("Hubo un error al guardar tu perfil. Inténtalo de nuevo.");
      }
    },
  });

  return(
    <div className = "min-h-screen bg-gray-900 text-white flex items-center justify-center p-4" >
      <div className="max-w-2xl w-full bg-gray-800 rounded-xl shadow-2xl p-8 border border-gray-700">
        <h2 className="text-3xl font-bold text-center mb-2 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
          Configura tu Plan Titán
        </h2>
        <p className="text-center text-gray-400 mb-8">
          Cuéntanos sobre ti para generar tu plan de 10 semanas.
        </p>

        <form onSubmit={formik.handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Peso */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Peso (kg)</label>
              <input
                type="number"
                name="weight"
                onChange={formik.handleChange}
                value={formik.values.weight}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                placeholder="Ej: 75"
              />
              {formik.touched.weight && formik.errors.weight && (
                <div className="text-red-400 text-xs mt-1">{formik.errors.weight}</div>
              )}
            </div>

            {/* Altura */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Altura (cm)</label>
              <input
                type="number"
                name="height"
                onChange={formik.handleChange}
                value={formik.values.height}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                placeholder="Ej: 175"
              />
              {formik.touched.height && formik.errors.height && (
                <div className="text-red-400 text-xs mt-1">{formik.errors.height}</div>
              )}
            </div>

            {/* Edad */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Edad</label>
              <input
                type="number"
                name="age"
                onChange={formik.handleChange}
                value={formik.values.age}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                placeholder="Ej: 25"
              />
              {formik.touched.age && formik.errors.age && (
                <div className="text-red-400 text-xs mt-1">{formik.errors.age}</div>
              )}
            </div>

            {/* Género */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Género</label>
              <select
                name="gender"
                onChange={formik.handleChange}
                value={formik.values.gender}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              >
                <option value="male">Hombre</option>
                <option value="female">Mujer</option>
                <option value="other">Otro</option>
              </select>
            </div>
          </div>

          {/* Nivel de Actividad */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Nivel de Actividad</label>
            <select
              name="activityLevel"
              onChange={formik.handleChange}
              value={formik.values.activityLevel}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            >
              <option value="sedentary">Sedentario (Poco o nada de ejercicio)</option>
              <option value="light">Ligero (Ejercicio 1-3 días/semana)</option>
              <option value="moderate">Moderado (Ejercicio 3-5 días/semana)</option>
              <option value="active">Activo (Ejercicio 6-7 días/semana)</option>
              <option value="very_active">Muy Activo (Trabajo físico + entreno)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Objetivo */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Objetivo Principal</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => formik.setFieldValue('goal', 'lose_fat')}
                  className={`p-3 rounded-lg border text-sm font-medium transition ${formik.values.goal === 'lose_fat'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    }`}
                >
                  Perder Grasa
                </button>
                <button
                  type="button"
                  onClick={() => formik.setFieldValue('goal', 'gain_muscle')}
                  className={`p-3 rounded-lg border text-sm font-medium transition ${formik.values.goal === 'gain_muscle'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    }`}
                >
                  Ganar Músculo
                </button>
              </div>
            </div>

            {/* Lugar */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Lugar de Entrenamiento</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => formik.setFieldValue('location', 'home')}
                  className={`p-3 rounded-lg border text-sm font-medium transition ${formik.values.location === 'home'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    }`}
                >
                  Casa
                </button>
                <button
                  type="button"
                  onClick={() => formik.setFieldValue('location', 'gym')}
                  className={`p-3 rounded-lg border text-sm font-medium transition ${formik.values.location === 'gym'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    }`}
                >
                  Gimnasio
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="w-full bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white font-bold py-3 px-4 rounded-lg shadow-lg transform transition hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed mt-8"
          >
            {formik.isSubmitting ? 'Generando Plan...' : 'Generar Plan de 10 Semanas'}
          </button>
        </form>
      </div>
    </div >
  );
}