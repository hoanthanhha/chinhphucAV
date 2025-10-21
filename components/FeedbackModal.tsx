
import React from 'react';
import { CheckCircleIcon, XCircleIcon, SparklesIcon } from './icons';

interface FeedbackModalProps {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  onNext: () => void;
  isLoadingExplanation: boolean;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isCorrect, correctAnswer, explanation, onNext, isLoadingExplanation }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50">
      <div className={`w-full max-w-2xl p-8 rounded-2xl shadow-2xl text-white transform transition-all duration-300 scale-95 animate-fade-in-up ${isCorrect ? 'bg-gradient-to-br from-green-600 to-teal-700' : 'bg-gradient-to-br from-red-600 to-orange-700'}`}>
        <div className="flex flex-col items-center text-center">
          {isCorrect ? (
            <CheckCircleIcon className="h-20 w-20 text-yellow-300 mb-4" />
          ) : (
            <XCircleIcon className="h-20 w-20 text-yellow-300 mb-4" />
          )}
          <h2 className="text-4xl font-bold mb-2">{isCorrect ? 'Chính xác!' : 'Chưa đúng rồi!'}</h2>
          {!isCorrect && <p className="text-lg mb-6">Đáp án đúng là: <span className="font-bold text-yellow-300">{correctAnswer}</span></p>}
          
          <div className="w-full p-4 bg-black bg-opacity-20 rounded-lg my-4 text-left">
            <div className="flex items-center mb-2">
              <SparklesIcon className="h-6 w-6 text-yellow-300 mr-2" />
              <h3 className="text-lg font-bold">Giải thích từ AI:</h3>
            </div>
            {isLoadingExplanation ? (
              <div className="flex items-center space-x-2">
                <div className="animate-pulse bg-white/20 h-4 w-4 rounded-full"></div>
                <div className="animate-pulse bg-white/20 h-4 w-3/4 rounded-md"></div>
              </div>
            ) : (
              <p className="text-base">{explanation}</p>
            )}
          </div>

          <button
            onClick={onNext}
            className="mt-6 w-full py-3 bg-yellow-400 text-gray-900 font-bold rounded-lg text-lg hover:bg-yellow-500 transition-transform transform hover:scale-105"
          >
            Câu tiếp theo
          </button>
        </div>
      </div>
      {/* Fix: Removed the non-standard "jsx" prop from the style tag to resolve TypeScript error. */}
      <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-fade-in-up {
          animation: fade-in-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default FeedbackModal;