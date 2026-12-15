import { describe, expect, it } from 'vitest';
import {
  calculateAccuracy,
  calculateGrade,
  calculateXpEarned,
  getComboMultiplier,
  isFeverCombo,
  levelFromXp,
  scoreForJudgment,
} from '../src/utils/scoring';

describe('scoring & progression utilities', () => {
  it('calculates combo multipliers and fever state', () => {
    expect(getComboMultiplier(0)).toBe(1);
    expect(getComboMultiplier(9)).toBe(1);
    expect(getComboMultiplier(10)).toBe(2);
    expect(getComboMultiplier(25)).toBe(4);
    expect(getComboMultiplier(50)).toBe(8);

    expect(isFeverCombo(24)).toBe(false);
    expect(isFeverCombo(25)).toBe(true);
  });

  it('scales judgment points by active multiplier', () => {
    expect(scoreForJudgment('perfect', 1)).toBe(300);
    expect(scoreForJudgment('perfect', 50)).toBe(2400);
    expect(scoreForJudgment('great', 10)).toBe(400);
    expect(scoreForJudgment('miss', 40)).toBe(0);
  });

  it('calculates weighted accuracy and letter grades accurately', () => {
    expect(calculateAccuracy({ perfect: 0, great: 0, good: 0, miss: 0 })).toBe(100);
    const acc = calculateAccuracy({ perfect: 80, great: 15, good: 5, miss: 0 });
    expect(acc).toBe(93.5);
    expect(calculateGrade(98.5, 0)).toBe('S+');
    expect(calculateGrade(98.5, 1)).toBe('S');
    expect(calculateGrade(88, 2)).toBe('A');
    expect(calculateGrade(50, 12)).toBe('D');
  });

  it('computes XP and level progression consistently', () => {
    const xp = calculateXpEarned(26000, 95, 'hard', true);
    expect(xp).toBeGreaterThan(100);

    const lv1 = levelFromXp(0);
    expect(lv1.level).toBe(1);
    const lvHigher = levelFromXp(900);
    expect(lvHigher.level).toBeGreaterThan(1);
    expect(lvHigher.progressPct).toBeGreaterThanOrEqual(0);
    expect(lvHigher.progressPct).toBeLessThanOrEqual(100);
  });
});
