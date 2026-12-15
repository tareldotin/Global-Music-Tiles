import { create } from 'zustand';
import type { RunResult } from '../types/gameplay';
import type { SongMetadata } from '../types/song';
import type {
  DailyChallengeState,
  PlayerProfile,
  SongBestRecord,
  UnlockedAchievement,
} from '../types/player';
import { ACHIEVEMENTS } from '../data/achievements';
import { STARTER_SONGS } from '../data/songCatalog';
import {
  dbGetAllAchievements,
  dbGetAllBests,
  dbGetAllDailyStates,
  dbGetProfile,
  dbSaveAchievement,
  dbSaveBest,
  dbSaveDailyState,
  dbSaveProfile,
} from '../services/storage/localDatabase';
import { createDailyChallengeForDate, getLocalDateKey } from '../utils/dailyChallenge';
import { gradeRankValue, levelFromXp } from '../utils/scoring';

const DEFAULT_PROFILE: PlayerProfile = {
  id: 'local-player',
  username: 'NeonVoyager',
  countryCode: 'GL',
  avatarHue: 188,
  emblem: 'Sparkles',
  xp: 0,
  level: 1,
  totalPlays: 0,
  totalPerfects: 0,
  countriesPlayed: [],
  languagesPlayed: [],
  createdAt: Date.now(),
};

interface PlayerState {
  profile: PlayerProfile;
  bests: Record<string, SongBestRecord>;
  achievements: Record<string, UnlockedAchievement>;
  dailyChallenge: DailyChallengeState;
  dailyCompletedCount: number;
  newlyUnlockedIds: string[];
  hydrated: boolean;
  hydratePlayer: () => Promise<void>;
  updateProfileMeta: (patch: Partial<Pick<PlayerProfile, 'username' | 'countryCode' | 'avatarHue'>>) => Promise<void>;
  recordRunResult: (
    run: RunResult,
    song: SongMetadata,
    userTrackCount: number,
  ) => Promise<string[]>;
  evaluateUserTrackAchievement: (userTrackCount: number) => Promise<string[]>;
  clearNewlyUnlocked: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  profile: DEFAULT_PROFILE,
  bests: {},
  achievements: {},
  dailyChallenge: createDailyChallengeForDate(STARTER_SONGS),
  dailyCompletedCount: 0,
  newlyUnlockedIds: [],
  hydrated: false,

