import { getSharedAudioContext, unlockSharedAudioContext } from '../../audio/soundEffects';
import { getEffectiveTimeMs } from '../../utils/timing';

export class AudioClock {
  private ctx: AudioContext;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode;
  private startContextTimeSec = 0;
  private pausedAtSongMs = 0;
  private playing = false;
  private paused = false;
  private volume = 0.85;

  constructor(initialVolume = 0.85) {
    this.ctx = getSharedAudioContext();
    this.gainNode = this.ctx.createGain();
    this.volume = Math.max(0, Math.min(1, initialVolume));
    this.gainNode.gain.value = this.volume;
    this.gainNode.connect(this.ctx.destination);
  }

  async load(audioUrl: string): Promise<void> {
    await unlockSharedAudioContext();
    const response = await fetch(audioUrl);
    if (!response.ok) {
      throw new Error(`Failed to load audio (${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    this.buffer = await this.ctx.decodeAudioData(arrayBuffer);
  }

  get durationMs(): number {
    return this.buffer ? this.buffer.duration * 1000 : 0;
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.gainNode.gain.setValueAtTime(this.volume, this.ctx.currentTime);
  }

  async start(fromMs = 0): Promise<void> {
    if (!this.buffer) {
      throw new Error('Audio buffer not loaded');
    }
    await unlockSharedAudioContext();
    this.stopSource();

    const offsetSec = Math.max(0, Math.min(this.buffer.duration, fromMs / 1000));
    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.connect(this.gainNode);
    source.start(0, offsetSec);

    this.source = source;
    this.startContextTimeSec = this.ctx.currentTime - offsetSec;
    this.pausedAtSongMs = offsetSec * 1000;
    this.playing = true;
    this.paused = false;
  }

  pause(): void {
    if (!this.playing || this.paused) return;
    this.pausedAtSongMs = this.getRawSongTimeMs();
    this.stopSource();
    this.paused = true;
  }

  async resume(): Promise<void> {
    if (!this.playing || !this.paused) return;
    await this.start(this.pausedAtSongMs);
  }

  getRawSongTimeMs(): number {
    if (!this.playing) return this.pausedAtSongMs;
    if (this.paused) return this.pausedAtSongMs;
    return Math.max(0, (this.ctx.currentTime - this.startContextTimeSec) * 1000);
  }

  getEffectiveTimeMs(audioOffsetMs: number): number {
    return getEffectiveTimeMs(this.getRawSongTimeMs(), audioOffsetMs);
  }

  hasEnded(): boolean {
    if (!this.buffer || !this.playing || this.paused) return false;
    return this.getRawSongTimeMs() >= this.durationMs + 250;
  }

  private stopSource(): void {
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        // Ignore if already stopped
      }
      this.source.disconnect();
      this.source = null;
    }
  }

  dispose(): void {
    this.playing = false;
    this.paused = false;
    this.stopSource();
    this.gainNode.disconnect();
    this.buffer = null;
  }
}
