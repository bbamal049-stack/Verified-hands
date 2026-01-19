
import React from 'react';
import { Trade, SAFETY_REQUIREMENTS } from '../types';

interface SafetyChecklistProps {
  trade: Trade;
  isConfirmed: boolean;
  onConfirmChange: (confirmed: boolean) => void;
}

export const SafetyChecklist: React.FC<SafetyChecklistProps> = ({ trade, isConfirmed, onConfirmChange }) => {
  const requirements = SAFETY_REQUIREMENTS[trade];

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-8 max-w-2xl mx-auto">
      <div className="flex items-start mb-4">
        <div className="p-2 bg-amber-100 rounded-lg text-amber-600 mr-3">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">Safety Compliance Required</h3>
          <p className="text-sm text-slate-600 mt-1">
            Before verifying your skill, we must verify your safety. You must be wearing the following gear for {trade}:
          </p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-amber-100 p-4 mb-4">
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {requirements.map((item, index) => (
            <li key={index} className="flex items-center text-sm font-medium text-slate-700">
              <svg className="w-4 h-4 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <label className="flex items-center p-2 rounded-lg hover:bg-amber-100/50 transition-colors cursor-pointer group">
        <div className="relative flex items-center">
            <input
            type="checkbox"
            checked={isConfirmed}
            onChange={(e) => onConfirmChange(e.target.checked)}
            className="w-5 h-5 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
            />
        </div>
        <span className="ml-3 text-sm font-bold text-slate-800 group-hover:text-slate-900">
          I confirm I am wearing all required safety gear.
        </span>
      </label>
    </div>
  );
};
