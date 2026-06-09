import React, { useState } from 'react';
import { CheckCircle, Circle, Dumbbell, Info, Clock, Pause, Play, RotateCcw, Video } from 'lucide-react';

export default function ExerciseCard({ exercise, onToggle, timer, isRunning, onStartTimer, onPauseTimer, onResetTimer, formatTime, disabled }) {
  const [showDetails, setShowDetails] = useState(false);

  const getDifficultyColor = (name) => {
    if (name.toLowerCase().includes('push') || name.toLowerCase().includes('pull')) return 'text-orange-400';
    if (name.toLowerCase().includes('squat') || name.toLowerCase().includes('lunge')) return 'text-red-400';
    return 'text-blue-400';
  };

  return (
    <div className={`rounded-lg border transition-all ${exercise.completed
      ? 'bg-emerald-900/20 border-emerald-800'
      : 'bg-gray-700/50 hover:bg-gray-700 border-gray-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <button
            onClick={disabled ? null : onToggle}
            className={`flex-shrink-0 mt-1 ${disabled ? 'cursor-not-allowed' : ''}`}
          >
            {exercise.completed ? (
              <CheckCircle className="w-6 h-6 text-emerald-500" />
            ) : (
              <Circle className="w-6 h-6 text-gray-500 hover:text-gray-400 transition" />
            )}
          </button>

          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className={`font-bold ${exercise.completed ? 'text-gray-400 line-through' : 'text-white'} ${getDifficultyColor(exercise.name)}`}>
                  {exercise.name}
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell size={14} />
                    {exercise.sets} series × {exercise.reps} reps
                  </span>
                </p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setShowDetails(!showDetails); }}
                className="text-gray-400 hover:text-white transition"
              >
                <Info size={18} />
              </button>
            </div>

            {/* Timer Controls */}
            <div className="flex items-center gap-2 mt-3" onClick={e => e.stopPropagation()}>
              <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-1.5">
                <Clock size={14} className="text-blue-400" />
                <span className="text-white font-mono font-bold text-sm">{formatTime(timer)}</span>
              </div>
              <button
                onClick={isRunning ? onPauseTimer : onStartTimer}
                className="p-1.5 bg-blue-600 hover:bg-blue-500 rounded text-white transition"
                title={isRunning ? "Pausar" : "Iniciar"}
              >
                {isRunning ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                onClick={onResetTimer}
                className="p-1.5 bg-gray-700 hover:bg-gray-600 rounded text-white transition"
                title="Reiniciar"
              >
                <RotateCcw size={16} />
              </button>
              <button
                className="ml-auto p-1.5 bg-purple-600 hover:bg-purple-500 rounded text-white transition"
                title="Ver video"
              >
                <Video size={16} />
              </button>
            </div>

            {/* Exercise Details */}
            {showDetails && (
              <div className="mt-3 p-3 bg-gray-800/50 rounded-lg border border-gray-700 text-sm space-y-2" onClick={e => e.stopPropagation()}>
                <div>
                  <p className="text-gray-400 font-semibold mb-1">Descripción:</p>
                  <p className="text-gray-300">
                    Ejercicio enfocado en {exercise.name.includes('Push') ? 'empuje' : exercise.name.includes('Pull') ? 'jalón' : 'piernas'}.
                    Mantén una buena forma durante todo el movimiento.
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold mb-1">Nivel:</p>
                  <span className="inline-block px-2 py-1 bg-orange-900/30 text-orange-400 rounded text-xs border border-orange-800">
                    Intermedio
                  </span>
                </div>
                <div>
                  <p className="text-gray-400 font-semibold mb-1">Modificaciones:</p>
                  <p className="text-xs text-gray-400">
                    <span className="text-green-400">Principiante:</span> Reduce las repeticiones un 30%
                    <br />
                    <span className="text-red-400">Avanzado:</span> Aumenta las repeticiones o añade peso
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
