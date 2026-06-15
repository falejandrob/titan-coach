import { describe, it, expect } from 'vitest';
import { WORKOUT_PROGRAMS } from './workoutPrograms';
import { FITNESS_PARK_MACHINES } from '../pages/DashboardPage';

// Get flat array/set of all valid exercise names from FITNESS_PARK_MACHINES
const ALL_VALID_EXERCISES = new Set(
  Object.values(FITNESS_PARK_MACHINES).flat()
);

describe('Workout Programs Schema and Database Validation', () => {
  it('should verify that all programs conform to the required schema', () => {
    WORKOUT_PROGRAMS.forEach((program) => {
      // 1. Non-empty id, name, description
      expect(program.id).toBeTypeOf('string');
      expect(program.id.trim()).not.toBe('');
      
      expect(program.name).toBeTypeOf('string');
      expect(program.name.trim()).not.toBe('');
      
      expect(program.description).toBeTypeOf('string');
      expect(program.description.trim()).not.toBe('');
      
      // 2. totalWeeks and daysPerWeek are positive integers
      expect(program.totalWeeks).toBeTypeOf('number');
      expect(program.totalWeeks).toBeGreaterThan(0);
      expect(Number.isInteger(program.totalWeeks)).toBe(true);
      
      expect(program.daysPerWeek).toBeTypeOf('number');
      expect(program.daysPerWeek).toBeGreaterThan(0);
      expect(Number.isInteger(program.daysPerWeek)).toBe(true);
      
      // 3. workouts is a non-empty object
      expect(program.workouts).toBeTypeOf('object');
      expect(program.workouts).not.toBeNull();
      const keys = Object.keys(program.workouts);
      expect(keys.length).toBeGreaterThan(0);
      
      // 4. workouts keys mapping numeric strings/numbers (from 1 up to daysPerWeek)
      // Check that every day from 1 to daysPerWeek exists in workouts
      for (let day = 1; day <= program.daysPerWeek; day++) {
        const workout = program.workouts[day] || program.workouts[String(day)];
        expect(workout).toBeDefined();
        
        // Each workout configuration check
        expect(workout.name).toBeTypeOf('string');
        expect(workout.name.trim()).not.toBe('');
        
        expect(workout.description).toBeTypeOf('string');
        expect(workout.description.trim()).not.toBe('');
        
        expect(Array.isArray(workout.exercises)).toBe(true);
        expect(workout.exercises.length).toBeGreaterThan(0);
        
        workout.exercises.forEach((exercise) => {
          expect(exercise.name).toBeTypeOf('string');
          expect(exercise.name.trim()).not.toBe('');
          
          expect(exercise.sets).toBeTypeOf('number');
          expect(exercise.sets).toBeGreaterThan(0);
          expect(Number.isInteger(exercise.sets)).toBe(true);
        });
      }
    });
  });

  it('should verify the three new home workout programs are properly defined', () => {
    const newProgramIds = ['home_beginner_6w', 'home_intermediate_8w', 'home_advanced_10w'];
    newProgramIds.forEach((id) => {
      const program = WORKOUT_PROGRAMS.find((p) => p.id === id);
      expect(program).toBeDefined();
    });

    // Detailed checks for home_beginner_6w
    const beginner = WORKOUT_PROGRAMS.find((p) => p.id === 'home_beginner_6w');
    expect(beginner.name).toBe('En Casa Principiante (6 Semanas)');
    expect(beginner.totalWeeks).toBe(6);
    expect(beginner.daysPerWeek).toBe(3);

    // Detailed checks for home_intermediate_8w
    const intermediate = WORKOUT_PROGRAMS.find((p) => p.id === 'home_intermediate_8w');
    expect(intermediate.name).toBe('En Casa Intermedio (8 Semanas)');
    expect(intermediate.totalWeeks).toBe(8);
    expect(intermediate.daysPerWeek).toBe(3);

    // Detailed checks for home_advanced_10w
    const advanced = WORKOUT_PROGRAMS.find((p) => p.id === 'home_advanced_10w');
    expect(advanced.name).toBe('En Casa Avanzado (10 Semanas)');
    expect(advanced.totalWeeks).toBe(10);
    expect(advanced.daysPerWeek).toBe(4);
  });

  it('should cross-reference and validate all exercises referenced in programs exist in FITNESS_PARK_MACHINES', () => {
    WORKOUT_PROGRAMS.forEach((program) => {
      Object.values(program.workouts).forEach((workout) => {
        workout.exercises.forEach((exercise) => {
          const exists = ALL_VALID_EXERCISES.has(exercise.name);
          if (!exists) {
            console.error(`Exercise not found: "${exercise.name}" in program "${program.name}"`);
          }
          expect(exists).toBe(true);
        });
      });
    });
  });

  it('should verify that all exercises in home programs are exclusively home-friendly', () => {
    const homeProgramIds = ['home_beginner_6w', 'home_intermediate_8w', 'home_advanced_10w'];
    const gymIndicators = ['máquina', 'polea', 'pec deck', 'prensa', 'hack convergente'];

    homeProgramIds.forEach((id) => {
      const program = WORKOUT_PROGRAMS.find((p) => p.id === id);
      expect(program).toBeDefined();

      Object.values(program.workouts).forEach((workout) => {
        workout.exercises.forEach((exercise) => {
          const lowerName = exercise.name.toLowerCase();
          const hasGymIndicator = gymIndicators.some(indicator => lowerName.includes(indicator));
          
          if (hasGymIndicator) {
            console.error(`Gym exercise found in home program "${program.name}": "${exercise.name}"`);
          }
          expect(hasGymIndicator).toBe(false);
          expect(ALL_VALID_EXERCISES.has(exercise.name)).toBe(true);
        });
      });
    });
  });

  it('should verify daysPerWeek fits the actual number of days in the workouts map for all programs', () => {
    WORKOUT_PROGRAMS.forEach((program) => {
      const workoutDaysCount = Object.keys(program.workouts).length;
      expect(program.daysPerWeek).toBe(workoutDaysCount);
    });
  });

  it('should verify that scheduling any of the home programs yields routines with only home exercises', () => {
    const homeProgramIds = ['home_beginner_6w', 'home_intermediate_8w', 'home_advanced_10w'];
    const gymIndicators = ['máquina', 'polea', 'pec deck', 'prensa', 'hack convergente'];

    homeProgramIds.forEach((id) => {
      const program = WORKOUT_PROGRAMS.find((p) => p.id === id);
      expect(program).toBeDefined();

      for (let day = 1; day <= program.daysPerWeek; day++) {
        const workout = program.workouts[day] || program.workouts[String(day)];
        expect(workout).toBeDefined();
        
        workout.exercises.forEach((exercise) => {
          const lowerName = exercise.name.toLowerCase();
          const hasGymIndicator = gymIndicators.some(indicator => lowerName.includes(indicator));
          expect(hasGymIndicator).toBe(false);
        });
      }
    });
  });

  it('should check that the three new home programs contain exclusively home-friendly exercises', () => {
    const homeProgramIds = ['home_beginner_6w', 'home_intermediate_8w', 'home_advanced_10w'];
    const isHomeFriendly = (name) => {
      const machineKeywords = ['(máquina)', 'polea', 'pec deck', 'prensa', 'hack'];
      return !machineKeywords.some(keyword => name.toLowerCase().includes(keyword));
    };

    homeProgramIds.forEach((id) => {
      const program = WORKOUT_PROGRAMS.find((p) => p.id === id);
      Object.values(program.workouts).forEach((workout) => {
        workout.exercises.forEach((exercise) => {
          expect(isHomeFriendly(exercise.name)).toBe(true);
        });
      });
    });
  });

  it('should verify that selecting any of the home programs schedules routines consisting only of home exercises', () => {
    const homeProgramIds = ['home_beginner_6w', 'home_intermediate_8w', 'home_advanced_10w'];
    const isHomeFriendly = (name) => {
      const machineKeywords = ['(máquina)', 'polea', 'pec deck', 'prensa', 'hack'];
      return !machineKeywords.some(keyword => name.toLowerCase().includes(keyword));
    };

    homeProgramIds.forEach((id) => {
      const programConfig = WORKOUT_PROGRAMS.find((p) => p.id === id);
      expect(programConfig).toBeDefined();

      // Simulate the scheduling logic for the next 60 days
      const activeProgram = {
        id: programConfig.id,
        name: programConfig.name,
        week: 1,
        day: 1,
        trainingDays: [1, 3, 5] // e.g. Mon, Wed, Fri
      };

      const trainingDaysSet = new Set(activeProgram.trainingDays.map(Number));
      let currentW = activeProgram.week;
      let currentD = activeProgram.day;
      const daysPerWeek = programConfig.daysPerWeek;
      const totalWeeks = programConfig.totalWeeks;

      const projectedWorkouts = [];

      for (let offset = 0; offset < 60; offset++) {
        const dayOfWeek = (offset % 7);
        if (trainingDaysSet.has(dayOfWeek)) {
          const workout = programConfig.workouts[currentD];
          if (workout) {
            projectedWorkouts.push({
              name: workout.name,
              exercises: workout.exercises
            });
          }

          currentD += 1;
          if (currentD > daysPerWeek) {
            currentD = 1;
            currentW += 1;
          }

          if (currentW > totalWeeks) {
            break;
          }
        }
      }

      // Assert that all exercises in all projected workouts are home-friendly
      expect(projectedWorkouts.length).toBeGreaterThan(0);
      projectedWorkouts.forEach((proj) => {
        proj.exercises.forEach((exercise) => {
          expect(isHomeFriendly(exercise.name)).toBe(true);
        });
      });
    });
  });
});


