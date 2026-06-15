export const WORKOUT_PROGRAMS = [
  {
    id: 'strength_push_pull_10w',
    name: 'Fuerza Push/Pull (10 Semanas)',
    description: 'Entrenamiento de 4 días a la semana enfocado en empuje y tracción, ideal para ganancia de fuerza e hipertrofia usando equipamiento de gimnasio.',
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
  },
  {
    id: 'home_beginner_6w',
    name: 'En Casa Principiante (6 Semanas)',
    description: 'Programa básico utilizando peso corporal y mobiliario del hogar. Ideal para comenzar a ponerse en forma desde casa sin equipamiento.',
    totalWeeks: 6,
    daysPerWeek: 3,
    workouts: {
      1: {
        name: 'Día 1: Empuje y Piernas (Fuerza Base)',
        description: 'Enfoque en pecho, hombros, tríceps y piernas',
        exercises: [
          { name: 'Sentadillas con Peso Corporal', sets: 3 },
          { name: 'Flexiones Inclinadas (Apoyo en Silla)', sets: 3 },
          { name: 'Press de Hombros con Botellas/Mancuernas', sets: 3 },
          { name: 'Fondos de Tríceps en Silla', sets: 3 },
          { name: 'Puente de Glúteos (Suelo)', sets: 3 }
        ]
      },
      2: {
        name: 'Día 2: Tracción y Core (Tono Base)',
        description: 'Enfoque en espalda, bíceps y estabilidad',
        exercises: [
          { name: 'Remo Invertido (Bajo Mesa)', sets: 3 },
          { name: 'Supermans (Extensión de Espalda en Suelo)', sets: 3 },
          { name: 'Curl de Bíceps Concentrado con Botellas', sets: 3 },
          { name: 'Elevaciones de Talones de Pie (Gemelos)', sets: 3 }
        ]
      },
      3: {
        name: 'Día 3: Cuerpo Completo (Acondicionamiento)',
        description: 'Entrenamiento general para todo el cuerpo',
        exercises: [
          { name: 'Sentadillas con Peso Corporal', sets: 3 },
          { name: 'Flexiones de Brazo (Suelo)', sets: 3 },
          { name: 'Remo Invertido (Bajo Mesa)', sets: 3 },
          { name: 'Elevaciones Laterales con Botellas/Mancuernas', sets: 3 },
          { name: 'Fondos de Tríceps en Silla', sets: 3 }
        ]
      }
    }
  },
  {
    id: 'home_intermediate_8w',
    name: 'En Casa Intermedio (8 Semanas)',
    description: 'Entrenamiento intermedio con más volumen y variantes de ejercicios corporales. Requiere una silla y botellas pesadas o mochila.',
    totalWeeks: 8,
    daysPerWeek: 3,
    workouts: {
      1: {
        name: 'Día 1: Torso Focus (Hipertrofia)',
        description: 'Ejercicios de empuje y tirón para el tren superior',
        exercises: [
          { name: 'Flexiones de Brazo (Suelo)', sets: 4 },
          { name: 'Remo con Mochila Lastrada', sets: 4 },
          { name: 'Flexiones en Pica (Hombros)', sets: 3 },
          { name: 'Flexiones Diamante (Suelo)', sets: 3 },
          { name: 'Curl de Bíceps con Mochila Lastrada', sets: 3 }
        ]
      },
      2: {
        name: 'Día 2: Tren Inferior (Piernas Fuertes)',
        description: 'Piernas completas utilizando zancadas y variantes unilaterales',
        exercises: [
          { name: 'Sentadilla Búlgara en Silla', sets: 4 },
          { name: 'Zancadas Dinámicas (Suelo)', sets: 4 },
          { name: 'Puente de Glúteos (Suelo)', sets: 4 },
          { name: 'Elevaciones de Talones de Pie (Gemelos)', sets: 4 }
        ]
      },
      3: {
        name: 'Día 3: Cuerpo Completo (Dinámico)',
        description: 'Rutina funcional para quemar grasa y tonificar',
        exercises: [
          { name: 'Sentadilla Búlgara en Silla', sets: 3 },
          { name: 'Flexiones de Brazo (Suelo)', sets: 3 },
          { name: 'Remo con Mochila Lastrada', sets: 3 },
          { name: 'Press de Hombros con Botellas/Mancuernas', sets: 3 },
          { name: 'Fondos de Tríceps en Silla', sets: 3 }
        ]
      }
    }
  },
  {
    id: 'home_advanced_10w',
    name: 'En Casa Avanzado (10 Semanas)',
    description: 'Programa exigente de calistenia y peso corporal. Enfoque en fuerza e hipertrofia avanzada con alta intensidad.',
    totalWeeks: 10,
    daysPerWeek: 4,
    workouts: {
      1: {
        name: 'Día 1: Empuje Intensivo',
        description: 'Pecho, hombros y tríceps con alta intensidad',
        exercises: [
          { name: 'Flexiones Declinadas (Pies Elevados)', sets: 4 },
          { name: 'Flexiones en Pica (Hombros)', sets: 4 },
          { name: 'Flexiones de Brazo (Suelo)', sets: 4 },
          { name: 'Flexiones Diamante (Suelo)', sets: 4 },
          { name: 'Fondos de Tríceps en Silla', sets: 3 }
        ]
      },
      2: {
        name: 'Día 2: Tirón e Hipertrofia de Espalda',
        description: 'Ejercicios intensos de espalda y flexores de codo',
        exercises: [
          { name: 'Dominadas en Barra de Puerta', sets: 4 },
          { name: 'Remo con Mochila Lastrada', sets: 4 },
          { name: 'Dominadas Supinas (Agarre Supino)', sets: 4 },
          { name: 'Supermans (Extensión de Espalda en Suelo)', sets: 3 },
          { name: 'Curl de Bíceps con Mochila Lastrada', sets: 3 }
        ]
      },
      3: {
        name: 'Día 3: Piernas de Acero',
        description: 'Volumen y fuerza unilateral en el tren inferior',
        exercises: [
          { name: 'Sentadilla Búlgara en Silla', sets: 4 },
          { name: 'Zancadas Dinámicas (Suelo)', sets: 4 },
          { name: 'Sentadillas con Peso Corporal', sets: 4 },
          { name: 'Puente de Glúteos (Suelo)', sets: 4 },
          { name: 'Elevaciones de Talones de Pie (Gemelos)', sets: 4 }
        ]
      },
      4: {
        name: 'Día 4: Cuerpo Completo Híbrido',
        description: 'Rutina avanzada combinando calistenia y peso',
        exercises: [
          { name: 'Dominadas en Barra de Puerta', sets: 3 },
          { name: 'Flexiones Declinadas (Pies Elevados)', sets: 3 },
          { name: 'Zancadas Dinámicas (Suelo)', sets: 3 },
          { name: 'Flexiones en Pica (Hombros)', sets: 3 },
          { name: 'Flexiones Diamante (Suelo)', sets: 3 }
        ]
      }
    }
  }
];
export const STRENGTH_PROGRAM = WORKOUT_PROGRAMS[0]; // Backward compatibility
