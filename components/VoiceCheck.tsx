
import React, { useState, useRef, useEffect } from 'react';
import { Trade, TRADE_QUESTIONS } from '../types';

interface VoiceCheckProps {
  trade: Trade;
  onAudioRecorded: (blob: Blob) => void;
}

export const VoiceCheck: React.FC<VoiceCheckProps> = ({ trade, onAudioRecorded }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const question = TRADE_QUESTIONS[trade];

  const speakQuestion = () => {
    const utterance = new SpeechSynthesisUtterance(question);
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    // Speak automatically on mount
    const timer = setTimeout(() => speakQuestion(), 500);
    return () => clearTimeout(timer);
  }, [question]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onAudioRecorded(blob);
        setHasRecorded(true);
        stream.getTracks().forEach(track => track.stop()); // Stop mic
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic error:", err);
      alert("Microphone access needed for knowledge check.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-8 max-w-2xl mx-auto shadow-xl border border-slate-200 text-center animate-fade-in-up">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-6">
        <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
      </div>

      <h2 className="text-2xl font-bold text-slate-900 mb-2">Voice Knowledge Check</h2>
      <p className="text-slate-500 mb-8">Answer the following question to verify your technical understanding.</p>

      <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 mb-8">
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Question</p>
        <p className="text-xl font-serif text-slate-800 italic">"{question}"</p>
        <button 
          onClick={speakQuestion}
          className="mt-4 text-sm text-blue-600 font-medium flex items-center justify-center hover:underline"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
          Replay Audio
        </button>
      </div>

      {!hasRecorded ? (
        <button
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          className={`
            w-full py-5 rounded-xl font-bold text-lg transition-all transform active:scale-95 shadow-lg select-none
            ${isRecording 
              ? 'bg-red-600 text-white animate-pulse shadow-red-500/50' 
              : 'bg-purple-600 text-white hover:bg-purple-500 shadow-purple-500/30'}
          `}
        >
          {isRecording ? 'Listening... Release to Stop' : 'Hold to Record Answer'}
        </button>
      ) : (
        <div className="flex items-center justify-center space-x-2 text-green-600 font-bold bg-green-50 py-3 rounded-lg">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          <span>Answer Recorded</span>
        </div>
      )}
    </div>
  );
};
