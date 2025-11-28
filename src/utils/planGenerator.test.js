import { generatePlan, calculateMacros } from './planGenerator.js';

console.log('Running planGenerator tests...');

const exitProcess = (code) => {
  const nodeProcess = globalThis.process;
  if (nodeProcess && typeof nodeProcess.exit === 'function') {
    nodeProcess.exit(code);
  }
};

let failures = 0;

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    failures++;
  } else {
    console.log(`PASS: ${message}`);
  }
}

try {
  // Test 1: Verify correct exercise selection for Week 1 Day 1 (Index 0 exercises)
  // This verifies the fix for the off-by-one error (bug).
  const userData = {
    weight: 70, height: 175, age: 25, gender: 'male',
    goal: 'lose_fat', location: 'home', activityLevel: 'moderate'
  };
  const plan = generatePlan(userData);
  const w1 = plan.weeks.find(w => w.weekNumber === 1);
  const d1 = w1.days[0]; // Day 1: Empuje + Pierna

  // Exercises for home.push: ['Flexiones', 'Pike Pushups', ...]
  // Expected: 'Flexiones' (index 0)
  const firstPushExercise = d1.exercises[0].name;
  assert(firstPushExercise === 'Flexiones', `Week 1 Day 1 first exercise should be 'Flexiones', got '${firstPushExercise}'`);

  // Exercises for home.legs: ['Sentadillas', 'Zancadas', ...]
  // Expected: 'Sentadillas' (index 0)
  const firstLegsExercise = d1.exercises[1].name;
  assert(firstLegsExercise === 'Sentadillas', `Week 1 Day 1 second exercise should be 'Sentadillas', got '${firstLegsExercise}'`);


  // Test 2: Verify rotation (Week 2 Day 1 should select index 1 exercises)
  const w2 = plan.weeks.find(w => w.weekNumber === 2);
  const d1_w2 = w2.days[0];
  const firstPushWeek2 = d1_w2.exercises[0].name;
  // Expected: 'Pike Pushups' (index 1)
  assert(firstPushWeek2 === 'Pike Pushups', `Week 2 Day 1 first exercise should be 'Pike Pushups', got '${firstPushWeek2}'`);


  // Test 3: Verify macros calculation
  const macros = calculateMacros(userData);
  // BMR (Mifflin-St Jeor): 10*70 + 6.25*175 - 5*25 + 5 = 1673.75
  // TDEE (Moderate): 1673.75 * 1.55 = 2594.3125
  // Goal (lose_fat): TDEE * 0.80 = 2075.45
  // Calories rounded: 2075 or 2076
  assert(Math.abs(macros.calories - 2075) <= 1, `Macros calculation expected ~2075, got ${macros.calories}`);


  // Test 4: Verify Gym Plan
  const gymData = { ...userData, location: 'gym' };
  const gymPlan = generatePlan(gymData);
  const gymW1 = gymPlan.weeks.find(w => w.weekNumber === 1);
  const gymD1 = gymW1.days[0];
  const gymPush = gymD1.exercises[0].name;
  // gym.push: ['Press Banca', ...]
  assert(gymPush === 'Press Banca', `Gym Week 1 Day 1 should be 'Press Banca', got '${gymPush}'`);

} catch (error) {
  console.error('Test execution error:', error);
  failures++;
}

if (failures === 0) {
  console.log('All tests passed.');
  exitProcess(0);
} else {
  console.error(`${failures} tests failed.`);
  exitProcess(1);
}
