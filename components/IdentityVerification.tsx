
import React, { useRef, useState, useEffect } from 'react';
import { verifyIdentity } from '../services/geminiService';
import { speakAuthoritative } from '../utils/tts';
import { stopCamera } from '../utils/cameraUtils';

interface IdentityVerificationProps {
    onVerified: (faceImage: string) => void;
}

export const IdentityVerification: React.FC<IdentityVerificationProps> = ({ onVerified }) => {
    const [referenceFile, setReferenceFile] = useState<File | null>(null);
    const [isVerifying, setIsVerifying] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);

    // Cleanup camera on unmount
    useEffect(() => {
        return () => {
            if (stream) {
                stopCamera(stream);
            }
        };
    }, [stream]);

    const startCamera = async () => {
        try {
            // Stop existing stream if any
            if (stream) stopCamera(stream);

            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
            setStream(mediaStream);
            if (videoRef.current) videoRef.current.srcObject = mediaStream;
        } catch (e) {
            console.error(e);
            alert("Camera needed for identity verification. Please allow access.");
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setReferenceFile(e.target.files[0]);
            startCamera(); // Auto start camera after upload
        }
    };

    const handleVerify = async () => {
        if (!referenceFile || !videoRef.current) return;
        setIsVerifying(true);

        // Capture snapshot
        const canvas = canvasRef.current!;
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
        const liveSnapshot = canvas.toDataURL('image/jpeg');

        try {
            const result = await verifyIdentity(referenceFile, liveSnapshot);
            
            if (result.match && result.confidence > 85) {
                speakAuthoritative("Identity Verified. Proceeding to exam.");
                // Stop camera before proceeding to release lock
                if (stream) {
                    stopCamera(stream);
                    setStream(null);
                }
                onVerified(liveSnapshot);
            } else {
                speakAuthoritative("Identity mismatch. Exam access denied.");
                alert(`Identity Verification Failed.\nConfidence: ${result.confidence}%\nReason: ${result.reason || "Face mismatch"}`);
            }
        } catch (e) {
            alert("Verification error.");
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-4xl mx-auto animate-fade-in-up">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Strict Identity Check (2FA)</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* 1. Reference ID */}
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 flex flex-col items-center justify-center bg-slate-50">
                    <h3 className="font-bold text-slate-700 mb-4">1. Reference ID</h3>
                    {referenceFile ? (
                        <div className="relative">
                            <img src={URL.createObjectURL(referenceFile)} alt="ID" className="h-48 object-contain rounded-lg shadow-md" />
                            <button onClick={() => { setReferenceFile(null); if(stream) stopCamera(stream); setStream(null); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </div>
                    ) : (
                        <label className="cursor-pointer bg-white px-6 py-3 rounded-xl shadow-sm border border-slate-200 text-blue-600 font-bold hover:bg-blue-50 transition">
                            Upload Photo ID
                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                        </label>
                    )}
                </div>

                {/* 2. Live Webcam */}
                <div className="bg-slate-900 rounded-2xl overflow-hidden relative shadow-md min-h-[300px] flex items-center justify-center">
                    <h3 className="absolute top-4 left-4 text-white font-bold z-10 text-shadow">2. Live Face</h3>
                    <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
                    <canvas ref={canvasRef} className="hidden" />
                    {!stream && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                             <svg className="w-10 h-10 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                            <p>Camera inactive</p>
                            <p className="text-xs mt-2">Starts after ID upload</p>
                        </div>
                    )}
                </div>
            </div>

            <button 
                onClick={handleVerify}
                disabled={!referenceFile || !stream || isVerifying}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl text-lg shadow-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
                {isVerifying ? (
                    <span className="flex items-center justify-center">
                        <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></span>
                        Analyzing Biometrics...
                    </span>
                ) : "Verify Identity"}
            </button>
        </div>
    );
};
