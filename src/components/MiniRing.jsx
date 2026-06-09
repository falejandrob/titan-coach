import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

export default function MiniRing({ label, current, target, progress, color }) {
  const data = [{ value: progress }, { value: 100 - progress }];
  return (
    <div className="bg-gray-800/50 rounded-2xl p-4 flex items-center gap-3 border border-gray-700/50">
      <div className="relative w-12 h-12">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={14}
              outerRadius={22}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
              stroke="none"
            >
              <Cell fill={color} />
              <Cell fill="#374151" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10px] font-bold text-gray-400">{Math.round(progress)}%</span>
        </div>
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase font-bold">{label}</p>
        <p className="text-sm font-bold text-white">{current}<span className="text-xs text-gray-500">/{target}</span></p>
      </div>
    </div>
  );
}
