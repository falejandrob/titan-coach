import { describe, it, expect } from 'vitest';
import { calculateMacros, generatePlan } from './planGenerator';

describe('Plan Generator Logic', () => {
  const mockUser = {
    weight: 80,
    height: 180,
    age: 25,
    gender: 'male',
    goal: 'lose_fat',
    activityLevel: 'moderate'
  };

  it('calculates macros correctly for lose_fat', () => {
    const macros = calculateMacros(mockUser);
    expect(macros.calories).toBeGreaterThan(0);
    expect(macros.protein).toBeGreaterThan(0);
    expect(macros.carbs).toBeGreaterThan(0);
    expect(macros.fat).toBeGreaterThan(0);
  });

  it('generates a 10-week plan with the correct structure', () => {
    const { macros, weeks } = generatePlan(mockUser);
    expect(macros).toBeDefined();
    expect(weeks.length).toBe(10);
    
    // Check week 1
    const week1 = weeks[0];
    expect(week1.weekNumber).toBe(1);
    expect(week1.days.length).toBe(7);

    // Check Push A day
    expect(week1.days[0].dayName).toBe('Día 1: Push A');
    expect(week1.days[0].isRest).toBe(false);
    expect(week1.days[0].exercises.length).toBeGreaterThan(0);
    expect(week1.days[0].exercises[0].completed).toBe(false);

    // Check Rest day
    expect(week1.days[2].dayName).toBe('Día 3: Descanso');
    expect(week1.days[2].isRest).toBe(true);
    expect(week1.days[2].exercises.length).toBe(0);
  });
});
