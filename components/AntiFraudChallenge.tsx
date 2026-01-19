
import React, { useEffect } from 'react';

interface AntiFraudChallengeProps {
  challenge: string;
  onAccept: (coords: { lat: number; lng: number } | null) => void;
}

export const AntiFraudChallenge: React.FC<AntiFraudChallengeProps> = ({ challenge, onAccept }) => {
  
  const handleAccept = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          onAccept({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.warn("Location denied:", error);
          onAccept(null); // Proceed without location if denied/error
        }
      );
    } else {
      onAccept(null);
    }
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-8 max-w-2xl mx-auto shadow-2xl animate-fade-in-up">
      <div className="flex items-center space-x-3 mb-6 border-b border-slate-700 pb-4">
        <div className="bg-blue-600 p-2 rounded-lg animate-pulse">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
        </div>
        <h2 className="text-2xl font-bold">Anti-Fraud Verification</h2>
      </div>

      <div className="space-y-6">
        <p className="text-slate-300">
          To prevent deep-fakes and pre-recorded stock footage, you must perform this random gesture 
          at the <strong className="text-white">start</strong> of your video (first 5 seconds).
        </p>

        <div className="bg-slate-800 border-2 border-dashed border-slate-600 rounded-xl p-6 text-center">
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">Your Challenge Gesture</p>
          <p className="text-2xl md:text-3xl font-black text-yellow-400">"{challenge}"</p>
        </div>

        <div className="bg-blue-900/30 border border-blue-800 rounded-lg p-4 flex items-start space-x-3">
          <svg className="w-5 h-5 text-blue-400 mt-1 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
          <div className="text-sm text-blue-200">
            <strong>Location Check:</strong> We will capture your GPS coordinates to stamp on the final certificate. 
            Please allow location access when prompted.
          </div>
        </div>

        <button 
          onClick={handleAccept}
          className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all active:scale-95 shadow-lg shadow-blue-600/30"
        >
          I Understand - Enable Camera & Location
        </button>
      </div>
    </div>
  );
};