  hydratePlayer: async () => {
    if (get().hydrated) return;
    const todayKey = getLocalDateKey();
    try {
      const [storedProfile, storedBests, storedAch, storedDailies] = await Promise.all([
        dbGetProfile(),
        dbGetAllBests(),
        dbGetAllAchievements(),
        dbGetAllDailyStates(),
      ]);

      const profile = storedProfile ?? DEFAULT_PROFILE;
      if (!storedProfile) {
        await dbSaveProfile(profile);
      }

      const bests: Record<string, SongBestRecord> = {};
      for (const b of storedBests) {
        bests[b.key] = b;
      }

      const achievements: Record<string, UnlockedAchievement> = {};
      for (const a of storedAch) {
        achievements[a.id] = a;
      }

      const existingToday = storedDailies.find((d) => d.dateKey === todayKey);
      const validDifficulty =
        existingToday?.difficulty === 'easy' ||
        existingToday?.difficulty === 'normal' ||
        existingToday?.difficulty === 'hard' ||
        existingToday?.difficulty === 'expert';
      const dailyChallenge =
        existingToday && validDifficulty
          ? existingToday
          : createDailyChallengeForDate(STARTER_SONGS, todayKey);
      if (!existingToday || !validDifficulty) {
        await dbSaveDailyState(dailyChallenge);
      }

      const dailyCompletedCount = storedDailies.filter((d) => d.completed).length;

      set({
        profile,
        bests,
        achievements,
        dailyChallenge,
        dailyCompletedCount,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  updateProfileMeta: async (patch) => {
    const cleanName =
      patch.username !== undefined ? patch.username.trim().slice(0, 20) || 'NeonVoyager' : undefined;
    const nextProfile: PlayerProfile = {
      ...get().profile,
      ...patch,
      ...(cleanName !== undefined ? { username: cleanName } : {}),
    };
    set({ profile: nextProfile });
    await dbSaveProfile(nextProfile);
  },

  recordRunResult: async (run, song, userTrackCount) => {
    const state = get();
    const countries = state.profile.countriesPlayed.includes(song.country)
      ? state.profile.countriesPlayed
      : [...state.profile.countriesPlayed, song.country];

    const languages = state.profile.languagesPlayed.includes(song.language)
      ? state.profile.languagesPlayed
      : [...state.profile.languagesPlayed, song.language];

    // Check Daily Challenge completion
    let nextDaily = state.dailyChallenge;
    let nextDailyCount = state.dailyCompletedCount;
    let bonusXp = 0;

    if (
      run.isDailyChallenge &&
      run.songId === state.dailyChallenge.songId &&
      run.difficulty === state.dailyChallenge.difficulty
    ) {
      const hitTarget =
        run.completed &&
        run.score >= state.dailyChallenge.targetScore &&
        run.accuracy >= state.dailyChallenge.targetAccuracy;
      const wasCompleted = state.dailyChallenge.completed;

      if (hitTarget && !wasCompleted) {
        bonusXp = state.dailyChallenge.bonusXp;
        nextDailyCount += 1;
      }

      nextDaily = {
        ...state.dailyChallenge,
        completed: wasCompleted || hitTarget,
        bestAttemptScore: Math.max(state.dailyChallenge.bestAttemptScore, run.score),
      };
      await dbSaveDailyState(nextDaily);
    }

    const totalXp = state.profile.xp + run.xpEarned + bonusXp;
    const { level } = levelFromXp(totalXp);

    const nextProfile: PlayerProfile = {
      ...state.profile,
      xp: totalXp,
      level,
      totalPlays: state.profile.totalPlays + (run.completed ? 1 : 0),
      totalPerfects: state.profile.totalPerfects + run.counts.perfect,
      countriesPlayed: countries,
      languagesPlayed: languages,
    };
    await dbSaveProfile(nextProfile);

    const bestKey = `${run.songId}::${run.difficulty}`;
    const prevBest = state.bests[bestKey];
    const nextBest: SongBestRecord = {
      key: bestKey,
      songId: run.songId,
      difficulty: run.difficulty,
      bestScore: Math.max(prevBest?.bestScore ?? 0, run.score),
      bestAccuracy: Math.max(prevBest?.bestAccuracy ?? 0, run.accuracy),
      bestGrade:
        prevBest && gradeRankValue(prevBest.bestGrade) > gradeRankValue(run.grade)
          ? prevBest.bestGrade
          : run.grade,
      maxCombo: Math.max(prevBest?.maxCombo ?? 0, run.maxCombo),
      playCount: (prevBest?.playCount ?? 0) + 1,
      updatedAt: Date.now(),
    };
    await dbSaveBest(nextBest);

    const nextBests = { ...state.bests, [bestKey]: nextBest };

    // Unlock achievements
    const newlyUnlocked: string[] = [];
    const nextAchievements = { ...state.achievements };
    const ctx = {
      profile: nextProfile,
      bests: nextBests,
      lastRun: run,
      dailyCompletedCount: nextDailyCount,
      userTrackCount,
    };

    for (const ach of ACHIEVEMENTS) {
      if (!nextAchievements[ach.id] && ach.check(ctx)) {
        const record: UnlockedAchievement = { id: ach.id, unlockedAt: Date.now() };
        nextAchievements[ach.id] = record;
        newlyUnlocked.push(ach.id);
        await dbSaveAchievement(record);
      }
    }

    set({
      profile: nextProfile,
      bests: nextBests,
      achievements: nextAchievements,
      dailyChallenge: nextDaily,
      dailyCompletedCount: nextDailyCount,
      newlyUnlockedIds: newlyUnlocked,
    });

    return newlyUnlocked;
  },

  evaluateUserTrackAchievement: async (userTrackCount) => {
    const state = get();
    const newlyUnlocked: string[] = [];
    const nextAchievements = { ...state.achievements };
    const ctx = {
      profile: state.profile,
      bests: state.bests,
      dailyCompletedCount: state.dailyCompletedCount,
      userTrackCount,
    };
    for (const ach of ACHIEVEMENTS) {
      if (!nextAchievements[ach.id] && ach.check(ctx)) {
        const record: UnlockedAchievement = { id: ach.id, unlockedAt: Date.now() };
        nextAchievements[ach.id] = record;
        newlyUnlocked.push(ach.id);
        await dbSaveAchievement(record);
      }
    }
    if (newlyUnlocked.length > 0) {
      set({ achievements: nextAchievements, newlyUnlockedIds: newlyUnlocked });
    }
    return newlyUnlocked;
  },

  clearNewlyUnlocked: () => set({ newlyUnlockedIds: [] }),
}));
