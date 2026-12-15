import type { JudgmentType } from '../types/gameplay';

export const JUDGMENT_WINDOWS_MS = {
  perfect: 45,
  great: 85,
  good: 125,
  /** Notes unhit beyond +150ms past target time become automatic misses. */
  missAfter: 150,
  /** Taps more than 180ms early are ignored so stray taps don't eat future notes. */
  ignoreEarlyBefore: -180,
} as const;

export const JUDGMENT_COLORS: Record<JudgmentType, string> = {
  perfect: '#FFB800',
  great: '#00F0FF',
  good: '#A855F7',
  miss: '#FF3366',
};

export const JUDGMENT_LABELS: Record<JudgmentType, string> = {
  perfect: 'PERFECT',
  great: 'GREAT',
  good: 'GOOD',
  miss: 'MISS',
};

/**
 * Evaluates a tap delta (`tapTimeMs - noteTimeMs`).
 * Negative = early, Positive = late.
 * Returns null if the tap is too early to match this note yet.
 */
export function evaluateTimingDelta(deltaMs: number): JudgmentType | null {
  if (deltaMs < JUDGMENT_WINDOWS_MS.ignoreEarlyBefore) {
    return null;
  }
  const absDelta = Math.abs(deltaMs);
  if (absDelta <= JUDGMENT_WINDOWS_MS.perfect) {
    return 'perfect';
  }
  if (absDelta <= JUDGMENT_WINDOWS_MS.great) {
    return 'great';
  }
  if (absDelta <= JUDGMENT_WINDOWS_MS.good) {
    return 'good';
  }
  if (deltaMs <= JUDGMENT_WINDOWS_MS.missAfter) {
    return 'miss';
  }
  return 'miss';
}

/**
 * Computes effective musical time heard by the player.
 * Positive audioOffsetMs means speakers/Bluetooth sound delayed relative to visuals,
 * so subtracting it delays visuals & hit windows to stay aligned with what the player hears.
 */
export function getEffectiveTimeMs(rawAudioTimeMs: number, audioOffsetMs: number): number {
  return rawAudioTimeMs - audioOffsetMs;
}

/**
 * Computes exact Y coordinate of a note purely from audio clock time (zero drift).
 */
export function computeNoteY(
  noteTimeMs: number,
  currentTimeMs: number,
  hitLineY: number,
  scrollPxPerMs: number,
): number {
  return hitLineY - (noteTimeMs - currentTimeMs) * scrollPxPerMs;
}

export function clampOffsetMs(offsetMs: number): number {
  return Math.max(-250, Math.min(250, Math.round(offsetMs)));
}
