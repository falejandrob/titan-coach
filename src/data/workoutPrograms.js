export const STRENGTH_PROGRAM = {
  id: 'strength_push_pull_10w',
  name: 'Fuerza Push/Pull (10 Semanas)',
  description: 'Rutina híbrida de fuerza y desarrollo muscular enfocado en las máquinas de Fitness Park con progresión de cargas automática.',
  totalWeeks: 10,
  daysPerWeek: 4,
  workouts: {
    1: {
      name: 'Push A (Fuerza)',
      description: 'Enfoque empuje horizontal, hombros y cuádriceps',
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
      description: 'Enfoque tracción vertical, isquiotibiales y bíceps',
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
      description: 'Enfoque empuje inclinado, prensa y elevaciones',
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
      description: 'Enfoque tracción horizontal, dorsal ancho y hombro posterior',
      exercises: [
        { name: 'Remo Gironda (Polea Baja)', sets: 3 },
        { name: 'Curl Femoral Tumbado/Sentado (Máquina)', sets: 3 },
        { name: 'Pull Over en Polea Alta', sets: 3 },
        { name: 'Pájaro en Pec Deck (Hombro Posterior)', sets: 3 },
        { name: 'Curl de Bíceps en Polea Baja', sets: 3 }
      ]
    }
  }
};
