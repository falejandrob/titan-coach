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
});
