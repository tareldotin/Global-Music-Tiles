import { describe, expect, it } from 'vitest';
import { STARTER_SONGS } from '../src/data/songCatalog';
import { ScoreManager } from '../src/game/systems/ScoreManager';
import { createDailyChallengeForDate } from '../src/utils/dailyChallenge';

describe('ScoreManager & Daily Challenge', () => {
  it('tracks combo streaks, miss resets, hold ticks, and run summary', () => {
    const sm = new ScoreManager();
    for (let i = 0; i < 25; i++) {
      sm.applyJudgment('perfect', 8);
    }
    let hud = sm.getHudState(0.5);
    expect(hud.combo).toBe(25);
    expect(hud.feverActive).toBe(true);
    expect(hud.multiplier).toBe(4);

    sm.addHoldTick();
    const afterTick = sm.getHudState(0.55);
    expect(afterTick.score).toBe(hud.score + 200);

    sm.applyJudgment('miss', null);
    hud = sm.getHudState(0.6);
    expect(hud.combo).toBe(0);
    expect(hud.maxCombo).toBe(25);
    expect(hud.feverActive).toBe(false);

    const summary = sm.finalize('tokyo-neon-skyline', 'Tokyo Neon Skyline', 'normal', true, false);
    expect(summary.counts.perfect).toBe(25);
    expect(summary.counts.miss).toBe(1);
    expect(summary.maxCombo).toBe(25);
    expect(summary.completed).toBe(true);
  });

  it('produces deterministic daily challenge targets with valid difficulty for every date', () => {
    const c1 = createDailyChallengeForDate(STARTER_SONGS, '2026-12-15');
    const c2 = createDailyChallengeForDate(STARTER_SONGS, '2026-12-15');
    expect(c1).toEqual(c2);
    expect(STARTER_SONGS.some((s) => s.id === c1.songId)).toBe(true);
    expect(['easy', 'normal', 'hard', 'expert']).toContain(c1.difficulty);

    for (let day = 0; day < 400; day++) {
      const date = new Date(2026, 0, 1 + day);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
        date.getDate(),
      ).padStart(2, '0')}`;
      const challenge = createDailyChallengeForDate(STARTER_SONGS, key);
      expect(['easy', 'normal', 'hard', 'expert']).toContain(challenge.difficulty);
      expect(challenge.songId).toBeTruthy();
    }
  });
});
