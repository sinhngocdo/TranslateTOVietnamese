
import React from 'react';
import { Language } from '../types';

interface Props {
  value: Language;
  onChange: (lang: Language) => void;
  options: Language[];
  label?: string;
}

export const LanguageSelector: React.FC<Props> = ({ value, onChange, options, label }) => {
  return (
    <div className="flex flex-col gap-1 w-full sm:w-auto">
      {label && <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Language)}
        className="appearance-none bg-white border border-slate-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer hover:bg-slate-50 transition-colors"
      >
        {options.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
    </div>
  );
};
