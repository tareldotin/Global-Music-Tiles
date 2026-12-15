import { create } from 'zustand';
import type { GameSettings } from '../types/player';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../services/storage/localSettings';
import { clampOffsetMs } from '../utils/timing';

interface SettingsState {
  settings: GameSettings;
  updateSettings: (patch: Partial<GameSettings>) => void;
  setAudioOffsetMs: (offsetMs: number) => void;
  setKeyBinding: (laneIndex: 0 | 1 | 2 | 3, key: string) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: loadSettings(),
  updateSettings: (patch) =>
    set((state) => {
      const next: GameSettings = { ...state.settings, ...patch };
      saveSettings(next);
      return { settings: next };
    }),
  setAudioOffsetMs: (offsetMs) =>
    set((state) => {
      const next: GameSettings = {
        ...state.settings,
        audioOffsetMs: clampOffsetMs(offsetMs),
      };
      saveSettings(next);
      return { settings: next };
    }),
  setKeyBinding: (laneIndex, key) =>
    set((state) => {
      const clean = key.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 1);
      if (!clean) return state;
      const bindings = [...state.settings.keyBindings] as [string, string, string, string];
      const existingIdx = bindings.indexOf(clean);
      if (existingIdx !== -1 && existingIdx !== laneIndex) {
        bindings[existingIdx] = bindings[laneIndex];
      }
      bindings[laneIndex] = clean;
      const next: GameSettings = { ...state.settings, keyBindings: bindings };
      saveSettings(next);
      return { settings: next };
    }),
  resetSettings: () => {
    saveSettings(DEFAULT_SETTINGS);
    set({ settings: DEFAULT_SETTINGS });
  },
}));
