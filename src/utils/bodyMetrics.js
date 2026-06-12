export const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9
};

export const GOAL_MULTIPLIERS = {
  lose_fat: 0.8,
  maintain: 1.0,
  gain_muscle: 1.15,
  recomp: 1.0
};

export const calculateBMR = (weight, height, age, gender) => {
  if (!weight || !height || !age || !gender) return 0;
  // Mifflin-St Jeor
  const base = (10 * weight) + (6.25 * height) - (5 * age);
  return gender === 'male' ? base + 5 : base - 161;
};

export const calculateTDEE = (bmr, activityLevel) => {
  const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] || ACTIVITY_MULTIPLIERS.sedentary;
  return Math.round(bmr * multiplier);
};

export const calculateBMI = (weight, height) => {
  if (!weight || !height) return 0;
  const heightInMeters = height / 100;
  return Number((weight / (heightInMeters * heightInMeters)).toFixed(1));
};

export const getBMICategory = (bmi) => {
  if (bmi < 18.5) return { category: 'Bajo peso', color: 'text-blue-400' };
  if (bmi < 25) return { category: 'Normal', color: 'text-emerald-400' };
  if (bmi < 30) return { category: 'Sobrepeso', color: 'text-orange-400' };
  return { category: 'Obesidad', color: 'text-red-400' };
};

export const calculateWHR = (waist, hip) => {
  if (!waist || !hip) return null;
  return Number((waist / hip).toFixed(2));
};

export const getWHRRisk = (whr, gender) => {
  if (!whr || !gender) return null;
  if (gender === 'male') {
    return whr > 0.90 ? 'Riesgo Alto' : 'Riesgo Bajo';
  } else {
    return whr > 0.85 ? 'Riesgo Alto' : 'Riesgo Bajo';
  }
};

export const calculateBodyFatNavy = (waist, neck, height, hip, gender) => {
  if (!waist || !neck || !height || !gender) return null;
  
  if (gender === 'male') {
    const bf = 86.010 * Math.log10(waist - neck) - 70.041 * Math.log10(height) + 36.76;
    if(isNaN(bf)) return null;
    return Number(Math.max(2, Math.min(60, bf)).toFixed(1));
  } else {
    if (!hip) return null;
    const bf = 163.205 * Math.log10(waist + hip - neck) - 97.684 * Math.log10(height) - 78.387;
    if(isNaN(bf)) return null;
    return Number(Math.max(10, Math.min(60, bf)).toFixed(1));
  }
};

export const getBodyFatCategory = (bf, gender) => {
  if (!bf || !gender) return null;
  if (gender === 'male') {
    if (bf < 6) return 'Esencial';
    if (bf < 14) return 'Atleta';
    if (bf < 18) return 'Fitness';
    if (bf < 25) return 'Aceptable';
    return 'Obeso';
  } else {
    if (bf < 14) return 'Esencial';
    if (bf < 21) return 'Atleta';
    if (bf < 25) return 'Fitness';
    if (bf < 32) return 'Aceptable';
    return 'Obeso';
  }
};

export const calculateTargetMacros = (weight, tdee, goal) => {
  if (!weight || !tdee) return { cal: 2000, p: 150, c: 220, f: 65 };
  
  const calGoal = goal || 'maintain';
  const calMultiplier = GOAL_MULTIPLIERS[calGoal] || 1.0;
  const targetCalories = Math.round(tdee * calMultiplier);

  let proteinGrams, fatPercentage;

  switch (calGoal) {
    case 'lose_fat':
      proteinGrams = weight * 2.2;
      fatPercentage = 0.25;
      break;
    case 'gain_muscle':
      proteinGrams = weight * 2.0;
      fatPercentage = 0.25;
      break;
    case 'recomp':
      proteinGrams = weight * 2.2;
      fatPercentage = 0.25;
      break;
    case 'maintain':
    default:
      proteinGrams = weight * 1.8;
      fatPercentage = 0.30;
      break;
  }

  const fatCalories = targetCalories * fatPercentage;
  const fatGrams = fatCalories / 9;
  const proteinCalories = proteinGrams * 4;
  
  const remainingCalories = targetCalories - fatCalories - proteinCalories;
  const carbGrams = remainingCalories > 0 ? remainingCalories / 4 : 0;

  return {
    cal: targetCalories,
    p: Math.round(proteinGrams),
    c: Math.round(carbGrams),
    f: Math.round(fatGrams)
  };
};

export const generateProfileMetrics = (profile) => {
  const { weight, height, age, gender, waistCircumference, hipCircumference, neckCircumference, activityLevel, fitnessGoal } = profile;
  
  const bmr = calculateBMR(weight, height, age, gender);
  const tdee = calculateTDEE(bmr, activityLevel || 'sedentary');
  const bmi = calculateBMI(weight, height);
  const whr = calculateWHR(waistCircumference, hipCircumference);
  const bf = calculateBodyFatNavy(waistCircumference, neckCircumference, height, hipCircumference, gender);
  const macros = calculateTargetMacros(weight, tdee, fitnessGoal || 'maintain');

  return {
    bmr: Math.round(bmr),
    tdee,
    bmi,
    whr,
    bodyFat: bf,
    macros
  };
};
