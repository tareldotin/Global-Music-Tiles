import type { GameSettings } from '../../types/player';
import { clampOffsetMs } from '../../utils/timing';

const SETTINGS_KEY = 'gmt_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.85,
  sfxVolume: 0.7,
  audioOffsetMs: 0,
  keyBindings: ['D', 'F', 'J', 'K'],
  reducedMotion: false,
  showKeyHints: true,
  noteSpeedScale: 1.0,
  hapticsEnabled: true,
};

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      masterVolume: Math.max(0, Math.min(1, parsed.masterVolume ?? DEFAULT_SETTINGS.masterVolume)),
      sfxVolume: Math.max(0, Math.min(1, parsed.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume)),
      audioOffsetMs: clampOffsetMs(parsed.audioOffsetMs ?? 0),
      noteSpeedScale: Math.max(0.7, Math.min(1.5, parsed.noteSpeedScale ?? 1.0)),
      keyBindings:
        Array.isArray(parsed.keyBindings) && parsed.keyBindings.length === 4
          ? (parsed.keyBindings.map((k) => String(k).toUpperCase().slice(0, 1)) as [
              string,
              string,
              string,
              string,
            ])
          : DEFAULT_SETTINGS.keyBindings,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
