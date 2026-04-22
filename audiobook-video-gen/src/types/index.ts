export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
  score?: number;
}

export interface ProcessedWord {
  word: string;
  start: number;
  end: number;
  chunkIndex: number;
  wordIndex: number;
  normalized: string;
}

export interface AppState {
  timestamps: WordTimestamp[];
  scriptChunks: string[][];
  audioFile: File | null;
  audioUrl: string | null;
  processedWords: ProcessedWord[];
  wordMap: Map<string, ProcessedWord[]>;
}

export type WordStatus = "past" | "current" | "future";

export type TransitionType = "fade" | "slide" | "zoom";

export interface Theme {
  background: string;
  pastColor: string;
  currentColor: string;
  futureColor: string;
  fontFamily: string;
  fontSize: number;
}

export const DEFAULT_THEME: Theme = {
  background: "#0a0a0a",
  pastColor: "#045496ff",
  currentColor: "#1882daff",
  futureColor: "#888888",
  fontFamily: "Georgia, serif",
  fontSize: 48,
};
