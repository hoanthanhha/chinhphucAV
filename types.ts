export enum QuestionType {
  MCQ = 'MCQ',
  LISTENING = 'LISTENING',
}

export enum Topic {
    GRAMMAR = 'Grammar',
    VOCABULARY = 'Vocabulary',
    LISTENING = 'Listening',
}

export interface BaseQuestion {
  question: string;
  answer: string;
  type: QuestionType;
  topic: Topic;
}

export interface MCQQuestion extends BaseQuestion {
  type: QuestionType.MCQ;
  options: string[];
}

export interface ListeningQuestion extends BaseQuestion {
  type: QuestionType.LISTENING;
  audioText: string;
  options: string[];
}

export type Question = MCQQuestion | ListeningQuestion;

export type GameState = 'start' | 'loading' | 'playing' | 'feedback' | 'level-complete' | 'game-over' | 'progress';

export enum Badge {
  QuickLearner = 'Học Nhanh',
  GrammarGuru = 'Chuyên Gia Ngữ Pháp',
  ListeningPro = 'Thính Giả Chuyên Nghiệp',
  PerfectScore = 'Điểm Tuyệt Đối',
  Voyager = 'Nhà Du Hành',
}

export interface ProgressData {
  statsByLevel: {
    [level: number]: {
      totalQuestions: number;
      correctAnswers: number;
      totalTimeSpent: number; // in seconds
    };
  };
  statsByTopic: {
    [topic in Topic]?: {
      totalQuestions: number;
      correctAnswers: number;
    };
  };
  totalPlayTime: number; // in seconds
  badges: Badge[];
}
