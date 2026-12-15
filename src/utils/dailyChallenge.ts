import type { DifficultyKey, SongMetadata } from '../types/song';
import type { DailyChallengeState } from '../types/player';
import { estimateReferenceMaxScore } from '../data/leaderboardSeeds';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createDailyChallengeForDate(
  songs: SongMetadata[],
  dateKey: string = getLocalDateKey(),
): DailyChallengeState {
  const safeSongs = songs.length > 0 ? songs : [];
  const hash = hashString(dateKey);
  const song = safeSongs[hash % Math.max(1, safeSongs.length)];
  const difficulties: DifficultyKey[] = ['normal', 'hard', 'easy'];
  const difficulty = difficulties[(hash >>> 3) % difficulties.length] ?? 'normal';

  const noteCount = song?.difficulties[difficulty]?.noteCount ?? 80;
  const refMax = estimateReferenceMaxScore(noteCount);
  const targetScore = Math.round((refMax * 0.68) / 500) * 500;
  const targetAccuracy = difficulty === 'easy' ? 88 : difficulty === 'normal' ? 84 : 80;

  return {
    dateKey,
    songId: song?.id ?? 'tokyo-neon-skyline',
    difficulty,
    targetScore,
    targetAccuracy,
    bonusXp: 250,
    completed: false,
    bestAttemptScore: 0,
  };
}
