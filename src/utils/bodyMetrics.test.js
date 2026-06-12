import { describe, it, expect } from 'vitest';
import {
  calculateBMR,
  calculateTDEE,
  calculateBMI,
  getBMICategory,
  calculateBodyFatNavy,
  calculateTargetMacros,
  generateProfileMetrics
} from './bodyMetrics';

describe('bodyMetrics utilities', () => {
  it('calculates BMR correctly using Mifflin-St Jeor (Male)', () => {
    // 10 * 80 + 6.25 * 180 - 5 * 25 + 5 = 800 + 1125 - 125 + 5 = 1805
    expect(calculateBMR(80, 180, 25, 'male')).toBe(1805);
  });

  it('calculates BMR correctly using Mifflin-St Jeor (Female)', () => {
    // 10 * 65 + 6.25 * 165 - 5 * 30 - 161 = 650 + 1031.25 - 150 - 161 = 1370.25
    expect(calculateBMR(65, 165, 30, 'female')).toBeCloseTo(1370.25);
  });

  it('calculates TDEE correctly', () => {
    expect(calculateTDEE(1800, 'sedentary')).toBe(2160); // 1800 * 1.2
    expect(calculateTDEE(1800, 'active')).toBe(3105);    // 1800 * 1.725
  });

  it('calculates BMI and category correctly', () => {
    expect(calculateBMI(80, 180)).toBeCloseTo(24.7);
    expect(getBMICategory(24.7).category).toBe('Normal');
    expect(getBMICategory(28).category).toBe('Sobrepeso');
  });

  it('calculates Target Macros for fat loss', () => {
    const macros = calculateTargetMacros(80, 2500, 'lose_fat');
    // Calories: 2500 * 0.8 = 2000
    // Protein: 80 * 2.2 = 176g
    // Fat: 2000 * 0.25 = 500 kcal = 55.5g
    // Carbs: 2000 - (176*4) - 500 = 796 kcal = 199g
    expect(macros.cal).toBe(2000);
    expect(macros.p).toBe(176);
    expect(macros.f).toBe(56);
    expect(macros.c).toBe(199);
  });

  it('generates full profile metrics gracefully with missing optional fields', () => {
    const metrics = generateProfileMetrics({
      weight: 80, height: 180, age: 25, gender: 'male'
    });
    
    expect(metrics.bmr).toBe(1805);
    expect(metrics.tdee).toBe(2166); // 1805 * 1.2
    expect(metrics.bodyFat).toBeNull(); // Missing circumferences
    expect(metrics.macros.cal).toBe(2166); // Maintain
  });
});
