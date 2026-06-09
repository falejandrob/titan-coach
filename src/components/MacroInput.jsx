import React from 'react';

export default function MacroInput({ label, name, value, onChange, color, borderColor, bg }) {
  return (
    <div className={`p-3 rounded-xl border ${borderColor} ${bg}`}>
      <label className={`block text-xs font-bold ${color} mb-1 uppercase`}>{label}</label>
      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        className={`w-full bg-transparent border-none text-white font-bold text-lg p-0 focus:ring-0 text-center`}
      />
    </div>
  );
}
