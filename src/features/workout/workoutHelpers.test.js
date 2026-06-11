import { describe, it, expect } from 'vitest';
import { prefillExerciseSets } from './workoutHelpers';

describe('prefillExerciseSets (Progressive Overload Logic)', () => {
  const defaultSets = 3;

  it('should return default empty sets if history is empty', () => {
    const result = prefillExerciseSets('Press de Pecho Convergente (Máquina)', defaultSets, []);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ weight: '', reps: '', completed: false });
  });

  it('should return default empty sets if exercise is not in history', () => {
    const history = [
      {
        name: 'Pull Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Jalón al Pecho Convergente (Máquina)',
            sets: [{ weight: '50', reps: '10', completed: true }]
          }
        ]
      }
    ];
    const result = prefillExerciseSets('Press de Pecho Convergente (Máquina)', defaultSets, history);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ weight: '', reps: '', completed: false });
  });

  it('should apply progressive overload (+2.5kg) if all sets were completed', () => {
    const history = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho Convergente (Máquina)',
            sets: [
              { weight: '60', reps: '10', completed: true },
              { weight: '60', reps: '8', completed: true }
            ]
          }
        ]
      }
    ];
    const result = prefillExerciseSets('Press de Pecho Convergente (Máquina)', defaultSets, history);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ weight: '62.5', reps: '10', completed: false });
    expect(result[1]).toEqual({ weight: '62.5', reps: '8', completed: false });
  });

  it('should retain the same weight (no +2.5kg) if at least one set was NOT completed', () => {
    const history = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho Convergente (Máquina)',
            sets: [
              { weight: '60', reps: '10', completed: true },
              { weight: '60', reps: '8', completed: false } // Left incomplete
            ]
          }
        ]
      }
    ];
    const result = prefillExerciseSets('Press de Pecho Convergente (Máquina)', defaultSets, history);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ weight: '60', reps: '10', completed: false });
    expect(result[1]).toEqual({ weight: '60', reps: '8', completed: false });
  });

  it('should match exercise case-insensitively', () => {
    const history = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'push day',
            sets: [{ weight: '60', reps: '10', completed: true }]
          }
        ]
      }
    ];
    const result = prefillExerciseSets('Push Day', defaultSets, history);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ weight: '62.5', reps: '10', completed: false });
  });

  it('should use custom defaultSetCount when exercise is missing or history is empty', () => {
    const resultEmpty = prefillExerciseSets('Press de Pecho', 5, []);
    expect(resultEmpty).toHaveLength(5);
    expect(resultEmpty[0]).toEqual({ weight: '', reps: '', completed: false });

    const history = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Sentadilla',
            sets: [{ weight: '60', reps: '10', completed: true }]
          }
        ]
      }
    ];
    const resultMissing = prefillExerciseSets('Press de Pecho', 5, history);
    expect(resultMissing).toHaveLength(5);
    expect(resultMissing[0]).toEqual({ weight: '', reps: '', completed: false });
  });

  it('should skip exercise with empty sets or null sets and fallback to empty default sets', () => {
    const history = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho',
            sets: []
          }
        ]
      }
    ];
    const resultEmptySets = prefillExerciseSets('Press de Pecho', defaultSets, history);
    expect(resultEmptySets).toHaveLength(defaultSets);
    expect(resultEmptySets[0]).toEqual({ weight: '', reps: '', completed: false });

    const historyNull = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho',
            sets: null
          }
        ]
      }
    ];
    const resultNullSets = prefillExerciseSets('Press de Pecho', defaultSets, historyNull);
    expect(resultNullSets).toHaveLength(defaultSets);
    expect(resultNullSets[0]).toEqual({ weight: '', reps: '', completed: false });
  });

  it('should retrieve sets from the most recent entry when multiple matches exist', () => {
    const history = [
      {
        name: 'Push Day 2',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho',
            sets: [{ weight: '70', reps: '8', completed: true }]
          }
        ]
      },
      {
        name: 'Push Day 1',
        timestamp: '2026-06-08T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho',
            sets: [{ weight: '60', reps: '10', completed: true }]
          }
        ]
      }
    ];
    const result = prefillExerciseSets('Press de Pecho', defaultSets, history);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ weight: '72.5', reps: '8', completed: false });
  });

  it('should handle invalid or malformed set metrics safely without generating NaN', () => {
    const history = [
      {
        name: 'Push Day',
        timestamp: '2026-06-10T10:00:00.000Z',
        exercises: [
          {
            name: 'Press de Pecho',
            sets: [
              { weight: 'abc', reps: '', completed: true },
              { weight: '', reps: 'xyz', completed: false }
            ]
          }
        ]
      }
    ];
    const result = prefillExerciseSets('Press de Pecho', defaultSets, history);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ weight: '', reps: '', completed: false });
    expect(result[1]).toEqual({ weight: '', reps: 'xyz', completed: false });
  });
});

