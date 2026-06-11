import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { WorkoutCalendar } from './WorkoutCalendar';

// Mock queries and auth to satisfy instructions
vi.mock('../../store/queries/userQueries', () => ({
  useUserProfile: () => ({ data: { hasPlan: true }, isLoading: false }),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'test-user-123' }, loading: false }),
}));

describe('WorkoutCalendar Component', () => {
  const mockHistoryData = [
    {
      id: 'h1',
      name: 'Push Day (Pecho, Hombro, Tríceps)',
      timestamp: new Date().toISOString(), // Today
      exercises: [
        {
          name: 'Press de Pecho Convergente (Máquina)',
          sets: [{ weight: '60', reps: '10', completed: true }]
        }
      ]
    }
  ];

  const mockActiveProgram = {
    id: 'push_pull_legs_12w',
    week: 1,
    day: 1,
    trainingDays: [1, 3, 5] // Lu, Mi, Vi
  };

  it('renders month, year, and weekday initials initially', () => {
    render(<WorkoutCalendar historyData={[]} activeProgram={null} />);

    // Get current month name in Spanish
    const monthNames = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const today = new Date();
    const expectedHeader = `${monthNames[today.getMonth()]} ${today.getFullYear()}`;
    expect(screen.getByText(expectedHeader)).toBeInTheDocument();

    // Weekday initials
    const weekdays = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
    weekdays.forEach((day) => {
      expect(screen.getByText(day)).toBeInTheDocument();
    });
  });

  it('navigates to previous and next month when clicking navigation buttons', () => {
    render(<WorkoutCalendar historyData={[]} activeProgram={null} />);

    const monthNames = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    const today = new Date();
    const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevExpectedHeader = `${monthNames[prevMonthDate.getMonth()]} ${prevMonthDate.getFullYear()}`;

    const prevButton = screen.getAllByRole('button')[0]; // First button is left chevron
    fireEvent.click(prevButton);
    expect(screen.getByText(prevExpectedHeader)).toBeInTheDocument();

    const nextButton = screen.getAllByRole('button')[1]; // Second button is right chevron
    fireEvent.click(nextButton); // Back to current month
    fireEvent.click(nextButton); // To next month
    const nextMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const nextExpectedHeader = `${monthNames[nextMonthDate.getMonth()]} ${nextMonthDate.getFullYear()}`;
    expect(screen.getByText(nextExpectedHeader)).toBeInTheDocument();
  });

  it('highlights completed workouts from historyData', () => {
    render(
      <WorkoutCalendar historyData={mockHistoryData} activeProgram={null} />
    );

    const todayDayStr = String(new Date().getDate());
    const dayButtons = screen.getAllByRole('button');
    const todayButton = dayButtons.find(b => b.textContent === todayDayStr && b.className.includes('aspect-square'));
    
    expect(todayButton).toBeInTheDocument();

    // Click on another day to make today unselected (so the dot shows)
    const otherDay = new Date().getDate() === 1 ? '2' : '1';
    const otherButton = dayButtons.find(b => b.textContent === otherDay && b.className.includes('aspect-square'));
    if (otherButton) {
      fireEvent.click(otherButton);
    }

    expect(todayButton).toHaveClass('text-blue-400');
    const dot = todayButton.querySelector('.bg-blue-500');
    expect(dot).toBeInTheDocument();
  });

  it('projects and highlights scheduled workouts from activeProgram', () => {
    render(
      <WorkoutCalendar historyData={[]} activeProgram={mockActiveProgram} />
    );

    const dayButtons = screen.getAllByRole('button').filter(b => b.className.includes('aspect-square'));
    const scheduledButton = dayButtons.find(b => b.className.includes('text-purple-400'));
    expect(scheduledButton).toBeInTheDocument();
    
    const dot = scheduledButton.querySelector('.bg-purple-500');
    expect(dot).toBeInTheDocument();
  });

  it('renders sidebar details based on clicked day type', () => {
    const today = new Date();
    const todayStr = today.getDate();
    
    // 1. Day with no workouts:
    const { rerender } = render(
      <WorkoutCalendar historyData={[]} activeProgram={null} />
    );

    const dayButtons = screen.getAllByRole('button').filter(b => b.className.includes('aspect-square'));
    const day15Button = dayButtons.find(b => b.textContent === '15');
    if (day15Button) {
      fireEvent.click(day15Button);
    }
    expect(screen.getByText('No hay entrenamientos para este día.')).toBeInTheDocument();

    // 2. Completed workout day:
    const todayDateKey = today.toISOString();
    const historyWithToday = [
      {
        id: 'h-today',
        name: 'Completed Push Today',
        timestamp: todayDateKey,
        exercises: [
          {
            name: 'Press de Pecho Convergente (Máquina)',
            sets: [{ weight: '60', reps: '10', completed: true }]
          }
        ]
      }
    ];
    rerender(
      <WorkoutCalendar historyData={historyWithToday} activeProgram={null} />
    );

    const todayButton = dayButtons.find(b => b.textContent === String(todayStr));
    if (todayButton) {
      fireEvent.click(todayButton);
    }

    expect(screen.getByText('Completed Push Today')).toBeInTheDocument();
    expect(screen.getByText('Press de Pecho Convergente (Máquina)')).toBeInTheDocument();
    expect(screen.getByText('S1: 60kg × 10')).toBeInTheDocument();

    // 3. Scheduled workout day:
    const handleLaunch = vi.fn();
    rerender(
      <WorkoutCalendar
        historyData={[]}
        activeProgram={mockActiveProgram}
        onLaunchScheduledWorkout={handleLaunch}
      />
    );

    const scheduledButton = screen.getAllByRole('button')
      .filter(b => b.className.includes('aspect-square'))
      .find(b => b.className.includes('text-purple-400'));

    if (scheduledButton) {
      fireEvent.click(scheduledButton);
      expect(screen.getByText('Programado')).toBeInTheDocument();
      
      const launchBtn = screen.getByRole('button', { name: /Iniciar Entrenamiento/i });
      expect(launchBtn).toBeInTheDocument();
      
      fireEvent.click(launchBtn);
      expect(handleLaunch).toHaveBeenCalledTimes(1);
      expect(handleLaunch).toHaveBeenCalledWith(expect.objectContaining({
        isScheduled: true,
        id: 'push_pull_legs_12w'
      }));
    }
  });
});
