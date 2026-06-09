import React, { useState } from 'react';
import { Info } from 'lucide-react';

export default function MacroCard({ title, value, color, icon, tooltip, bgColor, borderColor }) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className={`bg-gradient-to-br ${bgColor} backdrop-blur-sm p-5 rounded-xl border ${borderColor} shadow-lg relative`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="text-gray-300 text-sm font-medium">{title}</p>
            <button
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="text-gray-500 hover:text-gray-300 transition"
            >
              <Info size={14} />
            </button>
          </div>
          <p className={`text-3xl font-black ${color}`}>{value}</p>
        </div>
        <div className={`p-3 rounded-xl bg-gray-800/50 ${color}`}>
          {React.cloneElement(icon, { size: 28 })}
        </div>
      </div>
      {showTooltip && (
        <div className="absolute top-full left-0 right-0 mt-2 p-3 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-10 text-xs text-gray-300">
          {tooltip}
        </div>
      )}
    </div>
  );
}
