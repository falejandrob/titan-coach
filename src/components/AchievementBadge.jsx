import React from 'react';
import { Star } from 'lucide-react';

export default function AchievementBadge({ icon, title, description, color, locked = false }) {
  return (
    <div className={`flex items-center gap-3 p-3 bg-gradient-to-r ${color} rounded-lg border ${locked ? 'opacity-40 border-gray-700' : 'border-white/20'
      }`}>
      <div className="text-3xl">{locked ? '🔒' : icon}</div>
      <div className="flex-1">
        <p className="text-white font-bold text-sm">{title}</p>
        <p className="text-white/80 text-xs">{description}</p>
      </div>
      {!locked && <Star className="w-5 h-5 text-yellow-300" />}
    </div>
  );
}
