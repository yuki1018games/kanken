export type CategoryId =
  | 'yomi'
  | 'bushu'
  | 'jukugo'
  | 'yoji'
  | 'taigi_ruigi'
  | 'doon_dokun'
  | 'goji'
  | 'okurigana'
  | 'kakitori';

export type QuestionType = 'input_kana' | 'choice' | 'choice_fixed' | 'kakitori';

export type GradingMode = 'instant' | 'batch';

export type OrderMode = 'random' | 'weak_first' | 'sequential';

export type KakitoriMode = 'choice' | 'input';

export type ViewName = 'setup' | 'quiz' | 'result' | 'pool';

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  desc: string;
  instruction: string;
}

export interface Question {
  id: string;
  cat: CategoryId;
  type: QuestionType;
  prompt: string;
  target: string;
  answer: string;
  choices: string[];
  explanation: string;
  grade?: '3級' | '準2級';
}

export interface QuestionStat {
  attempts: number;
  correct: number;
  lastCorrect: boolean | null;
}

export interface ResultItem {
  qId: string;
  userAns: string;
  isCorrect: boolean;
}

export interface QuizResult {
  timestamp: number;
  gradingMode: GradingMode;
  items: ResultItem[];
}

export interface ActiveQuiz {
  questions: Question[];
  index: number;
  answers: Record<string, string>;
  checked: Record<string, boolean>;
  choicesMap: Record<string, string[]>;
  gradingMode: GradingMode;
  kakitoriMode: KakitoriMode;
}

export interface QuizConfig {
  count: string;
  order: OrderMode;
  grading: GradingMode;
  kakitoriMode: KakitoriMode;
}

export interface AppState {
  selectedCats: CategoryId[];
  statsByQId: Record<string, QuestionStat>;
  bookmarks: string[];
  sessionsCount: number;
  lastResult: QuizResult | null;
}
