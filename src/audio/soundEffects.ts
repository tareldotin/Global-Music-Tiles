import type { JudgmentType } from '../types/gameplay';

let sharedAudioContext: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext {
  if (!sharedAudioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioContext = new AudioCtx({ latencyHint: 'interactive' });
  }
  return sharedAudioContext;
}

export async function unlockSharedAudioContext(): Promise<AudioContext> {
  const ctx = getSharedAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx;
}

function playTone(
  freq: number,
  durationSec: number,
  gainLevel: number,
  type: OscillatorType = 'sine',
  freqEnd?: number,
) {
  try {
    const ctx = getSharedAudioContext();
    if (ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  } catch {
    // Audio feedback is non-critical; ignore if blocked prior to user gesture.
  }
}

export function playUiClick(sfxVolume: number) {
  if (sfxVolume <= 0) return;
  playTone(680, 0.045, 0.06 * sfxVolume, 'triangle', 480);
}

export function playHitTick(judgment: JudgmentType, sfxVolume: number) {
  if (sfxVolume <= 0) return;
  if (judgment === 'perfect') {
    playTone(1040, 0.055, 0.085 * sfxVolume, 'triangle', 1320);
  } else if (judgment === 'great') {
    playTone(840, 0.05, 0.07 * sfxVolume, 'triangle', 960);
  } else if (judgment === 'good') {
    playTone(620, 0.045, 0.055 * sfxVolume, 'sine');
  } else {
    playTone(165, 0.09, 0.075 * sfxVolume, 'sawtooth', 95);
  }
}

export function playCalibrationClick(sfxVolume: number) {
  playTone(880, 0.07, 0.16 * Math.max(0.3, sfxVolume), 'sine', 660);
}
