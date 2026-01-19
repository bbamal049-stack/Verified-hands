
import React, { useRef, useState, useEffect } from 'react';
import { GeoLocation } from '../types';
import { verifyLiveness } from '../services/geminiService';
import { stopCamera } from '../utils/cameraUtils';

interface LivenessCheckProps {
  onComplete: (image: string, location: GeoLocation | null) => void;
}

const CHALLENGES = [
  "Blink your eyes three times slowly",
  "Turn your head slowly to the left",
  "Smile broadly at the camera",
  "Nod your head up and down twice",
  "Raise your eyebrows"
];

export const LivenessCheck: React.FC<LivenessCheckProps> = ({ onComplete }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [step, setStep] = useState<'permission' | 'ready' | 'recording' | 'verifying' | 'failed' | 'success'>('permission');
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<string>("");
  const [countdown, setCountdown] = useState(5);

  // Cleanup
  useEffect(() => {
    return () => {
      if (stream) {
        stopCamera(stream);
      }
    };
  }, [stream]);

  const startCamera = async () => {
    setError(null);
    try {
      if (stream) stopCamera(stream);
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false 
      });
      
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStep('ready');
      setChallenge(CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)]);
    } catch (err) {
      console.error("Camera denied:", err);
      setError("Camera access is required. Please check permissions.");
    }
  };

  const startVerification = () => {
    if (!stream) return;
    
    // Setup recording
    chunksRef.current = [];
    try {
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      recorder.onstop = async () => {
         // Create Blob
         const blob = new Blob(chunksRef.current, { type: 'video/webm' });
         analyzeVideo(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setStep('recording');
      
      // Countdown UI
      let timer = 5;
      setCountdown(5);
      const interval = setInterval(() => {
        timer -= 1;
        setCountdown(timer);
        if (timer === 0) {
          clearInterval(interval);
          recorder.stop();
        }
      }, 1000);

    } catch (e) {
      setError("Recording failed. Browser may not support MediaRecorder.");
    }
  };

  const analyzeVideo = async (videoBlob: Blob) => {
    setStep('verifying');
    
    // Capture snapshot for the certificate before analysis
    let snapshot = '';
    if (videoRef.current && canvasRef.current) {
       const v = videoRef.current;
       const c = canvasRef.current;
       c.width = v.videoWidth;
       c.height = v.videoHeight;
       const ctx = c.getContext('2d');
       if(ctx) {
         ctx.drawImage(v, 0, 0);
         snapshot = c.toDataURL('image/jpeg', 0.8);
       }
    }

    // Call API
    try {
      const result = await verifyLiveness(videoBlob, challenge);
      
      if (result.verified) {
        handleSuccess(snapshot);
      } else {
        setError(`Verification Failed: ${result.reason || "Action not detected."}`);
        setStep('failed');
      }
    } catch (e) {
      setError("Verification service unavailable.");
      setStep('failed');
    }
  };

  const handleSuccess = (snapshot: string) => {
    setStep('success');
    // Get Location
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setTimeout(() => onComplete(snapshot, { lat: pos.coords.latitude, lng: pos.coords.longitude }), 1500);
        },
        () => {
          setTimeout(() => onComplete(snapshot, null), 1500);
        }
      );
    } else {
       setTimeout(() => onComplete(snapshot, null), 1500);
    }
  };

  const handleRetry = () => {
    setStep('ready');
    setError(null);
    setChallenge(CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)]);
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl p-8 max-w-2xl mx-auto animate-fade-in-up">
      <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
        <h2 className="text-xl font-bold text-slate-900">Identity Verification</h2>
        <div className="flex items-center space-x-2">
           <div className={`h-3 w-3 rounded-full ${step === 'permission' ? 'bg-slate-300' : 'bg-green-500 animate-pulse'}`}></div>
           <span className="text-sm font-medium text-slate-500">Live Camera</span>
        </div>
      </div>

      {error && step !== 'ready' && (
        <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-100 mb-4 text-center">
          <p className="font-bold">❌ {error}</p>
          <button onClick={handleRetry} className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold">
            Try Again
          </button>
        </div>
      )}

      <div className="relative bg-slate-900 rounded-2xl overflow-hidden aspect-video shadow-inner mb-6">
          <video 
            ref={videoRef}
            autoPlay 
            muted 
            playsInline 
            className={`w-full h-full object-cover transform scale-x-[-1] ${step === 'permission' ? 'opacity-0' : 'opacity-100'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {step === 'permission' && (
             <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <svg className="w-16 h-16 text-slate-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                <button 
                  onClick={startCamera}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors shadow-lg"
                >
                  Enable Camera
                </button>
             </div>
          )}

          {step === 'recording' && (
             <div className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold animate-pulse flex items-center">
                <div className="w-2 h-2 bg-white rounded-full mr-2"></div>
                RECORDING {countdown}s
             </div>
          )}

          {step === 'verifying' && (
             <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-white">
                 <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                 <p className="font-bold">Verifying Gesture...</p>
                 <p className="text-sm text-slate-400">Gemini is analyzing your movement</p>
             </div>
          )}

          {step === 'success' && (
             <div className="absolute inset-0 bg-green-500/20 backdrop-blur-sm flex items-center justify-center">
                 <div className="bg-white text-green-700 px-6 py-4 rounded-xl shadow-2xl flex items-center animate-bounce">
                    <svg className="w-8 h-8 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <span className="text-xl font-bold">Verified</span>
                 </div>
             </div>
          )}
      </div>

      {step === 'ready' && (
        <div className="text-center space-y-6">
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl inline-block w-full">
            <p className="text-xs uppercase tracking-widest text-blue-500 font-bold mb-1">Instruction</p>
            <p className="text-2xl font-black text-slate-800">"{challenge}"</p>
          </div>
          <button 
            onClick={startVerification}
            className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:bg-slate-800 transition-all active:scale-95"
          >
            Start Verification
          </button>
        </div>
      )}
    </div>
  );
};
