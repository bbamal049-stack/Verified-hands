
import React, { useEffect, useState } from 'react';
import { debugService, LogEntry } from '../services/debugService';

export const DebugConsole: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    return debugService.subscribe(setLogs);
  }, []);

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 bg-slate-900 text-white p-3 rounded-full shadow-lg hover:bg-slate-800 z-50 text-xs font-mono border border-slate-700"
      >
        Show Truth Monitor
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 w-96 h-96 bg-slate-900/95 backdrop-blur-md text-slate-200 rounded-xl shadow-2xl border border-slate-700 flex flex-col z-50 font-mono text-xs overflow-hidden">
      <div className="flex justify-between items-center p-3 border-b border-slate-700 bg-slate-950">
        <h3 className="font-bold text-green-400 flex items-center">
          <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
          Truth Monitor (Live)
        </h3>
        <div className="flex space-x-2">
           <button onClick={() => setLogs([])} className="hover:text-white text-slate-500">Clear</button>
           <button onClick={() => setIsOpen(false)} className="hover:text-white text-slate-500">Hide</button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {logs.length === 0 && (
          <div className="text-slate-600 text-center mt-10 italic">Waiting for API activity...</div>
        )}
        {logs.map(log => (
          <div key={log.id} className="border-l-2 border-slate-700 pl-2">
            <div className="flex items-center justify-between mb-1 opacity-50">
               <span>{log.timestamp.toLocaleTimeString()}</span>
               <span className={`
                 uppercase font-bold text-[10px] px-1 rounded 
                 ${log.type === 'error' ? 'bg-red-900 text-red-200' : ''}
                 ${log.type === 'success' ? 'bg-green-900 text-green-200' : ''}
                 ${log.type === 'request' ? 'bg-blue-900 text-blue-200' : ''}
               `}>{log.type}</span>
            </div>
            <p className={`font-bold mb-1 ${log.type === 'error' ? 'text-red-400' : 'text-slate-200'}`}>
              {log.message}
            </p>
            {log.data && (
              <pre className="bg-black/50 p-2 rounded overflow-x-auto text-[10px] text-slate-400">
                {typeof log.data === 'string' ? log.data : JSON.stringify(log.data, null, 2)}
              </pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
