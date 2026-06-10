/* eslint-disable no-unused-vars */
import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Dumbbell, Calendar, CheckCircle2, Trophy, Clock } from 'lucide-react';
import { BentoCard } from './BentoCard';
import { motion, AnimatePresence } from 'framer-motion';

// Helper to format date as YYYY-MM-DD using local timezone
const getLocalDateString = (dateObjOrStr) => {
  const d = new Date(dateObjOrStr);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function WorkoutCalendar({ historyData }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(getLocalDateString(new Date()));

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Group workouts by YYYY-MM-DD
  const workoutsByDate = useMemo(() => {
    if (!historyData) return {};
    const map = {};
    historyData.forEach((workout) => {
      if (!workout.timestamp) return;
      const dateKey = getLocalDateString(workout.timestamp);
      if (!map[dateKey]) {
        map[dateKey] = [];
      }
      map[dateKey].push(workout);
    });
    return map;
  }, [historyData]);

  // Calendar grid calculations
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sunday, 1 = Monday, etc.
  const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1; // Align to Monday as 0

  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const weekdays = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

  // Days array to render
  const calendarCells = useMemo(() => {
    const cells = [];
    // Placeholders for offset
    for (let i = 0; i < startOffset; i++) {
      cells.push({ type: 'empty', id: `empty-${i}` });
    }
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayWorkouts = workoutsByDate[dateStr] || [];
      cells.push({
        type: 'day',
        day,
        dateStr,
        workouts: dayWorkouts,
        hasWorkout: dayWorkouts.length > 0
      });
    }
    return cells;
  }, [year, month, daysInMonth, startOffset, workoutsByDate]);

  // Selected date workouts
  const selectedWorkouts = workoutsByDate[selectedDateStr] || [];

  const selectedFormattedDate = useMemo(() => {
    if (!selectedDateStr) return '';
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }, [selectedDateStr]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Calendar Grid Bento */}
      <BentoCard className="lg:col-span-2 p-6 bg-black/40 border-white/5 relative" hover={false}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Calendar className="text-blue-500 w-5 h-5" />
            <h3 className="text-lg font-bold text-white">Calendario de Entrenamientos</h3>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handlePrevMonth}
              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-semibold text-white font-mono min-w-[120px] text-center">
              {monthNames[month]} {year}
            </span>
            <button 
              onClick={handleNextMonth}
              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
          {weekdays.map(d => <span key={d}>{d}</span>)}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2">
          {calendarCells.map((cell) => {
            if (cell.type === 'empty') {
              return <div key={cell.id} className="aspect-square" />;
            }

            const isSelected = selectedDateStr === cell.dateStr;
            const isToday = getLocalDateString(new Date()) === cell.dateStr;

            return (
              <button
                key={cell.dateStr}
                onClick={() => setSelectedDateStr(cell.dateStr)}
                className={`aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all border cursor-pointer ${
                  isSelected 
                    ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20 font-bold' 
                    : cell.hasWorkout
                      ? 'bg-blue-900/10 border-blue-500/20 text-blue-400 hover:bg-blue-900/20 hover:border-blue-500/40'
                      : isToday
                        ? 'bg-white/5 border-white/20 text-white hover:bg-white/10'
                        : 'bg-transparent border-transparent text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="text-sm font-bold font-mono">{cell.day}</span>
                {cell.hasWorkout && !isSelected && (
                  <span className="w-1.5 h-1.5 bg-blue-500 rounded-full absolute bottom-1.5" />
                )}
              </button>
            );
          })}
        </div>
      </BentoCard>

      {/* Selected Day Workouts Detail Sidebar */}
      <BentoCard className="p-6 bg-black/40 border-white/5 flex flex-col justify-between" hover={false}>
        <div>
          <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
            <Clock className="text-gray-400 w-5 h-5" />
            Detalle del Día
          </h3>
          <p className="text-xs text-gray-400 capitalize mb-4 font-semibold">{selectedFormattedDate}</p>

          <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
            <AnimatePresence mode="wait">
              {selectedWorkouts.length === 0 ? (
                <motion.div
                  key="no-workouts"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-center py-12 text-gray-500"
                >
                  <Dumbbell className="mx-auto mb-3 text-white/10 w-8 h-8 animate-pulse" />
                  <p className="text-xs">No hay entrenamientos registrados este día.</p>
                </motion.div>
              ) : (
                selectedWorkouts.map((workout, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-white text-sm flex items-center gap-2">
                        <Trophy className="text-yellow-500 w-4 h-4" />
                        {workout.name}
                      </h4>
                      {workout.timestamp && (
                        <span className="text-[10px] font-mono text-gray-500">
                          {new Date(workout.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {workout.exercises?.map((ex, exIdx) => {
                        const completedSets = ex.sets?.filter(s => s.completed) || [];
                        return (
                          <div key={exIdx} className="text-xs border-t border-white/5 pt-2 first:border-t-0 first:pt-0">
                            <p className="font-semibold text-gray-300">{ex.name}</p>
                            <div className="grid grid-cols-3 gap-1 mt-1 font-mono text-[10px] text-gray-400">
                              {completedSets.map((set, sIdx) => (
                                <span key={sIdx} className="bg-white/5 px-1.5 py-0.5 rounded text-center">
                                  S{sIdx+1}: {set.weight}kg × {set.reps}
                                </span>
                              ))}
                              {completedSets.length === 0 && (
                                <span className="text-gray-600 col-span-3">Sin series completadas</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {selectedWorkouts.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-gray-400 font-mono">
            <span>Sesiones: {selectedWorkouts.length}</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-500" />
              Completado
            </span>
          </div>
        )}
      </BentoCard>
    </div>
  );
}
