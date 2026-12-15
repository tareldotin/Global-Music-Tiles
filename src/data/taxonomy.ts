import type { DifficultyKey, RegionKey } from '../types/song';

export const REGION_LABELS: Record<RegionKey, string> = {
  'east-asia': 'East Asia',
  'south-asia': 'South Asia',
  'latin-america': 'Latin America',
  'north-america': 'North America',
  europe: 'Europe',
  africa: 'Africa',
  global: 'Global / Custom',
};

export const DIFFICULTY_META: Record<
  DifficultyKey,
  { label: string; badgeClass: string; activeBg: string; accent: string }
> = {
  easy: {
    label: 'Easy',
    badgeClass: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/10',
    activeBg: 'bg-emerald-500/25 border-emerald-400 text-emerald-200',
    accent: '#34D399',
  },
  normal: {
    label: 'Normal',
    badgeClass: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/10',
    activeBg: 'bg-cyan-500/25 border-cyan-400 text-cyan-100',
    accent: '#00F0FF',
  },
  hard: {
    label: 'Hard',
    badgeClass: 'text-fuchsia-300 border-fuchsia-400/40 bg-fuchsia-500/10',
    activeBg: 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100',
    accent: '#FF2EF5',
  },
  expert: {
    label: 'Expert',
    badgeClass: 'text-amber-300 border-amber-400/40 bg-amber-500/10',
    activeBg: 'bg-amber-500/25 border-amber-400 text-amber-100',
    accent: '#FFB800',
  },
};

export const DIFFICULTY_ORDER: DifficultyKey[] = ['easy', 'normal', 'hard', 'expert'];

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
