import type { DifficultyKey } from '../types/song';
import type { Grade, JudgmentCounts, JudgmentType } from '../types/gameplay';

export const BASE_JUDGMENT_POINTS: Record<JudgmentType, number> = {
  perfect: 300,
  great: 200,
  good: 100,
  miss: 0,
};

export const HOLD_TICK_INTERVAL_MS = 100;
export const HOLD_TICK_BASE_POINTS = 50;

export function getComboMultiplier(combo: number): number {
  if (combo >= 50) return 8;
  if (combo >= 25) return 4;
  if (combo >= 10) return 2;
  return 1;
}

export function isFeverCombo(combo: number): boolean {
  return combo >= 25;
}

export function scoreForJudgment(judgment: JudgmentType, comboAfterHit: number): number {
  const base = BASE_JUDGMENT_POINTS[judgment];
  if (base === 0) return 0;
  return base * getComboMultiplier(comboAfterHit);
}

export function calculateAccuracy(counts: JudgmentCounts): number {
  const total = counts.perfect + counts.great + counts.good + counts.miss;
  if (total === 0) return 100;

  const weighted = counts.perfect * 1.0 + counts.great * 0.75 + counts.good * 0.45;
  return Math.round((weighted / total) * 10000) / 100;
}

export function calculateGrade(accuracy: number, misses: number): Grade {
  if (accuracy >= 98 && misses === 0) return 'S+';
  if (accuracy >= 94) return 'S';
  if (accuracy >= 86) return 'A';
  if (accuracy >= 75) return 'B';
  if (accuracy >= 60) return 'C';
  return 'D';
}

const DIFFICULTY_XP_MULT: Record<DifficultyKey, number> = {
  easy: 1.0,
  normal: 1.25,
  hard: 1.55,
  expert: 1.9,
};

export function calculateXpEarned(
  score: number,
  accuracy: number,
  difficulty: DifficultyKey,
  completed: boolean,
): number {
  const base = Math.round(score / 650) + Math.round(accuracy * 1.2);
  const completionBonus = completed ? 50 : 10;
  return Math.max(15, Math.round((base + completionBonus) * DIFFICULTY_XP_MULT[difficulty]));
}

export function xpRequiredForLevel(level: number): number {
  return Math.max(120, Math.round(140 * Math.pow(level, 1.35)));
}

export function levelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  let level = 1;
  let remaining = Math.max(0, totalXp);

  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }

  const nextLevelXp = xpRequiredForLevel(level);
  const progressPct = Math.min(100, Math.round((remaining / nextLevelXp) * 100));

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp,
    progressPct,
  };
}

export function gradeRankValue(grade: Grade): number {
  switch (grade) {
    case 'S+':
      return 6;
    case 'S':
      return 5;
    case 'A':
      return 4;
    case 'B':
      return 3;
    case 'C':
      return 2;
    case 'D':
      return 1;
  }
}

export function formatScore(score: number): string {
  return score.toLocaleString('en-US');
}
