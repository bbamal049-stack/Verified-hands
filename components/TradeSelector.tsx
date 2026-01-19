

import React from 'react';
import { Trade, isDigitalTrade } from '../types';

interface TradeSelectorProps {
  selectedTrade: Trade;
  onSelect: (trade: Trade) => void;
}

export const TradeSelector: React.FC<TradeSelectorProps> = ({ selectedTrade, onSelect }) => {
  const calibrationTrades = [Trade.MOCK_TEST, Trade.PEN_CAPPING];
  const physicalTrades = Object.values(Trade).filter(t => !isDigitalTrade(t) && !calibrationTrades.includes(t));
  const digitalTrades = Object.values(Trade).filter(t => isDigitalTrade(t));

  const renderButton = (trade: Trade) => (
    <button
      key={trade}
      onClick={() => onSelect(trade)}
      className={`
        relative px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 border text-left
        ${selectedTrade === trade 
          ? 'bg-slate-900 text-white border-slate-900 shadow-lg scale-105' 
          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-600'
        }
      `}
    >
      {trade}
      {selectedTrade === trade && (
        <span className="absolute -top-2 -right-2 bg-blue-500 text-white text-[10px] px-2 py-0.5 rounded-full">
          Selected
        </span>
      )}
    </button>
  );

  return (
    <div className="w-full max-w-4xl mx-auto mb-8 animate-fade-in-up">
      <div className="mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center">
          <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
          System Calibration (Start Here)
        </h3>
        <div className="flex flex-wrap gap-3">
          {calibrationTrades.map(renderButton)}
        </div>
      </div>

      <div className="mb-6">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center">
          <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
          Physical Crafts
        </h3>
        <div className="flex flex-wrap gap-3">
          {physicalTrades.map(renderButton)}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center">
          <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
          Digital Skills
        </h3>
        <div className="flex flex-wrap gap-3">
          {digitalTrades.map(renderButton)}
        </div>
      </div>
    </div>
  );
};