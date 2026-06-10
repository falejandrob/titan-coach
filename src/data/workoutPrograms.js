export const WORKOUT_PROGRAMS = [
  {
    id: 'strength_push_pull_10w',
    name: 'Fuerza Push/Pull (10 Semanas)',
    description: 'Entrenamiento de 4 días a la semana enfocado en empuje y tracción, ideal para ganancia de fuerza e hipertrofia usando máquinas del Fitness Park.',
    totalWeeks: 10,
    daysPerWeek: 4,
    workouts: {
      1: {
        name: 'Push A (Fuerza)',
        description: 'Empuje horizontal, hombros y cuádriceps',
        exercises: [
          { name: 'Press de Pecho Convergente (Máquina)', sets: 3 },
          { name: 'Sentadilla Hack (Máquina Hack)', sets: 3 },
          { name: 'Press de Hombros Convergente (Máquina)', sets: 3 },
          { name: 'Extensión de Cuádriceps (Máquina)', sets: 3 },
          { name: 'Extensión de Tríceps en Polea Alta (Cuerda)', sets: 3 }
        ]
      },
      2: {
        name: 'Pull A (Fuerza)',
        description: 'Tracción vertical, isquiotibiales y bíceps',
        exercises: [
          { name: 'Jalón al Pecho Convergente (Máquina)', sets: 3 },
          { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
          { name: 'Remo Divergente Apoyo Pecho (Máquina)', sets: 3 },
          { name: 'Elevación de Gemelos en Prensa', sets: 3 },
          { name: 'Curl de Bíceps en Banco Predicador (Máquina)', sets: 3 }
        ]
      },
      3: {
        name: 'Push B (Fuerza/Hipertrofia)',
        description: 'Empuje inclinado, prensa y elevaciones',
        exercises: [
          { name: 'Press Inclinado Convergente (Máquina)', sets: 3 },
          { name: 'Prensa de Piernas de Discos', sets: 3 },
          { name: 'Aperturas en Pec Deck (Máquina)', sets: 3 },
          { name: 'Elevaciones Laterales (Máquina/Polea)', sets: 3 },
          { name: 'Press de Tríceps en Máquina (Fondos)', sets: 3 }
        ]
      },
      4: {
        name: 'Pull B (Fuerza/Hipertrofia)',
        description: 'Tracción horizontal, dorsal ancho y hombro posterior',
        exercises: [
          { name: 'Remo Gironda (Polea Baja)', sets: 3 },
          { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
          { name: 'Pull Over en Polea Alta', sets: 3 },
          { name: 'Pájaro en Pec Deck (Hombro Posterior)', sets: 3 },
          { name: 'Curl de Bíceps en Polea Baja', sets: 3 }
        ]
      }
    }
  },
  {
    id: 'push_pull_legs_12w',
    name: 'Push/Pull/Legs (12 Semanas)',
    description: 'Plan de 3 días a la semana. Divide el cuerpo en patrones de empuje, tirón y tren inferior para máxima recuperación y progresión.',
    totalWeeks: 12,
    daysPerWeek: 3,
    workouts: {
      1: {
        name: 'Push Day (Pecho, Hombro, Tríceps)',
        description: 'Máquinas de empuje vertical y horizontal',
        exercises: [
          { name: 'Press de Pecho Convergente (Máquina)', sets: 3 },
          { name: 'Press de Hombros Convergente (Máquina)', sets: 3 },
          { name: 'Aperturas en Pec Deck (Máquina)', sets: 3 },
          { name: 'Extensión de Tríceps en Polea Alta (Cuerda)', sets: 3 }
        ]
      },
      2: {
        name: 'Pull Day (Espalda, Bíceps, Hombro Posterior)',
        description: 'Máquinas de tracción y flexores de codo',
        exercises: [
          { name: 'Jalón al Pecho Convergente (Máquina)', sets: 3 },
          { name: 'Remo Divergente Apoyo Pecho (Máquina)', sets: 3 },
          { name: 'Remo Gironda (Polea Baja)', sets: 3 },
          { name: 'Curl de Bíceps en Banco Predicador (Máquina)', sets: 3 }
        ]
      },
      3: {
        name: 'Legs Day (Piernas y Gemelos)',
        description: 'Máquinas de tren inferior completo',
        exercises: [
          { name: 'Prensa de Piernas de Discos', sets: 3 },
          { name: 'Sentadilla Hack (Máquina Hack)', sets: 3 },
          { name: 'Extensión de Cuádriceps (Máquina)', sets: 3 },
          { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
          { name: 'Elevación de Gemelos en Prensa', sets: 3 }
        ]
      }
    }
  },
  {
    id: 'torso_pierna_8w',
    name: 'Torso/Pierna (8 Semanas)',
    description: 'Entrenamiento de 4 días a la semana que alterna días de tren superior e inferior, ideal para hipertrofia equilibrada.',
    totalWeeks: 8,
    daysPerWeek: 4,
    workouts: {
      1: {
        name: 'Torso A (Empuje/Tracción)',
        description: 'Pecho, espalda y hombros convergentes',
        exercises: [
          { name: 'Press de Pecho Convergente (Máquina)', sets: 3 },
          { name: 'Remo Divergente Apoyo Pecho (Máquina)', sets: 3 },
          { name: 'Press de Hombros Convergente (Máquina)', sets: 3 },
          { name: 'Jalón al Pecho Convergente (Máquina)', sets: 3 },
          { name: 'Extensión de Tríceps en Polea Alta (Cuerda)', sets: 3 }
        ]
      },
      2: {
        name: 'Pierna A (Enfoque Cuádriceps)',
        description: 'Sentadilla hack, extensiones y gemelos',
        exercises: [
          { name: 'Sentadilla Hack (Máquina Hack)', sets: 3 },
          { name: 'Extensión de Cuádriceps (Máquina)', sets: 3 },
          { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
          { name: 'Elevación de Gemelos en Prensa', sets: 3 }
        ]
      },
      3: {
        name: 'Torso B (Tirón/Empuje)',
        description: 'Inclinados, poleas y brazos',
        exercises: [
          { name: 'Press Inclinado Convergente (Máquina)', sets: 3 },
          { name: 'Remo Gironda (Polea Baja)', sets: 3 },
          { name: 'Elevaciones Laterales (Máquina/Polea)', sets: 3 },
          { name: 'Pull Over en Polea Alta', sets: 3 },
          { name: 'Curl de Bíceps en Banco Predicador (Máquina)', sets: 3 }
        ]
      },
      4: {
        name: 'Pierna B (Enfoque Isquiotibiales)',
        description: 'Prensa, curl femoral y gemelos',
        exercises: [
          { name: 'Prensa de Piernas de Discos', sets: 3 },
          { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
          { name: 'Elevación de Gemelos en Prensa', sets: 3 },
          { name: 'Sentadilla Hack (Máquina Hack)', sets: 3 }
        ]
      }
    }
  }
];
export const STRENGTH_PROGRAM = WORKOUT_PROGRAMS[0]; // Backward compatibility
