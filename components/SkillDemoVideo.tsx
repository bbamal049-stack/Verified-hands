
import React, { useRef, useState } from 'react';
import { Trade, TRADE_DEMOS } from '../types';

interface SkillDemoVideoProps {
  trade: Trade;
}

export const SkillDemoVideo: React.FC<SkillDemoVideoProps> = ({ trade }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const demoData = TRADE_DEMOS[trade];

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-8 animate-fade-in-up">
      <div className="bg-slate-900 rounded-2xl overflow-hidden shadow-xl border border-slate-700">
        <div className="relative aspect-video group cursor-pointer" onClick={togglePlay}>
          <video
            ref={videoRef}
            src={demoData.videoUrl}
            poster={demoData.poster}
            className="w-full h-full object-cover"
            playsInline
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
          
          {/* Play Overlay */}
          {!isPlaying && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/30 transition-colors">
              <div className="bg-white/20 backdrop-blur-md p-4 rounded-full border border-white/30 shadow-lg group-hover:scale-110 transition-transform">
                <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>
          )}
          
          <div className="absolute top-4 left-4">
             <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded shadow-sm uppercase tracking-wider">
               Exemplary Standard
             </span>
          </div>
        </div>

        <div className="p-5 bg-slate-800 text-white">
          <div className="flex items-start space-x-3">
             <div className="mt-1 bg-blue-500/20 p-2 rounded-lg">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
             </div>
             <div>
                <h3 className="font-bold text-lg mb-1">Master Class: {trade}</h3>
                <p className="text-slate-400 text-sm mb-3">
                   Study this clip before recording. Pay attention to:
                </p>
                <ul className="space-y-1">
                  {demoData.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-center text-sm text-blue-200">
                      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></span>
                      {tip}
                    </li>
                  ))}
                </ul>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
