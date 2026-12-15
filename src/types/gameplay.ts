import type { DifficultyKey } from './song';

export type JudgmentType = 'perfect' | 'great' | 'good' | 'miss';

export type Grade = 'S+' | 'S' | 'A' | 'B' | 'C' | 'D';

export interface JudgmentCounts {
  perfect: number;
  great: number;
  good: number;
  miss: number;
}

export interface LiveHudState {
  score: number;
  combo: number;
  maxCombo: number;
  multiplier: number;
  feverActive: boolean;
  accuracy: number;
  progress: number;
  lastJudgment: JudgmentType | null;
  lastJudgmentDeltaMs: number | null;
}

export interface RunResult {
  songId: string;
  songTitle: string;
  difficulty: DifficultyKey;
  score: number;
  maxCombo: number;
  accuracy: number;
  grade: Grade;
  counts: JudgmentCounts;
  completed: boolean;
  xpEarned: number;
  timestamp: number;
  isDailyChallenge?: boolean;
}
