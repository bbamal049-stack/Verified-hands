
type LogType = 'info' | 'success' | 'error' | 'request';

export interface LogEntry {
  id: string;
  timestamp: Date;
  type: LogType;
  message: string;
  data?: any;
}

type Listener = (logs: LogEntry[]) => void;

class DebugService {
  private logs: LogEntry[] = [];
  private listeners: Listener[] = [];

  log(type: LogType, message: string, data?: any) {
    const entry: LogEntry = {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date(),
      type,
      message,
      data
    };
    this.logs = [entry, ...this.logs].slice(0, 50); // Keep last 50
    this.notify();
    
    // Also log to browser console
    const icon = type === 'error' ? '❌' : type === 'success' ? '✅' : type === 'request' ? '📡' : 'ℹ️';
    console.log(`${icon} [${type.toUpperCase()}] ${message}`, data || '');
  }

  getLogs() {
    return this.logs;
  }

  subscribe(listener: Listener) {
    this.listeners.push(listener);
    listener(this.logs);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(l => l(this.logs));
  }
}

export const debugService = new DebugService();
