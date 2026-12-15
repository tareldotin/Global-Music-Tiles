import type { DifficultyKey, SongMetadata } from '../types/song';
import type { LeaderboardEntry, SongBestRecord } from '../types/player';
import { calculateGrade } from '../utils/scoring';

const BENCHMARK_PLAYERS = [
  { username: 'KuroPulse', countryCode: 'JP', factor: 0.96, acc: 98.4 },
  { username: 'AriaRhythm', countryCode: 'IN', factor: 0.91, acc: 96.2 },
  { username: 'SambaNeon', countryCode: 'BR', factor: 0.85, acc: 93.8 },
  { username: 'SeoulSync', countryCode: 'KR', factor: 0.79, acc: 90.5 },
  { username: 'BerlinWave', countryCode: 'DE', factor: 0.72, acc: 86.9 },
  { username: 'LagosBeat', countryCode: 'NG', factor: 0.65, acc: 82.4 },
];

export function estimateReferenceMaxScore(noteCount: number): number {
  // Approximate attainable combo score for benchmark scaling
  return Math.max(12000, noteCount * 1150);
}

export function buildLeaderboardForSong(
  song: SongMetadata,
  difficulty: DifficultyKey,
  currentUsername: string,
  currentCountryCode: string,
  userBest?: SongBestRecord,
): LeaderboardEntry[] {
  const diffSpec = song.difficulties[difficulty];
  const noteCount = diffSpec?.noteCount ?? 80;
  const maxRef = estimateReferenceMaxScore(noteCount);

  const entries: LeaderboardEntry[] = BENCHMARK_PLAYERS.map((player, index) => {
    const score = Math.round(maxRef * player.factor * (1 - index * 0.015));
    const misses = player.acc >= 98 ? 0 : Math.max(1, Math.round((100 - player.acc) / 2));
    return {
      id: `bench-${song.id}-${difficulty}-${player.username}`,
      rank: 0,
      username: player.username,
      countryCode: player.countryCode,
      songId: song.id,
      difficulty,
      score,
      accuracy: player.acc,
      grade: calculateGrade(player.acc, misses),
      maxCombo: Math.max(12, Math.round(noteCount * (player.acc / 105))),
      isCurrentUser: false,
    };
  });

  if (userBest && userBest.bestScore > 0) {
    entries.push({
      id: `user-${song.id}-${difficulty}`,
      rank: 0,
      username: currentUsername,
      countryCode: currentCountryCode,
      songId: song.id,
      difficulty,
      score: userBest.bestScore,
      accuracy: userBest.bestAccuracy,
      grade: userBest.bestGrade,
      maxCombo: userBest.maxCombo,
      isCurrentUser: true,
    });
  }

  entries.sort((a, b) => b.score - a.score || b.accuracy - a.accuracy);
  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}
