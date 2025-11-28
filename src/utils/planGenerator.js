/**
 * Calcula los macros y calorías diarios basados en los datos del usuario.
 * @param {Object} userData 
 * @returns {Object} macros { calories, protein, fat, carbs }
 */
export function calculateMacros(userData) {
  const { weight, height, age, gender, goal, activityLevel = 'sedentary' } = userData;

  // 1. Calcular BMR (Mifflin-St Jeor)
  let bmr;
  if (gender === 'male') {
    bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
  } else {
    bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161;
  }

  // 2. Factor de Actividad
  const activityMultipliers = {
    sedentary: 1.2,      // Poco o nada de ejercicio
    light: 1.375,        // Ejercicio ligero (1-3 días/semana)
    moderate: 1.55,      // Ejercicio moderado (3-5 días/semana)
    active: 1.725,       // Ejercicio fuerte (6-7 días/semana)
    very_active: 1.9     // Ejercicio muy fuerte (dos veces al día, entrenamientos duros)
  };

  const multiplier = activityMultipliers[activityLevel] || 1.2;
  const tdee = bmr * multiplier;

  // 3. Ajustar Calorías y Macros según Objetivo
  let targetCalories;
  let proteinRatio, fatRatio, carbRatio;

  if (goal === 'lose_fat') {
    // Déficit moderado (20-25% del TDEE o fijo -500)
    // Usamos un enfoque porcentual para ser más seguros en pesos bajos
    targetCalories = tdee * 0.80; 
    proteinRatio = 0.40; // Alta proteína para saciedad y músculo
    fatRatio = 0.30;
    carbRatio = 0.30;
  } else { // gain_muscle
    // Superávit ligero (+10-15%)
    targetCalories = tdee * 1.10;
    proteinRatio = 0.30;
    fatRatio = 0.25;
    carbRatio = 0.45;
  }

  return {
    calories: Math.round(targetCalories),
    protein: Math.round((targetCalories * proteinRatio) / 4),
    fat: Math.round((targetCalories * fatRatio) / 9),
    carbs: Math.round((targetCalories * carbRatio) / 4)
  };
}

/**
 * Genera un plan de entrenamiento y nutrición personalizado.
 * @param {Object} userData - Datos del usuario.
 * @returns {Object} - Objeto con macros y plan de 10 semanas.
 */
export function generatePlan(userData) {
  const { location, goal } = userData;
  
  const macros = calculateMacros(userData);

  // 3. Generar Rutina de 10 Semanas
  const weeks = [];
  const exercisesDB = {
    home: {
      push: ['Flexiones', 'Pike Pushups', 'Fondos en Silla', 'Flexiones Diamante'],
      pull: ['Remo con Mesa', 'Superman', 'Remo con Mochila', 'Curl de Bíceps con Botellas'],
      legs: ['Sentadillas', 'Zancadas', 'Sentadilla Búlgara', 'Puente de Glúteo'],
      core: ['Plancha', 'Mountain Climbers', 'Leg Raises', 'Russian Twists'],
      cardio: ['Burpees', 'Jumping Jacks', 'High Knees', 'Sombra de Boxeo']
    },
    gym: {
      push: ['Press Banca', 'Press Militar', 'Extensiones de Tríceps', 'Aperturas'],
      pull: ['Jalón al Pecho', 'Remo con Barra', 'Curl de Bíceps', 'Face Pulls'],
      legs: ['Sentadilla con Barra', 'Prensa', 'Peso Muerto Rumano', 'Extensiones de Cuádriceps'],
      core: ['Crunch en Polea', 'Elevación de Piernas', 'Plancha con Peso', 'Woodchoppers'],
      cardio: ['Cinta', 'Elíptica', 'Remo', 'Escaleras']
    }
  };

  const selectedExercises = exercisesDB[location === 'gym' ? 'gym' : 'home'];
  const reps = goal === 'gain_muscle' ? '8-12' : '12-15';
  const sets = 3;

  for (let w = 1; w <= 10; w++) {
    const weekPlan = {
      weekNumber: w,
      days: []
    };

    // Estructura semanal simple: Push/Pull/Legs/FullBody
    const schedule = [
      { name: 'Día 1: Empuje + Pierna', type: ['push', 'legs'] },
      { name: 'Día 2: Descanso Activo', type: ['cardio'] },
      { name: 'Día 3: Tracción + Core', type: ['pull', 'core'] },
      { name: 'Día 4: Descanso', type: [] },
      { name: 'Día 5: Full Body', type: ['push', 'pull', 'legs', 'core'] },
      { name: 'Día 6: Cardio HIIT', type: ['cardio'] },
      { name: 'Día 7: Descanso Total', type: [] }
    ];

    schedule.forEach((day, index) => {
      if (day.type.length === 0) {
        weekPlan.days.push({ dayName: day.name, isRest: true, exercises: [] });
      } else {
        const dayExercises = day.type.map(type => {
          const list = selectedExercises[type];
          // Rotación simple de ejercicios
          const exName = list[(w - 1 + index) % list.length];
          return {
            name: exName,
            sets: sets,
            reps: reps,
            completed: false // Estado inicial
          };
        });
        weekPlan.days.push({ dayName: day.name, isRest: false, exercises: dayExercises });
      }
    });

    weeks.push(weekPlan);
  }

  return { macros, weeks };
}
