export const calculateMacros = (userData) => {
  const { weight, height, age, gender, goal, activityLevel = 'sedentary' } = userData;

  let bmr;
  if (gender === 'male') {
    bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
  } else {
    bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161;
  }

  const activityMultipliers = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  };

  const multiplier = activityMultipliers[activityLevel] || 1.2;
  const tdee = bmr * multiplier;

  let targetCalories, proteinRatio, fatRatio, carbRatio;

  if (goal === 'lose_fat') {
    targetCalories = tdee * 0.80; 
    proteinRatio = 0.40;
    fatRatio = 0.30;
    carbRatio = 0.30;
  } else {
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
};

export const generatePlan = (userData) => {
  const macros = calculateMacros(userData);
  const weeks = [];
  
  const routines = {
    pushA: [
      { name: 'Press Pecho Convergente (Máquina)', sets: 2, reps: '8-10' },
      { name: 'Press Inclinado (Multi)', sets: 2, reps: '8-10' },
      { name: 'Elevaciones Laterales', sets: 2, reps: '10-12' }
    ],
    pullA: [
      { name: 'Jalón al Pecho (Polea)', sets: 2, reps: '8-10' },
      { name: 'Remo Divergente Apoyo Pecho', sets: 2, reps: '8-10' },
      { name: 'Curl Bíceps (Predicador)', sets: 2, reps: '10-12' }
    ],
    pushB: [
      { name: 'Prensa de Piernas/Hack', sets: 2, reps: '10-12' },
      { name: 'Press Hombros Convergente', sets: 2, reps: '8-10' },
      { name: 'Ext. Tríceps (Polea Alta)', sets: 2, reps: '10-12' }
    ],
    pullB: [
      { name: 'Curl Femoral (Tumbado/Sentado)', sets: 2, reps: '10-12' },
      { name: 'Remo Gironda', sets: 2, reps: '8-10' },
      { name: 'Curl Bíceps (Polea Baja)', sets: 2, reps: '10-12' }
    ]
  };

  for (let w = 1; w <= 10; w++) {
    const weekPlan = {
      weekNumber: w,
      days: []
    };

    const schedule = [
      { name: 'Día 1: Push A', routine: routines.pushA },
      { name: 'Día 2: Pull A', routine: routines.pullA },
      { name: 'Día 3: Descanso', routine: null },
      { name: 'Día 4: Push B', routine: routines.pushB },
      { name: 'Día 5: Pull B', routine: routines.pullB },
      { name: 'Día 6: Descanso', routine: null },
      { name: 'Día 7: Descanso', routine: null }
    ];

    schedule.forEach((day) => {
      if (!day.routine) {
        weekPlan.days.push({ dayName: day.name, isRest: true, exercises: [] });
      } else {
        const exercises = day.routine.map(ex => {
          const setsArray = Array.from({ length: ex.sets }, () => ({
            weight: '',
            reps: '',
            completed: false
          }));
          
          return {
            name: ex.name,
            targetSets: ex.sets,
            targetReps: ex.reps,
            completed: false,
            sets: setsArray
          };
        });
        weekPlan.days.push({ dayName: day.name, isRest: false, exercises });
      }
    });

    weeks.push(weekPlan);
  }

  return { macros, weeks };
};
