export type AnswerOption = {
  id: string;
  text: string;
  correct: boolean;
};

export type QuizQuestion = {
  id: string;
  category: string;
  question: string;
  timeLimit: number;
  explanation?: string;
  answers: AnswerOption[];
};

export type Quiz = {
  id: string;
  title: string;
  subtitle?: string;
  language: string;
  defaultTimeLimit: number;
  questions: QuizQuestion[];
};

export type GamePhase =
  | "lobby"
  | "ready"
  | "countdown"
  | "bonus"
  | "question"
  | "reveal"
  | "leaderboard"
  | "finished";

export type PublicAnswer = {
  id: string;
  text: string;
  correct?: boolean;
};

export type PublicQuestion = {
  id: string;
  category: string;
  question: string;
  timeLimit: number;
  index: number;
  total: number;
  explanation?: string;
  bonus: boolean;
  answers: PublicAnswer[];
};

export type PublicPlayer = {
  id: string;
  name: string;
  avatar: string;
  score: number;
  ready: boolean;
  answered: boolean;
  lastCorrect: boolean | null;
  lastPoints: number;
  rank: number;
};

export type PublicAwardWinner = {
  id: string;
  name: string;
  avatar: string;
};

export type PublicAward = {
  id: string;
  title: string;
  line: string;
  detail: string;
  winners: PublicAwardWinner[];
};

export type ReactionValue = "up" | "down";

export type PublicReaction = {
  id: string;
  playerId: string;
  name: string;
  avatar: string;
  value: ReactionValue;
  at: number;
};

export type PublicGameState = {
  pin: string;
  phase: GamePhase;
  theme: "kahoot" | "seventies";
  quizTitle: string;
  playerCount: number;
  readyCount: number;
  players: PublicPlayer[];
  question: PublicQuestion | null;
  questionStartedAt: number | null;
  countdownEndsAt: number | null;
  bonusEndsAt: number | null;
  autoAdvance: boolean;
  revealEndsAt: number | null;
  leaderboardEndsAt: number | null;
  awards: PublicAward[];
  reactions: PublicReaction[];
  serverNow: number;
    you?: {
    id: string;
    name: string;
    avatar: string;
    score: number;
    ready: boolean;
    answered: boolean;
    canAnswer: boolean;
    selectedAnswerId: string | null;
    lastCorrect: boolean | null;
    lastPoints: number;
    rank: number;
    reaction: ReactionValue | null;
  };
};

export const ANSWER_STYLES = [
  { key: "red", bg: "#e21b3c", shape: "triangle" },
  { key: "blue", bg: "#1368ce", shape: "diamond" },
  { key: "yellow", bg: "#d89e00", shape: "circle" },
  { key: "green", bg: "#26890c", shape: "square" },
] as const;
