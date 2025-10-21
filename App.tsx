import React, { useState, useEffect, useCallback } from 'react';
import type { Question, GameState, Badge, ProgressData } from './types';
import { Topic } from './types';
import { generateMCQQuestions, generateListeningQuestion, generateExplanation } from './services/geminiService';
import Loader from './components/Loader';
import Header from './components/Header';
import QuestionDisplay from './components/QuestionDisplay';
import FeedbackModal from './components/FeedbackModal';
import ProgressDashboard from './components/ProgressDashboard';
import { TrophyIcon, SparklesIcon, ChartBarIcon } from './components/icons';

const MAX_LEVELS = 5;
const POINTS_PER_CORRECT_ANSWER = 10;
const PROGRESS_STORAGE_KEY = 'englishAdventureProgress';

const initialProgressData: ProgressData = {
    statsByLevel: {},
    statsByTopic: {},
    totalPlayTime: 0,
    badges: [],
};

const App: React.FC = () => {
    const [gameState, setGameState] = useState<GameState>('start');
    const [level, setLevel] = useState(1);
    const [score, setScore] = useState(0);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [userAnswer, setUserAnswer] = useState<string | null>(null);
    const [explanation, setExplanation] = useState('');
    const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
    const [levelCorrectAnswers, setLevelCorrectAnswers] = useState(0);
    const [questionStartTime, setQuestionStartTime] = useState(0);
    
    const [progressData, setProgressData] = useState<ProgressData>(initialProgressData);

    useEffect(() => {
        try {
            const savedProgress = localStorage.getItem(PROGRESS_STORAGE_KEY);
            if (savedProgress) {
                setProgressData(JSON.parse(savedProgress));
            }
        } catch (error) {
            console.error("Could not load progress data:", error);
            setProgressData(initialProgressData);
        }
    }, []);

    const updateProgress = useCallback((updater: (prev: ProgressData) => ProgressData) => {
        setProgressData(prev => {
            const newState = updater(prev);
            try {
                localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(newState));
            } catch (error) {
                console.error("Could not save progress data:", error);
            }
            return newState;
        });
    }, []);

    const loadQuestions = useCallback(async (currentLevel: number) => {
        setGameState('loading');
        try {
            const mcqs = await generateMCQQuestions(currentLevel);
            const listeningQ = await generateListeningQuestion(currentLevel);
            const allQuestions = [...mcqs, listeningQ].sort(() => Math.random() - 0.5);
            setQuestions(allQuestions);
            setCurrentQuestionIndex(0);
            setLevelCorrectAnswers(0);
            setGameState('playing');
        } catch (error) {
            console.error("Failed to load questions:", error);
            setGameState('start'); 
        }
    }, []);

    useEffect(() => {
        if (gameState === 'playing') {
            setQuestionStartTime(Date.now());
        }
    }, [gameState, currentQuestionIndex]);

    const handleStartGame = () => {
        setLevel(1);
        setScore(0);
        loadQuestions(1);
    };
    
    const handleNextLevel = () => {
        const nextLevel = level + 1;
        if (nextLevel <= MAX_LEVELS) {
            setLevel(nextLevel);
            loadQuestions(nextLevel);
        } else {
            setGameState('game-over');
        }
    };
    
    const handleAnswer = (answer: string) => {
        const timeSpent = (Date.now() - questionStartTime) / 1000; // in seconds
        setUserAnswer(answer);
        setGameState('feedback');
        setIsLoadingExplanation(true);
        
        const currentQuestion = questions[currentQuestionIndex];
        const isCorrect = answer === currentQuestion.answer;

        if(isCorrect) {
            setScore(prev => prev + POINTS_PER_CORRECT_ANSWER);
            setLevelCorrectAnswers(prev => prev + 1);
        }

        updateProgress(prev => {
            const newStats = { ...prev };
            // Level stats
            const levelStats = newStats.statsByLevel[level] || { totalQuestions: 0, correctAnswers: 0, totalTimeSpent: 0 };
            levelStats.totalQuestions += 1;
            levelStats.correctAnswers += isCorrect ? 1 : 0;
            levelStats.totalTimeSpent += timeSpent;
            newStats.statsByLevel[level] = levelStats;

            // Topic stats
            const topic = currentQuestion.topic;
            const topicStats = newStats.statsByTopic[topic] || { totalQuestions: 0, correctAnswers: 0 };
            topicStats.totalQuestions += 1;
            topicStats.correctAnswers += isCorrect ? 1 : 0;
            newStats.statsByTopic[topic] = topicStats;

            // Total time
            newStats.totalPlayTime += timeSpent;
            
            return newStats;
        });

        generateExplanation(currentQuestion.question, answer, currentQuestion.answer)
            .then(exp => setExplanation(exp))
            .finally(() => setIsLoadingExplanation(false));
    };
    
    const handleNextQuestion = () => {
        setExplanation('');
        setUserAnswer(null);

        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
            setGameState('playing');
        } else {
            const newBadges: Badge[] = [];
            if(levelCorrectAnswers === questions.length) newBadges.push("Điểm Tuyệt Đối" as Badge);
            if(level > 2) newBadges.push("Nhà Du Hành" as Badge);

            if(newBadges.length > 0) {
                 updateProgress(prev => ({
                    ...prev,
                    badges: [...new Set([...prev.badges, ...newBadges])]
                }));
            }
            setGameState('level-complete');
        }
    };

    const handleViewProgress = () => setGameState('progress');
    const handleCloseProgress = () => setGameState('start');

    const handleResetProgress = () => {
        if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ tiến độ và bắt đầu lại không?")) {
            try {
                localStorage.removeItem(PROGRESS_STORAGE_KEY);
                setProgressData(initialProgressData);
                alert("Đã xóa tiến độ. Bắt đầu lại nào!");
            } catch (error) {
                 console.error("Could not reset progress data:", error);
            }
        }
    }

    const currentQuestion = questions[currentQuestionIndex];

    const renderContent = () => {
        switch (gameState) {
            case 'start':
                return (
                    <div className="text-center text-white">
                        <h1 className="text-6xl font-bold mb-4 animate-fade-in-down">Hành Trình Chinh Phục Tiếng Anh</h1>
                        <p className="text-xl mb-8 animate-fade-in-up">Sẵn sàng cho thử thách và nâng cao kỹ năng của bạn!</p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <button 
                                onClick={handleStartGame}
                                className="px-10 py-4 bg-yellow-400 text-gray-900 font-bold rounded-lg text-xl hover:bg-yellow-500 transition-transform transform hover:scale-105"
                            >
                                Bắt đầu hành trình
                            </button>
                             <button 
                                onClick={handleViewProgress}
                                className="flex items-center justify-center gap-2 px-10 py-4 bg-white/10 text-white font-bold rounded-lg text-xl hover:bg-white/20 transition-transform transform hover:scale-105"
                            >
                                <ChartBarIcon className="h-6 w-6"/>
                                Tiến độ
                            </button>
                        </div>
                    </div>
                );
            case 'loading':
                return <Loader message={`Đang chuẩn bị câu hỏi cấp độ ${level}...`} />;
            case 'playing':
                return (
                    <>
                        <Header level={level} score={score} badges={progressData.badges} onViewProgress={handleViewProgress} />
                        <QuestionDisplay 
                            question={currentQuestion}
                            onAnswer={handleAnswer}
                            questionNumber={currentQuestionIndex + 1}
                            totalQuestions={questions.length}
                        />
                    </>
                );
            case 'feedback':
                return (
                    <>
                        <Header level={level} score={score} badges={progressData.badges} onViewProgress={handleViewProgress} />
                        <div className="opacity-20">
                            <QuestionDisplay 
                                question={currentQuestion}
                                onAnswer={() => {}}
                                questionNumber={currentQuestionIndex + 1}
                                totalQuestions={questions.length}
                            />
                        </div>
                        <FeedbackModal 
                            isCorrect={userAnswer === currentQuestion.answer}
                            correctAnswer={currentQuestion.answer}
                            explanation={explanation}
                            onNext={handleNextQuestion}
                            isLoadingExplanation={isLoadingExplanation}
                        />
                    </>
                );
            case 'level-complete':
                return (
                    <div className="text-center text-white p-8 bg-black bg-opacity-30 rounded-2xl shadow-2xl max-w-lg mx-auto">
                        <TrophyIcon className="h-24 w-24 text-yellow-300 mx-auto mb-4" />
                        <h2 className="text-4xl font-bold mb-2">Hoàn thành Cấp độ {level}!</h2>
                        <p className="text-xl mb-6">Bạn đã ghi được <span className="font-bold text-yellow-300">{levelCorrectAnswers * POINTS_PER_CORRECT_ANSWER}</span> điểm ở cấp độ này.</p>
                        <button
                            onClick={handleNextLevel}
                            className="w-full px-8 py-4 bg-green-500 font-bold rounded-lg text-xl hover:bg-green-600 transition-transform transform hover:scale-105"
                        >
                            {level < MAX_LEVELS ? 'Cấp độ tiếp theo' : 'Xem kết quả'}
                        </button>
                    </div>
                );
            case 'game-over':
                 return (
                    <div className="text-center text-white p-8 bg-black bg-opacity-30 rounded-2xl shadow-2xl max-w-lg mx-auto">
                        <SparklesIcon className="h-24 w-24 text-yellow-300 mx-auto mb-4" />
                        <h2 className="text-4xl font-bold mb-2">Chúc mừng!</h2>
                        <p className="text-xl mb-4">Bạn đã hoàn thành cuộc hành trình!</p>
                        <p className="text-2xl font-bold mb-8">Tổng điểm: <span className="text-yellow-300 text-4xl">{score}</span></p>
                         <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <button
                                onClick={handleStartGame}
                                className="w-full px-8 py-4 bg-yellow-400 text-gray-900 font-bold rounded-lg text-xl hover:bg-yellow-500 transition-transform transform hover:scale-105"
                            >
                                Chơi lại
                            </button>
                             <button
                                onClick={handleViewProgress}
                                className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-white/10 text-white font-bold rounded-lg text-xl hover:bg-white/20 transition-transform transform hover:scale-105"
                            >
                                <ChartBarIcon className="h-6 w-6"/>
                                Xem tiến độ
                            </button>
                        </div>
                    </div>
                );
            case 'progress':
                return <ProgressDashboard data={progressData} onClose={handleCloseProgress} onReset={handleResetProgress} />;
            default:
                return null;
        }
    };

    return (
        <main className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col items-center justify-center p-4">
            {renderContent()}
        </main>
    );
};

export default App;
