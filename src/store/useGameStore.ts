import { create } from 'zustand';
import type { LiveHudState, RunResult } from '../types/gameplay';
import type { DifficultyKey } from '../types/song';

export type AppScreen =
  | 'home'
  | 'library'
  | 'gameplay'
  | 'results'
  | 'profile'
  | 'leaderboard'
  | 'challenges'
  | 'settings';

export const INITIAL_HUD: LiveHudState = {
  score: 0,
  combo: 0,
  maxCombo: 0,
  multiplier: 1,
  feverActive: false,
  accuracy: 100,
  progress: 0,
  lastJudgment: null,
  lastJudgmentDeltaMs: null,
};

interface GameSessionState {
  activeScreen: AppScreen;
  activeSongId: string | null;
  activeDifficulty: DifficultyKey;
  isDailyChallengeRun: boolean;
  isPaused: boolean;
  hud: LiveHudState;
  lastResult: RunResult | null;
  lastUnlockedAchievements: string[];
  sessionNonce: number;
  navigate: (screen: AppScreen) => void;
  startSession: (songId: string, difficulty: DifficultyKey, isDailyChallenge?: boolean) => void;
  restartSession: () => void;
  setPaused: (paused: boolean) => void;
  updateHud: (hud: LiveHudState) => void;
  finishSession: (result: RunResult, unlockedIds: string[]) => void;
}

export const useGameStore = create<GameSessionState>((set) => ({
  activeScreen: 'home',
  activeSongId: null,
  activeDifficulty: 'normal',
  isDailyChallengeRun: false,
  isPaused: false,
  hud: INITIAL_HUD,
  lastResult: null,
  lastUnlockedAchievements: [],
  sessionNonce: 0,

  navigate: (activeScreen) => set({ activeScreen, isPaused: false }),

  startSession: (songId, difficulty, isDailyChallenge = false) =>
    set((state) => ({
      activeScreen: 'gameplay',
      activeSongId: songId,
      activeDifficulty: difficulty,
      isDailyChallengeRun: isDailyChallenge,
      isPaused: false,
      hud: INITIAL_HUD,
      lastResult: null,
      lastUnlockedAchievements: [],
      sessionNonce: state.sessionNonce + 1,
    })),

  restartSession: () =>
    set((state) => ({
      activeScreen: 'gameplay',
      isPaused: false,
      hud: INITIAL_HUD,
      lastResult: null,
      lastUnlockedAchievements: [],
      sessionNonce: state.sessionNonce + 1,
    })),

  setPaused: (isPaused) => set({ isPaused }),

  updateHud: (hud) => set({ hud }),

  finishSession: (lastResult, lastUnlockedAchievements) =>
    set({
      activeScreen: 'results',
      isPaused: false,
      lastResult,
      lastUnlockedAchievements,
    }),
}));
