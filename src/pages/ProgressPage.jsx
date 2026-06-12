import React from 'react';
import { BentoCard } from '../components/ui/BentoCard';
import { TrendingUp, LineChart as ChartIcon, Trophy, Flame } from 'lucide-react';
import { useWeightHistory } from '../store/queries/activityQueries';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function ProgressPage() {
  const { data: weightHistory = [], isLoading } = useWeightHistory();

  const weightChartData = React.useMemo(() => {
    if (!weightHistory || weightHistory.length === 0) return [];
    return weightHistory.map(entry => ({
      date: new Date(entry.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      weight: entry.weight
    }));
  }, [weightHistory]);

  const currentWeight = weightChartData.length > 0 ? weightChartData[weightChartData.length - 1].weight : '--';
  const firstWeight = weightChartData.length > 0 ? weightChartData[0].weight : '--';
  const weightDiff = currentWeight !== '--' && firstWeight !== '--' ? (currentWeight - firstWeight).toFixed(1) : 0;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      <BentoCard className="bg-gradient-to-br from-indigo-950/40 to-black border-indigo-500/20" hover={false}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white mb-2 flex items-center gap-3">
              <ChartIcon className="text-indigo-500 w-8 h-8" />
              Progreso
            </h1>
            <p className="text-sm text-gray-400 font-medium">
              Sigue tu evolución y celebra tus victorias
            </p>
          </div>
        </div>
      </BentoCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <BentoCard hover={false} className="md:col-span-1 space-y-6">
          <h2 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Trophy className="text-yellow-500" size={20} />
            Resumen
          </h2>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center">
              <p className="text-xs text-gray-500 font-bold uppercase mb-1">Peso Inicial</p>
              <p className="text-2xl font-black font-mono text-white">{firstWeight}<span className="text-sm text-gray-500 ml-1">kg</span></p>
            </div>
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center">
              <p className="text-xs text-gray-500 font-bold uppercase mb-1">Peso Actual</p>
              <p className="text-2xl font-black font-mono text-white">{currentWeight}<span className="text-sm text-gray-500 ml-1">kg</span></p>
            </div>
          </div>
          
          <div className={`p-4 rounded-2xl border flex items-center gap-4 ${
            weightDiff < 0 ? 'bg-emerald-950/20 border-emerald-500/20' : 
            weightDiff > 0 ? 'bg-blue-950/20 border-blue-500/20' : 
            'bg-white/[0.02] border-white/5'
          }`}>
            <div className={`p-3 rounded-xl ${
              weightDiff < 0 ? 'bg-emerald-500/20 text-emerald-500' : 
              weightDiff > 0 ? 'bg-blue-500/20 text-blue-500' : 
              'bg-white/10 text-gray-400'
            }`}>
              <Flame size={24} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-gray-400">Variación Total</p>
              <p className={`text-xl font-black font-mono ${
                weightDiff < 0 ? 'text-emerald-500' : 
                weightDiff > 0 ? 'text-blue-500' : 
                'text-white'
              }`}>
                {weightDiff > 0 ? '+' : ''}{weightDiff} kg
              </p>
            </div>
          </div>
        </BentoCard>

        <BentoCard hover={false} className="md:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="text-indigo-500" size={20} />
              Evolución de Peso
            </h2>
          </div>
          
          {isLoading ? (
            <div className="h-64 flex items-center justify-center text-gray-500">Cargando datos...</div>
          ) : weightChartData.length > 0 ? (
            <div className="h-64 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    stroke="#6b7280" 
                    fontSize={12} 
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    domain={['auto', 'auto']} 
                    stroke="#6b7280" 
                    fontSize={12} 
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}kg`}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '0.5rem', color: '#fff' }}
                    itemStyle={{ color: '#6366f1', fontWeight: 'bold' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="#6366f1" 
                    strokeWidth={3}
                    dot={{ fill: '#6366f1', strokeWidth: 2, r: 4, stroke: '#000' }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500 border border-dashed border-white/5 rounded-2xl">
              <TrendingUp className="mx-auto mb-3 text-indigo-500/30 w-10 h-10" />
              <p className="font-bold text-sm">No hay registros de peso.</p>
              <p className="text-xs mt-1">Actualiza tu peso en tu Perfil para ver la evolución.</p>
            </div>
          )}
        </BentoCard>
      </div>
    </div>
  );
}
