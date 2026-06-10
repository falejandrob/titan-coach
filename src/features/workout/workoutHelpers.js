/**
 * Helper to pre-fill sets for a new exercise based on the user's history,
 * applying progressive overload if all sets in the last session were completed.
 * 
 * @param {string} exerciseName - Name of the exercise
 * @param {number} defaultSetCount - Default number of sets to generate if no history is found
 * @param {Array} history - Workout history array from Firestore
 * @returns {Array} Array of sets with suggested weight and reps
 */
export const prefillExerciseSets = (exerciseName, defaultSetCount = 3, history) => {
  if (!history || history.length === 0) {
    return Array.from({ length: defaultSetCount }, () => ({
      weight: '',
      reps: '',
      completed: false
    }));
  }

  // Find the most recent workout containing this exercise
  let lastEx = null;
  for (const workout of history) {
    const found = workout.exercises?.find(
      (e) => e.name.toLowerCase() === exerciseName.toLowerCase()
    );
    if (found && found.sets && found.sets.length > 0) {
      lastEx = found;
      break;
    }
  }

  if (!lastEx) {
    return Array.from({ length: defaultSetCount }, () => ({
      weight: '',
      reps: '',
      completed: false
    }));
  }

  const sets = lastEx.sets;

  // An exercise is successfully completed if there is at least one set,
  // and ALL sets were marked completed with valid positive numbers.
  const allCompleted =
    sets.length > 0 &&
    sets.every((s) => s.completed && Number(s.weight) > 0 && Number(s.reps) > 0);

  return sets.map((s) => {
    const prevWeight = Number(s.weight) || 0;
    // Apply progressive overload (+2.5kg) if all sets were completed
    const newWeight = allCompleted ? prevWeight + 2.5 : prevWeight;
    return {
      weight: prevWeight > 0 ? String(newWeight) : '',
      reps: s.reps ? String(s.reps) : '',
      completed: false // New sets always start as incomplete
    };
  });
};
