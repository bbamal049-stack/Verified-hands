
import React, { useState, useEffect, useRef } from 'react';
import { ExamResult, Trade } from '../types';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface CertificateProps {
  trade: Trade;
  result: ExamResult;
  onReset: () => void;
}

async function generateHash(text: string) {
  const msgBuffer = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const getBackgroundPattern = (trade: Trade) => {
  let pattern = "url('https://www.transparenttextures.com/patterns/cubes.png')"; 
  if ([Trade.SOLDERING, Trade.ELECTRICAL, Trade.PYTHON, Trade.JAVASCRIPT, Trade.CPP].includes(trade)) {
      pattern = "url('https://www.transparenttextures.com/patterns/circuit-board.png')";
  } else if ([Trade.WELDING, Trade.PLUMBING, Trade.PEN_CAPPING].includes(trade)) {
      pattern = "url('https://www.transparenttextures.com/patterns/carbon-fibre.png')";
  } else if (trade === Trade.MASONRY) {
      pattern = "url('https://www.transparenttextures.com/patterns/wall-4-light.png')";
  } else if (trade === Trade.JOINERY) {
      pattern = "url('https://www.transparenttextures.com/patterns/wood-pattern.png')";
  } else if (trade === Trade.CULINARY) {
       pattern = "url('https://www.transparenttextures.com/patterns/diagmonds-light.png')";
  }
  return { backgroundImage: pattern };
};

export const Certificate: React.FC<CertificateProps> = ({ trade, result, onReset }) => {
  const [hash, setHash] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);
  const bgStyle = getBackgroundPattern(trade);

  useEffect(() => {
    const dataString = `${trade}-${result.score}-${result.timestamp}-${result.location?.lat || '0'}`;
    generateHash(dataString).then(h => setHash(h.substring(0, 16).toUpperCase()));
  }, [trade, result]);

  const handleDownload = async (format: 'png' | 'pdf') => {
    if (!certificateRef.current) return;
    setIsGenerating(true);
    
    try {
      // Small delay to ensure render
      await new Promise(r => setTimeout(r, 100));

      const canvas = await html2canvas(certificateRef.current, {
        scale: 2, // Higher quality
        useCORS: true, // Allow cross-origin images
        logging: false,
        backgroundColor: '#ffffff'
      });

      if (format === 'png') {
        const image = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = image;
        link.download = `Certificate-${trade.replace(/\s+/g, '_')}.png`;
        link.click();
      } else {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'px',
          format: [canvas.width, canvas.height]
        });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`Certificate-${trade.replace(/\s+/g, '_')}.pdf`);
      }
    } catch (err) {
      console.error("Generation failed", err);
      alert("Could not generate file. Please try printing instead.");
    } finally {
      setIsGenerating(false);
    }
  };

  // 1. FAIL STATE (Report Card)
  if (!result.pass) {
    return (
      <div className="w-full max-w-3xl mx-auto animate-fade-in-up mt-10 mb-20">
        <div className="bg-white rounded-3xl overflow-hidden shadow-2xl border-4 border-red-600">
           {/* Header */}
           <div className="bg-red-600 p-8 text-center text-white relative overflow-hidden">
              <div className="absolute inset-0 opacity-10" style={bgStyle}></div>
              <h1 className="text-4xl font-black uppercase tracking-widest mb-2 relative z-10">Exam Failed</h1>
              <p className="opacity-90 font-mono relative z-10">Score: {result.score}/100</p>
           </div>
           
           <div className="p-10">
              <div className="mb-8">
                 <h3 className="text-red-700 font-bold uppercase tracking-wide text-sm mb-2">Reason for Failure</h3>
                 <p className="text-2xl font-bold text-slate-900 leading-tight">
                    {result.failureReason || "Does not meet minimum competency standards."}
                 </p>
              </div>

              <div className="bg-red-50 p-6 rounded-xl border border-red-100 mb-8">
                  <h3 className="text-red-800 font-bold mb-2">Examiner Remarks</h3>
                  <p className="text-slate-700 whitespace-pre-line">{result.remarks}</p>
              </div>

              <button 
                onClick={onReset}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all"
              >
                Retake Exam
              </button>
           </div>
        </div>
      </div>
    );
  }

  // 2. PASS STATE (Certificate)
  return (
    <div className="w-full max-w-5xl mx-auto animate-fade-in-up mt-8 mb-20 px-4">
      
      {/* Certificate Container (Ref for Capture) */}
      <div 
        ref={certificateRef}
        className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 relative print:shadow-none print:border-2 print:border-slate-900"
      >
        {/* Decorative Header */}
        <div className="bg-slate-900 text-white p-12 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-20" style={bgStyle}></div>
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent to-slate-900/90"></div>
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-4 bg-white/10 backdrop-blur-sm p-3 rounded-full border border-white/20">
               <svg className="w-10 h-10 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            </div>
            <h2 className="text-4xl font-serif font-bold tracking-wider uppercase text-shadow-sm">Digital Skill Certificate</h2>
            <p className="text-blue-300 mt-2 font-medium tracking-wide">Verified Hands Platform • Official Credential</p>
          </div>
        </div>

        <div className="p-8 sm:p-12 relative bg-white">
          <div className="absolute inset-0 opacity-5 pointer-events-none" style={bgStyle}></div>
          
          {/* Main Content */}
          <div className="relative z-10">
            {/* User & Skill Info */}
            <div className="flex flex-col md:flex-row items-center justify-center mb-12 border-b border-slate-100 pb-12">
                {result.userFaceImage && (
                <div className="mb-6 md:mb-0 md:mr-8 flex-shrink-0">
                    <img 
                        src={result.userFaceImage} 
                        alt="Verified User" 
                        className="w-40 h-40 rounded-full object-cover border-8 border-slate-50 shadow-inner"
                    />
                </div>
                )}
                <div className="text-center md:text-left">
                    <p className="text-slate-500 uppercase tracking-widest text-xs font-bold mb-2">Certification Awarded For</p>
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 mb-2 leading-tight">{trade}</h1>
                    <p className="text-blue-600 font-bold text-lg flex items-center justify-center md:justify-start">
                        <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                        Mastery Verified by AI Proctor
                    </p>
                </div>
                
                {/* Stamp */}
                <div className="mt-8 md:mt-0 md:ml-auto transform rotate-[-12deg] opacity-80">
                    <div className="border-4 border-green-600 text-green-600 rounded-lg px-6 py-3 text-3xl font-black uppercase tracking-widest mix-blend-multiply border-double">
                        Passed
                    </div>
                </div>
            </div>

            {/* Official Report Card */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden mb-12">
                <div className="bg-slate-100 px-6 py-3 border-b border-slate-200 flex justify-between items-center">
                    <h3 className="font-bold text-slate-700 uppercase tracking-wide text-sm">Official Report Card</h3>
                    <span className="font-mono text-xs text-slate-500">ID: {hash}</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    {/* Grade */}
                    <div className="p-6 text-center">
                        <p className="text-xs text-slate-400 uppercase font-bold mb-1">Final Score</p>
                        <div className="text-5xl font-black text-slate-900">{result.score}<span className="text-2xl text-slate-400 font-normal">/100</span></div>
                        <p className="text-green-600 text-sm font-bold mt-1">Exceptional</p>
                    </div>

                    {/* General Remarks */}
                    <div className="p-6 col-span-2">
                        <p className="text-xs text-slate-400 uppercase font-bold mb-2">Examiner's Summary</p>
                        <p className="text-slate-700 text-sm leading-relaxed italic">
                            "{result.remarks}"
                        </p>
                    </div>
                </div>

                {/* Technical Line Items */}
                {result.technicalRemarks && result.technicalRemarks.length > 0 && (
                    <div className="border-t border-slate-200 bg-white p-6">
                        <p className="text-xs text-slate-400 uppercase font-bold mb-4">Technical Competencies Verified</p>
                        <div className="grid grid-cols-1 gap-3">
                            {result.technicalRemarks.map((remark, idx) => (
                                <div key={idx} className="flex items-start text-sm text-slate-700">
                                    <svg className="w-5 h-5 text-green-500 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                    <span>{remark}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-center text-xs text-slate-400 border-t border-slate-100 pt-6">
                <div className="flex items-center space-x-4 mb-4 sm:mb-0">
                    {hash && (
                        <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(hash)}`} 
                        alt="QR" 
                        className="w-12 h-12 border border-slate-200 p-0.5 rounded"
                        />
                    )}
                    <div>
                        <p className="uppercase font-bold text-slate-500">Verified Hands Platform</p>
                        <p>Authenticator: Gemini 3 Pro</p>
                    </div>
                </div>
                <div className="text-center sm:text-right">
                    <p>{new Date(result.timestamp).toLocaleDateString()} • {new Date(result.timestamp).toLocaleTimeString()}</p>
                    <p className="mt-1 max-w-xs">{result.securitySummary || "Session audited via autonomous snapshots."}</p>
                </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button 
          onClick={() => handleDownload('pdf')} 
          disabled={isGenerating}
          className="flex items-center px-6 py-3 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:bg-slate-800 transition-all disabled:opacity-50"
        >
          {isGenerating ? 'Generating...' : (
             <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                Download PDF
             </>
          )}
        </button>

        <button 
          onClick={() => handleDownload('png')} 
          disabled={isGenerating}
          className="flex items-center px-6 py-3 bg-white text-slate-700 border border-slate-200 font-bold rounded-xl hover:bg-slate-50 transition-all shadow-sm disabled:opacity-50"
        >
           <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
           Download JPEG
        </button>

        <button 
          onClick={onReset} 
          className="px-6 py-3 text-slate-500 font-medium hover:text-slate-800 transition-colors"
        >
          Verify Another Skill
        </button>
      </div>
    </div>
  );
};
