import type { DifficultyKey } from './song';

export type LaneIndex = 0 | 1 | 2 | 3;

export type NoteType = 'tap' | 'hold';

export interface NoteEvent {
  id: string;
  timeMs: number;
  lane: LaneIndex;
  type: NoteType;
  durationMs?: number;
  chordGroup?: string;
}

export interface BeatmapChart {
  version: 1;
  songId: string;
  difficulty: DifficultyKey;
  bpm: number;
  offsetMs?: number;
  /** Reference highway heights crossed per second (1.0 = full highway height per second). */
  scrollRate?: number;
  notes: NoteEvent[];
}
