import type {
  JudgmentCounts,
  JudgmentType,
  LiveHudState,
  RunResult,
} from '../../types/gameplay';
import type { DifficultyKey } from '../../types/song';
import {
  HOLD_TICK_BASE_POINTS,
  calculateAccuracy,
  calculateGrade,
  calculateXpEarned,
  getComboMultiplier,
  isFeverCombo,
  scoreForJudgment,
} from '../../utils/scoring';

export class ScoreManager {
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private counts: JudgmentCounts = {
    perfect: 0,
    great: 0,
    good: 0,
    miss: 0,
  };
  private lastJudgment: JudgmentType | null = null;
  private lastJudgmentDeltaMs: number | null = null;

  applyJudgment(judgment: JudgmentType, deltaMs: number | null = null): void {
    this.counts[judgment] += 1;
    this.lastJudgment = judgment;
    this.lastJudgmentDeltaMs = deltaMs;

    if (judgment === 'miss') {
      this.combo = 0;
      return;
    }

    this.combo += 1;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    this.score += scoreForJudgment(judgment, this.combo);
  }

  addHoldTick(): void {
    if (this.combo <= 0) return;
    this.score += HOLD_TICK_BASE_POINTS * getComboMultiplier(this.combo);
  }

  getHudState(progress: number): LiveHudState {
    return {
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      multiplier: getComboMultiplier(this.combo),
      feverActive: isFeverCombo(this.combo),
      accuracy: calculateAccuracy(this.counts),
      progress: Math.max(0, Math.min(1, progress)),
      lastJudgment: this.lastJudgment,
      lastJudgmentDeltaMs: this.lastJudgmentDeltaMs,
    };
  }

  finalize(
    songId: string,
    songTitle: string,
    difficulty: DifficultyKey,
    completed: boolean,
    isDailyChallenge = false,
  ): RunResult {
    const accuracy = calculateAccuracy(this.counts);
    const grade = calculateGrade(accuracy, this.counts.miss);
    const xpEarned = calculateXpEarned(this.score, accuracy, difficulty, completed);

    return {
      songId,
      songTitle,
      difficulty,
      score: this.score,
      maxCombo: this.maxCombo,
      accuracy,
      grade,
      counts: { ...this.counts },
      completed,
      xpEarned,
      timestamp: Date.now(),
      isDailyChallenge,
    };
  }
}
