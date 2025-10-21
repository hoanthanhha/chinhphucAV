import React from 'react';
// Fix: Changed 'import type' to a regular import because the Badge enum is used as a value.
import { Badge } from '../types';
import { BadgeIcon, ChartBarIcon } from './icons';

interface HeaderProps {
    level: number;
    score: number;
    badges: Badge[];
    onViewProgress: () => void;
}

const badgeColors: {[key in Badge]: string} = {
    [Badge.QuickLearner]: 'bg-green-500',
    [Badge.GrammarGuru]: 'bg-blue-500',
    [Badge.ListeningPro]: 'bg-purple-500',
    [Badge.PerfectScore]: 'bg-yellow-500',
    [Badge.Voyager]: 'bg-indigo-500',
};


const Header: React.FC<HeaderProps> = ({ level, score, badges, onViewProgress }) => {
    return (
        <header className="p-4 bg-black bg-opacity-20 rounded-xl shadow-lg w-full max-w-4xl mx-auto mb-6 flex justify-between items-center">
            <div className="flex items-center space-x-6 text-white">
                <div className="text-center">
                    <div className="text-sm font-bold text-yellow-300">CẤP ĐỘ</div>
                    <div className="text-3xl font-bold">{level}</div>
                </div>
                 <div className="text-center">
                    <div className="text-sm font-bold text-yellow-300">ĐIỂM</div>
                    <div className="text-3xl font-bold">{score}</div>
                </div>
            </div>
            <div className="flex items-center space-x-2">
                {badges.map(badge => (
                    <div key={badge} className="group relative">
                        <div className={`${badgeColors[badge]} p-2 rounded-full`}>
                            <BadgeIcon className="h-6 w-6 text-white" />
                        </div>
                        <div className="absolute bottom-full right-0 mb-2 w-max px-2 py-1 text-xs text-white bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            {badge}
                        </div>
                    </div>
                ))}
                 <button onClick={onViewProgress} className="group relative bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors">
                    <ChartBarIcon className="h-6 w-6 text-white"/>
                    <div className="absolute bottom-full right-0 mb-2 w-max px-2 py-1 text-xs text-white bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        Tiến độ
                    </div>
                </button>
            </div>
        </header>
    );
};

export default Header;