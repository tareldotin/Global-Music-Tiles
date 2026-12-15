import type { DifficultyKey } from './song';
import type { Grade, RunResult } from './gameplay';

export interface PlayerProfile {
  id: string;
  username: string;
  countryCode: string;
  avatarHue: number;
  emblem: string;
  xp: number;
  level: number;
  totalPlays: number;
  totalPerfects: number;
  countriesPlayed: string[];
  languagesPlayed: string[];
  createdAt: number;
}

export interface SongBestRecord {
  key: string; // `${songId}::${difficulty}`
  songId: string;
  difficulty: DifficultyKey;
  bestScore: number;
  bestAccuracy: number;
  bestGrade: Grade;
  maxCombo: number;
  playCount: number;
  updatedAt: number;
}

export interface AchievementContext {
  profile: PlayerProfile;
  bests: Record<string, SongBestRecord>;
  lastRun?: RunResult;
  dailyCompletedCount: number;
  userTrackCount: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  check: (ctx: AchievementContext) => boolean;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}

export interface DailyChallengeState {
  dateKey: string;
  songId: string;
  difficulty: DifficultyKey;
  targetScore: number;
  targetAccuracy: number;
  bonusXp: number;
  completed: boolean;
  bestAttemptScore: number;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  username: string;
  countryCode: string;
  songId: string;
  difficulty: DifficultyKey;
  score: number;
  accuracy: number;
  grade: Grade;
  maxCombo: number;
  isCurrentUser?: boolean;
}

export interface GameSettings {
  masterVolume: number;
  sfxVolume: number;
  audioOffsetMs: number;
  keyBindings: [string, string, string, string];
  reducedMotion: boolean;
  showKeyHints: boolean;
  noteSpeedScale: number;
  hapticsEnabled: boolean;
}
