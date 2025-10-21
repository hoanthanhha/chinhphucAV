
import React, { useState, useEffect, useRef } from 'react';
import type { Question } from '../types';
import { QuestionType } from '../types';
import { generateAudio } from '../services/geminiService';
import { PlayIcon } from './icons';

// Fix: Add helper functions to decode and play raw PCM audio data from the Gemini API, as it cannot be used directly in an <audio> element.
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

interface QuestionDisplayProps {
  question: Question;
  onAnswer: (answer: string) => void;
  questionNumber: number;
  totalQuestions: number;
}

const QuestionDisplay: React.FC<QuestionDisplayProps> = ({ question, onAnswer, questionNumber, totalQuestions }) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    // Fix: Initialize AudioContext for Web Audio API playback.
    if (typeof window !== 'undefined' && !audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    setSelectedOption(null);
    setAudioBuffer(null);
    if (question.type === QuestionType.LISTENING) {
      setIsAudioLoading(true);
      generateAudio(question.audioText)
        .then(async (base64Audio) => {
            // Fix: Decode the base64 audio data and create an AudioBuffer.
            if (base64Audio && audioContextRef.current) {
                const audioData = decode(base64Audio);
                const buffer = await decodeAudioData(audioData, audioContextRef.current, 24000, 1);
                setAudioBuffer(buffer);
            }
        })
        .finally(() => setIsAudioLoading(false));
    }
  }, [question]);

  const handleOptionClick = (option: string) => {
    setSelectedOption(option);
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedOption) {
      onAnswer(selectedOption);
    }
  };

  const playAudio = () => {
    // Fix: Play the decoded audio using the Web Audio API.
    if (audioBuffer && audioContextRef.current) {
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        source.start();
    }
  }

  const renderMCQ = () => (
    (question.type === QuestionType.MCQ || question.type === QuestionType.LISTENING) && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {question.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleOptionClick(option)}
            className={`p-4 rounded-lg text-left transition-all duration-200 border-2 ${
              selectedOption === option
                ? 'bg-yellow-400 border-yellow-500 text-gray-900 scale-105'
                : 'bg-white/10 border-transparent hover:bg-white/20'
            }`}
          >
            <span className="font-bold mr-2">{String.fromCharCode(65 + index)}.</span>
            {option}
          </button>
        ))}
      </div>
    )
  );
  
  return (
    <div className="w-full max-w-4xl mx-auto p-8 bg-black bg-opacity-30 rounded-2xl shadow-2xl text-white backdrop-blur-sm">
        <div className="flex justify-between items-center mb-4 text-yellow-300">
            <h2 className="text-xl font-bold">Câu hỏi</h2>
            <p className="text-lg font-semibold">{questionNumber} / {totalQuestions}</p>
        </div>
        <p className="text-2xl font-medium mb-6 min-h-[6rem]">{question.question}</p>
      
        {question.type === QuestionType.LISTENING && (
            <div className="mb-6">
                <button 
                    onClick={playAudio} 
                    disabled={isAudioLoading || !audioBuffer}
                    className="flex items-center space-x-2 px-4 py-2 bg-pink-500 hover:bg-pink-600 rounded-lg disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
                >
                    {isAudioLoading ? (
                        <>
                            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                            <span>Đang tạo âm thanh...</span>
                        </>
                    ) : (
                        <>
                            <PlayIcon className="h-6 w-6"/>
                            <span>Nghe hội thoại</span>
                        </>
                    )}
                </button>
                {/* Fix: Removed the hidden <audio> element as playback is now handled by Web Audio API. */}
            </div>
        )}
      
        <form onSubmit={handleSubmit}>
            {renderMCQ()}
            <div className="mt-8 flex justify-end">
            <button
                type="submit"
                disabled={!selectedOption}
                className="px-8 py-3 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-transform transform hover:scale-105 disabled:bg-gray-500 disabled:cursor-not-allowed disabled:scale-100"
            >
                Trả lời
            </button>
            </div>
        </form>
    </div>
  );
};

export default QuestionDisplay;