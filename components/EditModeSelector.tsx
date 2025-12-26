
import React from 'react';
import { EditMode } from '../types';

interface Props {
  currentMode: EditMode;
  onModeChange: (mode: EditMode) => void;
}

const modes = [
  { id: EditMode.NORMAL, icon: 'fa-magic', label: 'Normal' },
  { id: EditMode.PROFESSIONAL, icon: 'fa-briefcase', label: 'Pro' },
  { id: EditMode.ACADEMIC, icon: 'fa-graduation-cap', label: 'Academic' },
  { id: EditMode.CREATIVE, icon: 'fa-palette', label: 'Creative' },
  { id: EditMode.CONCISE, icon: 'fa-compress-arrows-alt', label: 'Concise' },
  { id: EditMode.FRIENDLY, icon: 'fa-smile', label: 'Friendly' },
];

export const EditModeSelector: React.FC<Props> = ({ currentMode, onModeChange }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {modes.map((mode) => (
        <button
          key={mode.id}
          onClick={() => onModeChange(mode.id)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
            currentMode === mode.id
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
              : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300 hover:text-indigo-600'
          }`}
        >
          <i className={`fas ${mode.icon}`}></i>
          {mode.label}
        </button>
      ))}
    </div>
  );
};
