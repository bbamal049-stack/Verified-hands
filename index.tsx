
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Hero } from './components/Hero';
import { TradeSelector } from './components/TradeSelector';
import { CountrySelector } from './components/CountrySelector';
import { Certificate } from './components/Certificate';
import { SafetyChecklist } from './components/SafetyChecklist';
import { SkillQuiz } from './components/SkillQuiz';
import { SkillDemoVideo } from './components/SkillDemoVideo';
import { DebugConsole } from './components/DebugConsole';
import { IdentityVerification } from './components/IdentityVerification';
import { LiveExamSession } from './components/LiveExamSession';
import { Trade, AppState, ExamResult, GeoLocation, Country } from './types';

const App: React.FC = () => {
  const [trade, setTrade] = useState<Trade>(Trade.SOLDERING);
  const [country, setCountry] = useState<Country>('USA');
  const [appState, setAppState] = useState<AppState>('idle');
  
  // State
  const [userLocation, setUserLocation] = useState<GeoLocation | null>(null);
  const [userFaceImage, setUserFaceImage] = useState<string | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [isSafetyConfirmed, setIsSafetyConfirmed] = useState(false);

  // Handlers
  const handleTradeChange = (newTrade: Trade) => {
    setTrade(newTrade);
    setIsSafetyConfirmed(false);
  };

  const handleQuizPassed = () => {
    setAppState('identity-2fa');
    // Request location in background
    if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
            (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => console.warn(err)
        );
    }
  };

  const handleIdentityVerified = (faceImage: string) => {
    setUserFaceImage(faceImage);
    setAppState('live-exam');
  };

  const handleExamComplete = (result: ExamResult) => {
      setExamResult(result);
      setAppState('result');
  };

  const handleReset = () => {
    setAppState('idle');
    setExamResult(null);
    setIsSafetyConfirmed(false);
    setUserFaceImage(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 pb-20">
      <DebugConsole />
      
      {/* Conditionally render header only when not in full screen exam */}
      {appState !== 'live-exam' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <header className="py-6 flex justify-between items-center border-b border-slate-200 mb-8">
            <div className="flex items-center space-x-2">
                <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-white">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
                </div>
                <span className="font-bold text-xl tracking-tight text-slate-900">Verified Hands</span>
            </div>
            {appState === 'result' && (
                <button onClick={handleReset} className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors">
                Verify Another Skill
                </button>
            )}
            </header>

            <main className="transition-all duration-500 ease-in-out">
            
            {/* STEP 1: DASHBOARD */}
            {appState === 'idle' && (
                <div className="animate-fade-in-up">
                <Hero />
                <div className="mt-12 bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden max-w-3xl mx-auto p-8 sm:p-12">
                    <CountrySelector selectedCountry={country} onSelect={setCountry} />
                    <TradeSelector selectedTrade={trade} onSelect={handleTradeChange} />
                    <SkillDemoVideo trade={trade} />
                    <SafetyChecklist trade={trade} isConfirmed={isSafetyConfirmed} onConfirmChange={setIsSafetyConfirmed} />
                    
                    <div className={`mt-8 transition-opacity duration-300 ${isSafetyConfirmed ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                        <button 
                            onClick={() => setAppState('quiz')}
                            disabled={!isSafetyConfirmed}
                            className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:bg-slate-800 disabled:opacity-50 transition-all"
                        >
                            Start Pre-Assessment
                        </button>
                    </div>
                </div>
                </div>
            )}

            {/* STEP 2: QUIZ */}
            {appState === 'quiz' && (
                <SkillQuiz trade={trade} country={country} onPass={handleQuizPassed} />
            )}

            {/* STEP 3: IDENTITY CHECK */}
            {appState === 'identity-2fa' && (
                <IdentityVerification onVerified={handleIdentityVerified} />
            )}

            {/* STEP 5: RESULT */}
            {appState === 'result' && examResult && (
                <Certificate trade={trade} result={examResult} onReset={handleReset} />
            )}

            </main>
        </div>
      )}

      {/* STEP 4: LIVE EXAM (Full Screen Overlay) */}
      {appState === 'live-exam' && (
          <LiveExamSession 
              trade={trade} 
              userLocation={userLocation} 
              userFaceImage={userFaceImage} 
              onExamComplete={handleExamComplete} 
          />
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('app')!);
root.render(<App />);
