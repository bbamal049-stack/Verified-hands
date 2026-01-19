
import React, { useState, useEffect } from 'react';
import { Trade, QuizQuestion, Country } from '../types';
import { generateQuiz } from '../services/geminiService';

interface SkillQuizProps {
  trade: Trade;
  country: Country;
  onPass: () => void;
}

export const SkillQuiz: React.FC<SkillQuizProps> = ({ trade, country, onPass }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const initQuiz = async () => {
    setLoading(true);
    setError(null);
    setQuestions([]);
    setCurrentIdx(0);
    setScore(0);
    setShowResult(false);
    setSelectedOption(null);

    try {
      const qs = await generateQuiz(trade, country);
      setQuestions(qs);
    } catch (e) {
      setError("Failed to generate quiz. AI service may be busy.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initQuiz();
  }, [trade, country]);

  const handleAnswer = (optionIdx: number) => {
    setSelectedOption(optionIdx);
    
    // Brief delay to show selection
    setTimeout(() => {
      const isCorrect = optionIdx === questions[currentIdx].correctAnswer;
      if (isCorrect) {
        setScore(prev => prev + 1);
      }

      if (currentIdx + 1 < questions.length) {
        setCurrentIdx(prev => prev + 1);
        setSelectedOption(null);
      } else {
        setShowResult(true);
      }
    }, 400);
  };

  if (loading) {
    return (
        <div className="bg-white rounded-3xl shadow-xl p-12 max-w-2xl mx-auto text-center animate-fade-in-up">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-6"></div>
            <h2 className="text-xl font-bold text-slate-900">Generating Assessment...</h2>
            <p className="text-slate-500 mt-2">Consulting the {trade} knowledge base for {country}...</p>
        </div>
    );
  }

  if (error) {
    return (
        <div className="bg-white rounded-3xl shadow-xl p-12 max-w-2xl mx-auto text-center">
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">{error}</h2>
            <button 
              onClick={initQuiz}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
            >
                Try Again
            </button>
        </div>
    );
  }

  if (showResult) {
    const isPass = score >= 2;
    return (
      <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-12 max-w-2xl mx-auto text-center animate-fade-in-up">
        <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 ${isPass ? 'bg-green-100' : 'bg-red-100'}`}>
          {isPass ? (
             <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          ) : (
             <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          )}
        </div>
        
        <h2 className={`text-3xl font-bold mb-2 ${isPass ? 'text-green-700' : 'text-red-700'}`}>
          {isPass ? 'Knowledge Check Passed' : 'Knowledge Check Failed'}
        </h2>
        <p className="text-slate-500 text-lg mb-8">
          You scored <span className="font-bold text-slate-900">{score} / {questions.length}</span>
        </p>

        {isPass ? (
          <button 
            onClick={onPass}
            className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:bg-slate-800 transition-all"
          >
            Proceed to Identity Verification
          </button>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">
              You must answer at least 2 questions correctly to proceed.
            </p>
            <button 
              onClick={initQuiz}
              className="w-full py-4 bg-white text-slate-700 border border-slate-300 font-bold rounded-xl hover:bg-slate-50 transition-all"
            >
              Retake Quiz
            </button>
          </div>
        )}
      </div>
    );
  }

  const currentQ = questions[currentIdx];

  return (
    <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-12 max-w-2xl mx-auto animate-fade-in-up">
      <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
        <h2 className="text-xl font-bold text-slate-900">Pre-Upload Assessment ({country})</h2>
        <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          Question {currentIdx + 1} / {questions.length}
        </span>
      </div>

      <div className="mb-8">
        <h3 className="text-lg sm:text-xl font-medium text-slate-800 leading-relaxed">
          {currentQ.question}
        </h3>
      </div>

      <div className="space-y-3">
        {currentQ.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => handleAnswer(i)}
            disabled={selectedOption !== null}
            className={`
              w-full text-left p-4 rounded-xl border-2 transition-all font-medium
              ${selectedOption === i 
                ? 'border-blue-500 bg-blue-50 text-blue-700' 
                : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50 text-slate-700'
              }
            `}
          >
            <span className="inline-block w-6 h-6 rounded-full border border-slate-300 text-xs text-slate-500 text-center leading-5 mr-3 bg-white">
              {String.fromCharCode(65 + i)}
            </span>
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};
