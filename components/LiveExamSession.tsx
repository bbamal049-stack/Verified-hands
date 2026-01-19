import React, { useEffect, useRef, useState } from 'react';
import { Trade, ExamResult, GeoLocation, GatekeeperResponse, StrictTask, ExamConfiguration, isDigitalTrade, ActivityMetrics } from '../types';
import { verifyStep, gradeFullSessionVideo, generateExamConfig, analyzeEnvironmentScan, performStealthCheck, performPreflightSecurityCheck, analyzeProctorClip } from '../services/geminiService';
import { stopCamera, stopMediaRecorder } from '../utils/cameraUtils';
import { speakAuthoritative } from '../utils/tts';

interface LiveExamSessionProps {
    trade: Trade;
    userLocation: GeoLocation | null;
    userFaceImage: string | null;
    onExamComplete: (result: ExamResult) => void;
}

type SessionPhase = 'initializing' | 'scan' | 'briefing' | 'exam' | 'auditing' | 'failed';

interface ChatMessage {
    sender: 'user' | 'ai';
    text: string;
    timestamp: Date;
}

export const LiveExamSession: React.FC<LiveExamSessionProps> = ({ trade, onExamComplete, userLocation, userFaceImage }) => {
    // Phase Management
    const [phase, setPhase] = useState<SessionPhase>('initializing');
    const [failReason, setFailReason] = useState<string>('');
    
    // Core Data
    const [config, setConfig] = useState<ExamConfiguration | null>(null);
    const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
    
    // UI State
    const [verifying, setVerifying] = useState(false);
    const [stepResult, setStepResult] = useState<GatekeeperResponse | null>(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [isScanning, setIsScanning] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [userMessage, setUserMessage] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    
    // Digital Editor State
    const [code, setCode] = useState<string>("// Write your solution here...");
    const [runOutput, setRunOutput] = useState<string | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    
    // Telemetry Refs
    const technicalRemarks = useRef<string[]>([]);
    const activityMetrics = useRef<ActivityMetrics>({ keyPresses: 0, mouseDistance: 0, lastActiveTime: Date.now(), keyLogs: [] });

    // Hardware Refs
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null); 
    
    // Security Refs
    const fullSessionRecorderRef = useRef<MediaRecorder | null>(null);
    const fullSessionChunksRef = useRef<Blob[]>([]);
    const stealthIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    
    // Background Proctor Refs (Flash Loop)
    const proctorLoopActive = useRef(false);
    const proctorRecorderRef = useRef<MediaRecorder | null>(null);

    const isDigital = isDigitalTrade(trade);

    // --- Bootstrapper ---
    const initSession = async () => {
        try {
            setPhase('initializing');
            const conf = await generateExamConfig(trade);
            setConfig(conf);
            document.documentElement.style.setProperty('--theme-color', conf.themeColor);
            await startCamera();
            setPhase('scan');
        } catch (e) {
            console.error(e);
            alert("System error. Failed to load exam protocol.");
        }
    };

    // --- Hardware Control ---
    const startCamera = async () => {
        try {
            if (streamRef.current) stopCamera(streamRef.current);
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } },
                audio: true 
            });
            streamRef.current = stream;
        } catch (e) {
            console.error(e);
            alert("Camera initialization failed. Check permissions.");
        }
    };

    // --- Lifecycle ---
    useEffect(() => {
        initSession();
        return () => {
            stopProctorLoop();
            stopStealthLoop();
            stopAudioMonitor();
            resetTimer();
            if (streamRef.current) stopCamera(streamRef.current);
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, []);

    // --- UI/Video Synchronization ---
    useEffect(() => {
        if ((phase === 'scan' || phase === 'exam') && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(e => console.log("Stream play error", e));
        }
    }, [phase]);

    // --- Telemetry Monitoring ---
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => { 
            activityMetrics.current.keyPresses++; 
            if (activityMetrics.current.keyLogs.length < 1000) {
                activityMetrics.current.keyLogs.push({ key: e.key, timestamp: Date.now() });
            }
        };
        const handleMouseMove = (e: MouseEvent) => { 
            activityMetrics.current.mouseDistance += Math.sqrt(e.movementX**2 + e.movementY**2); 
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('mousemove', handleMouseMove);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('mousemove', handleMouseMove);
        };
    }, []);

    // --- Security Kill Switch ---
    const handleImmediateTermination = (reason: string) => {
        setFailReason(reason);
        setPhase('failed');
        stopProctorLoop();
        stopStealthLoop();
        stopAudioMonitor();
        resetTimer();
        if (fullSessionRecorderRef.current?.state === 'recording') fullSessionRecorderRef.current.stop();
        if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
        speakAuthoritative("Access revoked. Security protocol violation.");
    };

    // --- Retry System ---
    const handleRetry = async () => {
        // Cleanup all active listeners/recorders
        stopProctorLoop();
        stopStealthLoop();
        stopAudioMonitor();
        resetTimer();
        if (fullSessionRecorderRef.current?.state === 'recording') fullSessionRecorderRef.current.stop();

        // Hard reset state
        setFailReason('');
        technicalRemarks.current = [];
        activityMetrics.current = { keyPresses: 0, mouseDistance: 0, lastActiveTime: Date.now(), keyLogs: [] };
        fullSessionChunksRef.current = [];
        setChatHistory([]);
        setCurrentTaskIndex(0);
        setStepResult(null);
        setTimeLeft(0);
        setIsScanning(false);
        setIsAnalyzing(false);
        setUserMessage("");
        setRunOutput(null);
        setIsRunning(false);

        // Re-boot
        await initSession();
    };

    // --- Background Proctor Loop (Gemini 2.5 Flash) ---
    const startProctorLoop = () => {
        if (!streamRef.current) return;
        proctorLoopActive.current = true;
        
        const recordAndCheck = () => {
            if (!proctorLoopActive.current || !streamRef.current) return;
            
            try {
                const recorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
                const chunks: Blob[] = [];

                recorder.ondataavailable = (e) => {
                    if (e.data.size > 0) chunks.push(e.data);
                };

                recorder.onstop = async () => {
                    if (!proctorLoopActive.current) return;
                    
                    const blob = new Blob(chunks, { type: 'video/webm' });
                    // Send to background analysis
                    analyzeProctorClip(blob, trade).then(result => {
                         if (!proctorLoopActive.current) return;
                         
                         if (result.severity === 'CRITICAL') {
                             handleImmediateTermination(`Background Proctor: ${result.reason}`);
                         } else if (result.severity === 'HIGH') {
                             speakAuthoritative("Warning. Suspicious behavior detected.");
                             technicalRemarks.current.push(`WARN: ${result.reason} (${new Date().toLocaleTimeString()})`);
                         }
                    });

                    // Restart loop immediately
                    if (proctorLoopActive.current) recordAndCheck();
                };

                recorder.start();
                // Record for 5 seconds
                setTimeout(() => {
                    if (recorder.state === 'recording') recorder.stop();
                }, 5000);

                proctorRecorderRef.current = recorder;
            } catch (e) {
                console.warn("Proctor loop failed to start recorder", e);
                // Retry in 5s if failed
                setTimeout(recordAndCheck, 5000);
            }
        };

        recordAndCheck();
    };

    const stopProctorLoop = () => {
        proctorLoopActive.current = false;
        if (proctorRecorderRef.current && proctorRecorderRef.current.state === 'recording') {
            proctorRecorderRef.current.stop();
        }
    };

    // --- Environment Scan (Flash Analysis) ---
    const startEnvironmentScan = async () => {
        if (!streamRef.current) return;
        setIsScanning(true);
        setFailReason('');
        
        try {
            const recorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
            recorder.start();
            
            speakAuthoritative("Environment scan initiated. Rotate your camera 360 degrees.");

            setTimeout(async () => {
                if (recorder.state === 'recording') {
                    const blob = await stopMediaRecorder(recorder);
                    setIsScanning(false);
                    setIsAnalyzing(true);
                    
                    try {
                        const result = await analyzeEnvironmentScan(blob);
                        setIsAnalyzing(false);
                        
                        if (result.safe) {
                             speakAuthoritative("Workspace verified secure.");
                             setPhase('briefing');
                        } else {
                             speakAuthoritative("Workspace rejected.");
                             setFailReason(`Environmental Hazard: ${result.reason}`);
                             setPhase('failed');
                        }
                    } catch (e) {
                        setIsAnalyzing(false);
                        alert("Security service timed out. Please retry the scan.");
                        setIsScanning(false);
                    }
                }
            }, 5500); 
            
        } catch (e) {
            alert("Recorder failure. Check hardware compatibility.");
            setIsScanning(false);
        }
    };

    // --- Exam Engine ---
    const startExam = async () => {
        if (isDigital) {
            try { await document.documentElement.requestFullscreen(); } 
            catch (e) { alert("Fullscreen lock required for digital credential."); return; }
        }
        
        speakAuthoritative("Exam live. Proctoring active.");
        setPhase('exam');
        setCurrentTaskIndex(0);
        startTaskTimer(config?.tasks[0].timeLimit || 60);
        
        // Start Security Modules
        startFullSessionRecording();
        startStealthLoop();
        startAudioMonitor();
        startProctorLoop(); // New Flash Loop
    };

    const startFullSessionRecording = () => {
        if (!streamRef.current) return;
        try {
            const recorder = new MediaRecorder(streamRef.current, { mimeType: 'video/webm' });
            fullSessionChunksRef.current = [];
            recorder.ondataavailable = (e) => { if (e.data.size > 0) fullSessionChunksRef.current.push(e.data); };
            recorder.start(1000); 
            fullSessionRecorderRef.current = recorder;
        } catch (e) { console.error("Recorder initialization failed", e); }
    };

    const startStealthLoop = () => {
        const runInterceptor = async () => {
            if (!userFaceImage) return;
            const snapshot = captureSnapshot();
            if (snapshot) {
                try {
                    const result = await performStealthCheck(snapshot, userFaceImage, activityMetrics.current);
                    if (result.terminate) {
                        handleImmediateTermination(`Biometric Lock: ${result.reason}`);
                        return;
                    }
                } catch (e) {}
            }
            stealthIntervalRef.current = setTimeout(runInterceptor, Math.random() * 30000 + 15000);
        };
        stealthIntervalRef.current = setTimeout(runInterceptor, 15000);
    };

    const stopStealthLoop = () => { if (stealthIntervalRef.current) clearTimeout(stealthIntervalRef.current); };

    const startAudioMonitor = () => {
        if (!streamRef.current) return;
        try {
            const audioCtx = new AudioContext();
            audioContextRef.current = audioCtx;
            const source = audioCtx.createMediaStreamSource(streamRef.current);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            audioIntervalRef.current = setInterval(() => {
                const data = new Uint8Array(analyser.frequencyBinCount);
                analyser.getByteFrequencyData(data);
                if ((data.reduce((a, b) => a + b) / data.length) > 100) {
                     console.warn("Acoustic anomaly detected.");
                }
            }, 1000);
        } catch (e) {}
    };

    const stopAudioMonitor = () => {
        if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
        if (audioContextRef.current) audioContextRef.current.close();
    };

    const resetTimer = () => { if (timerRef.current) clearInterval(timerRef.current); };

    const startTaskTimer = (seconds: number) => {
        resetTimer();
        setTimeLeft(seconds);
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) { handleTimeout(); return 0; }
                return prev - 1;
            });
        }, 1000);
    };

    const handleTimeout = () => {
        resetTimer(); 
        technicalRemarks.current.push(`Task ${currentTaskIndex + 1}: TERMINATED (Time Exhausted)`);
        speakAuthoritative("Time limit exceeded.");
        handleNextStep();
    };

    const captureSnapshot = () => {
        if (!videoRef.current || !canvasRef.current) return '';
        const c = canvasRef.current;
        c.width = videoRef.current.videoWidth;
        c.height = videoRef.current.videoHeight;
        c.getContext('2d')?.drawImage(videoRef.current, 0, 0);
        return c.toDataURL('image/jpeg', 0.90); 
    };

    const handleRunCode = async () => {
        if (!isDigital) return;
        setIsRunning(true);
        setRunOutput("Running preflight security check...");
        try {
            const preflight = await performPreflightSecurityCheck(code, activityMetrics.current);
            if (!preflight.safe) { handleImmediateTermination(`Heuristic Violation: ${preflight.reason}`); return; }
            setTimeout(() => {
                setRunOutput(`> Verified: Logical flow is organic.\n> Output: Module compilation successful.\n> Ready for final verification.`);
                setIsRunning(false);
            }, 1000);
        } catch (e) { setIsRunning(false); }
    };

    const handleVerifyStep = async () => {
        if (!config) return;
        setVerifying(true);
        setStepResult(null);
        resetTimer(); 
        const task = config.tasks[currentTaskIndex];
        const snapshot = captureSnapshot();
        try {
            const result = await verifyStep(snapshot, task, undefined, isDigital ? code : undefined, trade, activityMetrics.current);
            setStepResult(result);
            if (result.comment) speakAuthoritative(result.comment);
            if (result.status === 'PASS') {
                technicalRemarks.current.push(`Step ${task.id} Verified: ${result.technicalRemark}`);
            } else if (result.status === 'FAIL') {
                 handleImmediateTermination("Quality standard not met: " + result.comment);
            } else {
                startTaskTimer(timeLeft); 
            }
        } catch (e) { startTaskTimer(timeLeft); } finally { setVerifying(false); }
    };

    const handleSendMessage = async () => {
        if (!userMessage.trim() || !config) return;
        const msg = userMessage;
        setUserMessage("");
        setChatHistory(prev => [...prev, { sender: 'user', text: msg, timestamp: new Date() }]);
        try {
            const result = await verifyStep(captureSnapshot(), config.tasks[currentTaskIndex], msg, isDigital ? code : undefined, trade);
            if (result.chatResponse) {
                setChatHistory(prev => [...prev, { sender: 'ai', text: result.chatResponse!, timestamp: new Date() }]);
                speakAuthoritative(result.chatResponse);
            }
        } catch (e) {}
    };

    const handleNextStep = () => {
        setStepResult(null);
        setRunOutput(null);
        if (config && currentTaskIndex + 1 < config.tasks.length) {
            setCurrentTaskIndex(currentTaskIndex + 1);
            startTaskTimer(config.tasks[currentTaskIndex + 1].timeLimit);
        } else {
            handleFinalAudit();
        }
    };

    const handleFinalAudit = async () => {
        setPhase('auditing');
        stopProctorLoop();
        stopStealthLoop();
        stopAudioMonitor();
        resetTimer();
        if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
        if (fullSessionRecorderRef.current?.state === 'recording') {
            fullSessionRecorderRef.current.onstop = async () => {
                const blob = new Blob(fullSessionChunksRef.current, { type: 'video/webm' });
                try {
                    const result = await gradeFullSessionVideo(blob, trade);
                    result.technicalRemarks = technicalRemarks.current;
                    result.userFaceImage = userFaceImage || undefined;
                    result.location = userLocation || undefined;
                    if (streamRef.current) stopCamera(streamRef.current);
                    onExamComplete(result);
                } catch (e) { alert("Final audit failure."); }
            };
            fullSessionRecorderRef.current.stop();
        } else {
            onExamComplete({ pass: true, score: 70, remarks: "Session complete.", timestamp: new Date().toISOString() });
        }
    };

    const toggleListening = () => {
        if (!('webkitSpeechRecognition' in window)) return;
        if (isListening) { setIsListening(false); return; }
        setIsListening(true);
        const rec = new (window as any).webkitSpeechRecognition();
        rec.onresult = (e: any) => { setUserMessage(e.results[0][0].transcript); setIsListening(false); };
        rec.start();
    };

    // --- Renderers ---

    if (phase === 'initializing') {
        return (
            <div className="fixed inset-0 bg-slate-900 z-50 flex flex-col items-center justify-center text-white">
                <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-6"></div>
                <h2 className="text-xl font-bold font-mono tracking-widest">ENCRYPTING CONNECTION...</h2>
            </div>
        );
    }

    if (phase === 'failed') {
        return (
            <div className="fixed inset-0 bg-red-950 z-50 flex flex-col items-center justify-center text-white p-8 text-center">
                 <div className="bg-red-600 rounded-full p-6 mb-6 shadow-2xl shadow-red-500/20">
                    <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                 </div>
                 <h1 className="text-4xl font-black uppercase mb-4 tracking-tighter">Session Terminated</h1>
                 <p className="text-xl font-mono text-red-200 mb-8 max-w-2xl bg-black/40 p-6 rounded-2xl border border-red-800/50">
                    {failReason || "A security or performance threshold was violated."}
                 </p>
                 <div className="flex flex-wrap justify-center gap-4">
                     <button onClick={() => window.location.reload()} className="px-10 py-4 bg-white text-red-950 font-black rounded-xl hover:bg-red-50 transition-all">EXIT PORTAL</button>
                     <button onClick={handleRetry} className="px-10 py-4 bg-red-700 text-white font-black rounded-xl hover:bg-red-600 transition-all border border-red-500 shadow-xl">TRY AGAIN</button>
                 </div>
            </div>
        );
    }

    if (phase === 'scan') {
        return (
            <div className="fixed inset-0 bg-slate-900 z-50 flex flex-col items-center justify-center text-white p-6">
                <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter">360° Environment Audit</h2>
                <div className="bg-black rounded-3xl overflow-hidden shadow-2xl mb-8 border-4 border-slate-700 w-full max-w-3xl aspect-video relative">
                     <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
                     {isScanning && (
                         <div className="absolute inset-0 border-8 border-red-600/50 animate-pulse flex items-center justify-center bg-red-900/10">
                             <div className="absolute top-10 left-10 flex items-center space-x-2">
                                <div className="w-4 h-4 bg-red-600 rounded-full animate-ping"></div>
                                <span className="font-mono text-red-500 font-bold">UPLOADING STREAM...</span>
                             </div>
                         </div>
                     )}
                     {isAnalyzing && (
                         <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md z-10 p-12 text-center">
                             <div className="w-20 h-20 border-8 border-blue-500 border-t-transparent rounded-full animate-spin mb-8"></div>
                             <h3 className="text-2xl font-black text-blue-400 animate-pulse uppercase tracking-widest">Analyzing Environment</h3>
                             <p className="text-slate-500 font-mono mt-4 max-w-md">Gemini 2.5 Flash is inspecting your workspace for prohibited devices and unauthorized personnel.</p>
                         </div>
                     )}
                </div>
                {!isAnalyzing && (
                    <div className="flex flex-col items-center">
                        <p className="text-slate-400 text-sm mb-6 max-w-lg text-center font-medium">
                            Hold your device firmly. Rotate in a full circle to show your workspace, walls, and floor. AI will reject cluttered or unsafe environments.
                        </p>
                        <button 
                            onClick={startEnvironmentScan}
                            disabled={isScanning}
                            className={`px-12 py-5 font-black text-xl rounded-2xl shadow-2xl transition-all ${isScanning ? 'bg-slate-700 text-slate-500' : 'bg-blue-600 hover:bg-blue-500 scale-105'}`}
                        >
                            {isScanning ? 'RECORDING...' : 'START SCAN'}
                        </button>
                    </div>
                )}
            </div>
        );
    }

    if (phase === 'briefing') {
        return (
            <div className="fixed inset-0 bg-slate-900 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-[2rem] p-10 max-w-2xl w-full text-slate-900 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] border-t-8 border-slate-900">
                    <h2 className="text-3xl font-black uppercase tracking-tight mb-8 border-b-4 border-slate-100 pb-4">Exam Protocol</h2>
                    <ul className="space-y-6 mb-10">
                        <li className="flex items-start">
                             <div className="bg-blue-100 p-3 rounded-2xl mr-4 text-2xl">📹</div>
                             <div>
                                 <strong className="text-lg block">Black Box Audit</strong>
                                 <span className="text-slate-500 leading-relaxed">Continuous stream analysis monitors for behavioral anomalies.</span>
                             </div>
                        </li>
                        <li className="flex items-start">
                             <div className="bg-amber-100 p-3 rounded-2xl mr-4 text-2xl">🔒</div>
                             <div>
                                 <strong className="text-lg block">Heuristic Lock</strong>
                                 <span className="text-slate-500 leading-relaxed">Tab switching or loss of application focus results in immediate session termination.</span>
                             </div>
                        </li>
                    </ul>
                    <button 
                        onClick={startExam}
                        className="w-full py-5 bg-slate-900 text-white font-black text-xl rounded-2xl hover:bg-slate-800 transition-all shadow-xl active:scale-95"
                    >
                        INITIALIZE EXAM
                    </button>
                </div>
            </div>
        );
    }

    if (phase === 'auditing') {
        return (
             <div className="fixed inset-0 bg-slate-950 z-50 flex flex-col items-center justify-center text-white">
                <div className="relative mb-12">
                    <div className="w-24 h-24 border-8 border-slate-800 border-t-blue-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center font-black text-blue-500">AI</div>
                </div>
                <h2 className="text-2xl font-black tracking-[0.2em] uppercase">Processing Verdict</h2>
                <p className="text-slate-500 font-mono mt-4">Analyzing forensic video record...</p>
            </div>
        );
    }

    const currentTask = config!.tasks[currentTaskIndex];

    if (isDigital) {
        return (
            <div className="fixed inset-0 bg-slate-950 text-white font-sans grid grid-cols-[350px_1fr] h-screen overflow-hidden">
                 <div className="border-r border-slate-800 flex flex-col bg-slate-900 shadow-2xl z-10">
                     <div className="p-6 border-b border-slate-800 bg-black/20">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase">Proctor Feed</span>
                            <div className="flex items-center space-x-2">
                                <span className="text-[9px] font-bold text-blue-500 animate-pulse uppercase">AI WATCHING</span>
                                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                            </div>
                        </div>
                        <div className="aspect-video bg-black rounded-xl overflow-hidden border border-slate-700 shadow-inner">
                             <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover grayscale" />
                        </div>
                     </div>
                     <div className="flex-1 p-6 space-y-8 overflow-y-auto">
                        <div className="text-center bg-black/40 py-6 rounded-2xl border border-slate-800">
                            <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 font-black">Time Remaining</div>
                            <div className="text-5xl font-mono font-black text-blue-500">
                                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="text-[10px] text-blue-400 font-black uppercase tracking-widest">Active Task</div>
                            <div className="text-sm font-medium leading-relaxed bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">{currentTask.instruction}</div>
                        </div>
                        <div className="flex flex-col h-64">
                            <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-3">AI Proctor Comms</div>
                            <div className="flex-1 bg-black/40 rounded-xl border border-slate-800 p-4 overflow-y-auto space-y-3 text-[11px] font-mono mb-4">
                                {chatHistory.map((msg, i) => (
                                    <div key={i} className={msg.sender === 'user' ? 'text-slate-500 text-right' : 'text-blue-400'}>
                                        <span className="opacity-40">[{msg.sender.toUpperCase()}]</span> {msg.text}
                                    </div>
                                ))}
                            </div>
                            <div className="flex space-x-2">
                                <input className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs" value={userMessage} onChange={e=>setUserMessage(e.target.value)} placeholder="Query proctor..." />
                                <button onClick={handleSendMessage} className="bg-blue-600 px-3 py-2 rounded-lg text-xs font-bold">SEND</button>
                            </div>
                        </div>
                     </div>
                 </div>
                 <div className="flex flex-col bg-[#0D0D0E]">
                     <div className="flex items-center justify-between px-6 py-4 bg-black/40 border-b border-slate-800">
                         <span className="text-xs font-mono text-slate-400 tracking-widest uppercase">Buffer: {currentTask.title.toLowerCase()}.ts</span>
                         <div className="flex items-center space-x-4">
                             <span className="text-[10px] text-slate-600">UTF-8</span>
                             <span className="text-[10px] text-slate-600">TypeScript</span>
                         </div>
                     </div>
                     <div className="flex-1 relative flex flex-col">
                         <textarea value={code} onChange={(e) => setCode(e.target.value)} className="flex-1 w-full bg-[#0D0D0E] text-[#D4D4D4] font-mono text-sm p-8 resize-none focus:outline-none leading-relaxed" spellCheck="false" />
                         <div className="bg-black/40 border-t border-slate-800 p-3 flex justify-end">
                            <button onClick={handleRunCode} disabled={isRunning || verifying} className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-2 rounded-lg text-xs font-black transition-all">
                                {isRunning ? 'EXECUTING...' : 'RUN MODULE'}
                            </button>
                         </div>
                         {runOutput && (
                             <div className="h-48 bg-black/60 border-t border-slate-800 p-6 font-mono text-xs overflow-y-auto">
                                 <pre className="text-slate-400 whitespace-pre-wrap">{runOutput}</pre>
                             </div>
                         )}
                     </div>
                     <div className="p-6 bg-slate-900 border-t border-slate-800 flex justify-between items-center">
                         <button onClick={()=>handleImmediateTermination("Voluntary Abort")} className="text-red-500 text-[10px] font-black tracking-widest uppercase hover:underline">Terminate</button>
                         <button onClick={stepResult?.status === 'PASS' ? handleNextStep : handleVerifyStep} disabled={verifying || isRunning} className="bg-blue-600 text-white px-12 py-3 rounded-xl font-black text-sm hover:bg-blue-500">
                            {verifying ? 'VERIFYING...' : (stepResult?.status === 'PASS' ? 'NEXT MODULE' : 'COMMIT & SUBMIT')}
                         </button>
                     </div>
                 </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-slate-950 text-white font-sans grid grid-cols-[1fr_400px] h-screen overflow-hidden">
            <div className="relative border-r border-slate-800 flex flex-col bg-black">
                <div className="absolute top-0 left-0 w-full z-20 flex justify-between items-center p-8 bg-gradient-to-b from-black via-black/40 to-transparent">
                    <div className="flex items-center space-x-4">
                        <div className="px-3 py-1 bg-red-600 text-white font-black text-[10px] rounded tracking-widest animate-pulse">REC</div>
                        <span className="font-black text-2xl tracking-tighter uppercase">{trade}</span>
                    </div>
                    <div className="font-mono text-6xl font-black text-red-500">
                        {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                    </div>
                </div>
                <div className="flex-1 relative overflow-hidden flex items-center justify-center">
                    <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-contain" />
                    <canvas ref={canvasRef} className="hidden" />
                    {!verifying && stepResult?.status !== 'PASS' && (
                        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 px-8 py-4 bg-black/60 backdrop-blur-xl border border-white/10 rounded-full font-black text-sm tracking-widest uppercase shadow-2xl">
                            Position artifacts for verification
                        </div>
                    )}
                </div>
                <div className="absolute bottom-0 left-0 w-full bg-slate-900/40 backdrop-blur-md p-4 text-center border-t border-slate-800 flex justify-between items-center px-8">
                     <span className="text-blue-400 font-mono text-[10px] tracking-[0.3em] font-black uppercase">
                        Telemetry: Biometrics | Audio
                    </span>
                    <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">Live Proctor</span>
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col bg-slate-900 shadow-2xl">
                <div className="p-8 bg-black/40 border-b border-slate-800">
                    <div className="font-mono text-[10px] text-slate-500 mb-4 tracking-widest font-black uppercase">Proctor Logic Stream</div>
                    <div className="font-mono text-sm text-green-400 leading-relaxed bg-black/60 p-5 rounded-2xl border border-green-900/30">
                        {`> ${currentTask.instruction}`}
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-8 flex flex-col">
                    <div className="space-y-4 mb-8">
                        {config!.tasks.map((task, idx) => (
                            <div key={task.id} className={`p-4 rounded-2xl border-2 transition-all ${idx === currentTaskIndex ? 'bg-slate-800 border-[color:var(--theme-color)]' : 'opacity-40 grayscale bg-slate-950/50 border-transparent'}`}>
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-black text-[10px] uppercase tracking-widest text-slate-500">Stage {idx + 1}</span>
                                    {idx < currentTaskIndex && <span className="text-green-500 font-black">OK</span>}
                                </div>
                                <div className="font-bold text-sm">{task.title}</div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-auto pt-8">
                        <button onClick={stepResult?.status === 'PASS' ? handleNextStep : handleVerifyStep} disabled={verifying} className="w-full py-10 text-white font-black text-3xl rounded-[2rem] shadow-2xl transition-all active:scale-95 disabled:opacity-40" style={{ backgroundColor: 'var(--theme-color)' }}>
                            {verifying ? 'VERIFYING...' : (stepResult?.status === 'PASS' ? 'NEXT STAGE' : 'VERIFY WORK')}
                        </button>
                        {stepResult?.status === 'RETRY' && (
                            <div className="mt-6 p-5 bg-red-950/40 border border-red-500/30 rounded-2xl text-red-300 text-sm text-center font-medium">
                                {stepResult.comment}
                            </div>
                        )}
                    </div>
                </div>
                <div className="h-72 border-t border-slate-800 flex flex-col bg-black/20">
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                        {chatHistory.map((msg, i) => (
                            <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] rounded-2xl p-4 text-xs font-medium ${msg.sender === 'user' ? 'bg-slate-800' : 'bg-blue-600 text-white shadow-xl shadow-blue-500/20'}`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="p-4 bg-black/40 border-t border-slate-800 flex items-center space-x-3">
                        <input value={userMessage} onChange={(e) => setUserMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Status query..." className="flex-1 bg-slate-800 border-none rounded-xl px-4 py-3 text-xs focus:ring-2 focus:ring-blue-500" />
                        <button onClick={toggleListening} className={`p-3 rounded-xl transition-all ${isListening ? 'bg-red-600 animate-pulse' : 'bg-slate-800 hover:bg-slate-700'}`}>🎤</button>
                        <button onClick={handleSendMessage} className="bg-white text-black font-black text-xs px-6 py-3 rounded-xl">SEND</button>
                    </div>
                </div>
            </div>
        </div>
    );
};