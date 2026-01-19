
import React from 'react';
import { Country, COUNTRIES } from '../types';

interface CountrySelectorProps {
  selectedCountry: Country;
  onSelect: (country: Country) => void;
  disabled?: boolean;
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({ selectedCountry, onSelect, disabled }) => {
  return (
    <div className="w-full max-w-md mx-auto mb-6">
      <label htmlFor="country" className="block text-sm font-medium text-slate-700 mb-2">
        Select Region / Standard
      </label>
      <div className="relative">
        <select
          id="country"
          value={selectedCountry}
          onChange={(e) => onSelect(e.target.value as Country)}
          disabled={disabled}
          className="block w-full pl-10 pr-10 py-3 text-base border-slate-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-lg shadow-sm bg-white text-slate-900 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 border appearance-none"
        >
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
           <span className="text-lg leading-none">
             {selectedCountry === 'USA' && '🇺🇸'}
             {selectedCountry === 'UK' && '🇬🇧'}
             {selectedCountry === 'Canada' && '🇨🇦'}
             {selectedCountry === 'Australia' && '🇦🇺'}
             {selectedCountry === 'India' && '🇮🇳'}
           </span>
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-700">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      <p className="text-xs text-slate-500 mt-1 ml-1">
        Questions and safety protocols will adapt to {selectedCountry} standards.
      </p>
    </div>
  );
};
