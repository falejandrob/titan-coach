export function generatePlan(userProfile) {
  const { goal, location } = userProfile;
  const weeks = [];

  // Configuración base según objetivo
  const reps = goal === 'gain_muscle' ? '8-12' : '15-20';
  const sets = 3;
  const rest = goal === 'gain_muscle' ? '90s' : '45s';

  // Base de datos de ejercicios simple
  const exercisesDB = {
    home: {
      push: ['Flexiones', 'Fondos en silla', 'Pike Pushups', 'Flexiones Diamante'],
      pull: ['Remo con mesa/puerta', 'Superman', 'Dominadas (si hay barra)', 'Remo con mochila'],
      legs: ['Sentadillas', 'Zancadas', 'Sentadilla Búlgara', 'Puente de Glúteo'],
      core: ['Plancha', 'Mountain Climbers', 'Leg Raises', 'Russian Twists'],
      cardio: ['Burpees', 'Jumping Jacks', 'Saltar la cuerda', 'High Knees']
    },
    gym: {
      push: ['Press Banca', 'Press Militar', 'Extensiones de Tríceps', 'Aperturas con Mancuernas'],
      pull: ['Jalón al Pecho', 'Remo con Barra', 'Curl de Bíceps', 'Face Pulls'],
      legs: ['Sentadilla con Barra', 'Prensa de Piernas', 'Peso Muerto Rumano', 'Extensiones de Cuádriceps'],
      core: ['Crunch en Polea', 'Elevación de Piernas', 'Plancha con Peso', 'Woodchoppers'],
      cardio: ['Cinta', 'Elíptica', 'Remo', 'Escaleras']
    }
  };

  const selectedExercises = exercisesDB[location === 'gym' ? 'gym' : 'home'];

  // Generar 10 semanas
  for (let w = 1; w <= 10; w++) {
    const weekPlan = {
      weekNumber: w,
      days: []
    };

    // Estructura de la semana (Ejemplo: Lunes, Miércoles, Viernes)
    // Progresión simple: Aumentar volumen o intensidad cada 2 semanas
    // const intensityModifier = Math.floor((w - 1) / 2); // Reserved for future use
    
    const daysStructure = [
      { name: 'Día 1: Empuje + Pierna', focus: ['push', 'legs'] },
      { name: 'Día 2: Descanso Activo', focus: ['cardio'] },
      { name: 'Día 3: Tracción + Core', focus: ['pull', 'core'] },
      { name: 'Día 4: Descanso', focus: [] },
      { name: 'Día 5: Full Body', focus: ['push', 'pull', 'legs', 'core'] },
      { name: 'Día 6: Cardio / HIIT', focus: ['cardio'] },
      { name: 'Día 7: Descanso Total', focus: [] }
    ];

    daysStructure.forEach((dayStruct, index) => {
      if (dayStruct.focus.length === 0) {
        weekPlan.days.push({
          dayName: dayStruct.name,
          isRest: true,
          exercises: []
        });
        return;
      }

      const dayExercises = dayStruct.focus.flatMap(type => {
        // Seleccionar 1-2 ejercicios por tipo
        const typeExercises = selectedExercises[type];
        // Rotar ejercicios basado en la semana para variedad
        const exIndex = (w + index) % typeExercises.length;
        return [{
          name: typeExercises[exIndex],
          sets: sets,
          reps: reps,
          rest: rest,
          notes: w > 1 ? `Intenta aumentar peso/dificultad` : 'Enfócate en la técnica'
        }];
      });

      weekPlan.days.push({
        dayName: dayStruct.name,
        isRest: false,
        exercises: dayExercises
      });
    });

    weeks.push(weekPlan);
  }

  return weeks;
}
