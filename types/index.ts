export interface PDF {
  _id: string;
  filename: string;
  filepath?: string;
  text: string;
  numPages: number;
  uploadedAt: Date;
  size: number;
}

export interface Question {
  type: 'mcq' | 'saq' | 'laq';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  pageNumber?: number;
}

export interface QuizAttempt {
  _id: string;
  pdfId: string;
  questionType: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  results: QuizResult[];
  submittedAt: Date;
}

export interface QuizResult {
  question: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface UserProgress {
  _id: string;
  pdfId: string;
  attempts: AttemptSummary[];
  totalAttempts: number;
}

export interface AttemptSummary {
  score: number;
  date: Date;
  questionType: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Chat {
  _id: string;
  pdfId: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface YouTubeVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  url: string;
}