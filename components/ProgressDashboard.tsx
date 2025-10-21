import React from 'react';
import type { ProgressData, Badge } from '../types';
import { Topic } from '../types';
import { BadgeIcon } from './icons';

interface ProgressDashboardProps {
    data: ProgressData;
    onClose: () => void;
    onReset: () => void;
}

const topicColors: { [key in Topic]: { bg: string, text: string } } = {
    [Topic.GRAMMAR]: { bg: 'bg-blue-500', text: 'text-blue-300' },
    [Topic.VOCABULARY]: { bg: 'bg-green-500', text: 'text-green-300' },
    [Topic.LISTENING]: { bg: 'bg-purple-500', text: 'text-purple-300' },
};

const badgeColors: {[key in Badge]: string} = {
    'Học Nhanh': 'bg-green-500',
    'Chuyên Gia Ngữ Pháp': 'bg-blue-500',
    'Thính Giả Chuyên Nghiệp': 'bg-purple-500',
    'Điểm Tuyệt Đối': 'bg-yellow-500',
    'Nhà Du Hành': 'bg-indigo-500',
};

const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return [
        h > 0 ? `${h} giờ` : '',
        m > 0 ? `${m} phút` : '',
        s > 0 ? `${s} giây` : '',
    ].filter(Boolean).join(' ') || '0 giây';
}

const BarChart: React.FC<{ data: ProgressData['statsByLevel'] }> = ({ data }) => {
    const levels = Object.keys(data).map(Number).sort((a, b) => a - b);
    if (levels.length === 0) return <p className="text-gray-400 text-center col-span-full">Chưa có dữ liệu cấp độ.</p>;
    
    return (
        <div className="grid grid-cols-5 gap-4 items-end h-48 p-4">
            {levels.map(level => {
                const stats = data[level];
                const accuracy = stats.totalQuestions > 0 ? (stats.correctAnswers / stats.totalQuestions) * 100 : 0;
                return (
                    <div key={level} className="text-center flex flex-col items-center justify-end h-full">
                        <div className="w-full h-full flex items-end">
                             <div 
                                className="w-full bg-yellow-400 rounded-t-md hover:bg-yellow-300 transition-all duration-300"
                                style={{ height: `${accuracy}%` }}
                                title={`Độ chính xác: ${accuracy.toFixed(0)}%`}
                            >
                            </div>
                        </div>
                        <p className="text-sm font-bold mt-2">{`Cấp ${level}`}</p>
                    </div>
                );
            })}
        </div>
    );
};


const DonutChart: React.FC<{ data: ProgressData['statsByTopic'] }> = ({ data }) => {
    const topics = Object.keys(data) as Topic[];
    if (topics.length === 0) return <p className="text-gray-400 text-center">Chưa có dữ liệu chủ đề.</p>;

    const totalAnswers = topics.reduce((sum, topic) => sum + (data[topic]?.totalQuestions || 0), 0);
    if (totalAnswers === 0) return <p className="text-gray-400 text-center">Chưa có dữ liệu chủ đề.</p>;

    let accumulatedPercentage = 0;
    const gradients = topics.map(topic => {
        const stats = data[topic]!;
        const percentage = (stats.totalQuestions / totalAnswers) * 100;
        const color = topicColors[topic].bg.replace('bg-', '');
        const gradientPart = `${color} ${accumulatedPercentage}% ${accumulatedPercentage + percentage}%`;
        accumulatedPercentage += percentage;
        return gradientPart;
    });

    return (
        <div className="flex flex-col md:flex-row items-center gap-6">
            <div 
                className="w-40 h-40 rounded-full" 
                style={{ background: `conic-gradient(${gradients.join(', ')})` }}
                role="img"
                aria-label="Biểu đồ tròn thể hiện tỷ lệ câu hỏi theo chủ đề"
            >
            </div>
            <div className="flex flex-col gap-2">
                {topics.map(topic => {
                    const stats = data[topic]!;
                    const accuracy = stats.totalQuestions > 0 ? (stats.correctAnswers / stats.totalQuestions) * 100 : 0;
                    return (
                        <div key={topic} className="flex items-center">
                            <span className={`w-4 h-4 rounded-sm mr-2 ${topicColors[topic].bg}`}></span>
                            <span className="font-bold">{topic}:</span>
                            <span className="ml-auto pl-4">{`${stats.correctAnswers}/${stats.totalQuestions} (${accuracy.toFixed(0)}%)`}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};


const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ data, onClose, onReset }) => {
    const totalScore = Object.values(data.statsByLevel).reduce((sum, level) => sum + (level.correctAnswers * 10), 0);

    return (
        <div className="w-full max-w-4xl mx-auto p-6 bg-black bg-opacity-50 rounded-2xl shadow-2xl text-white backdrop-blur-md animate-fade-in-up">
            <div className="flex justify-between items-center mb-6 border-b border-white/20 pb-4">
                <h1 className="text-3xl font-bold text-yellow-300">Bảng tiến độ</h1>
                <button onClick={onClose} className="px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20">&times; Đóng</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Level Performance */}
                <div className="bg-white/5 p-4 rounded-lg">
                    <h2 className="text-xl font-bold mb-2">Điểm trung bình mỗi cấp độ</h2>
                    <BarChart data={data.statsByLevel} />
                </div>
                {/* Topic Performance */}
                <div className="bg-white/5 p-4 rounded-lg">
                    <h2 className="text-xl font-bold mb-4">Thành tích theo chủ đề</h2>
                    <DonutChart data={data.statsByTopic} />
                </div>
                 {/* Overall Stats */}
                <div className="bg-white/5 p-4 rounded-lg col-span-1 md:col-span-2">
                    <h2 className="text-xl font-bold mb-4">Thống kê tổng quan</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
                        <div>
                            <p className="text-sm text-gray-400">Tổng điểm</p>
                            <p className="text-3xl font-bold text-yellow-300">{totalScore}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Tổng thời gian chơi</p>
                            <p className="text-3xl font-bold">{formatTime(data.totalPlayTime)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Huy hiệu đạt được</p>
                            <p className="text-3xl font-bold">{data.badges.length}</p>
                        </div>
                    </div>
                     {data.badges.length > 0 && <div className="mt-4 flex flex-wrap gap-2 justify-center">
                        {data.badges.map(badge => (
                             <div key={badge} className={`flex items-center gap-2 text-sm font-semibold px-3 py-1 rounded-full ${badgeColors[badge]}`}>
                                <BadgeIcon className="h-4 w-4" />
                                {badge}
                             </div>
                        ))}
                    </div>}
                </div>
            </div>
             <div className="mt-6 border-t border-white/20 pt-4 flex justify-end">
                <button 
                    onClick={onReset} 
                    className="px-4 py-2 bg-red-600/50 text-white rounded-lg hover:bg-red-600/80 transition-colors text-sm"
                >
                    Xóa tiến độ
                </button>
            </div>
             <style>{`
                @keyframes fade-in-up {
                  from { opacity: 0; transform: translateY(20px); }
                  to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                  animation: fade-in-up 0.4s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

export default ProgressDashboard;
