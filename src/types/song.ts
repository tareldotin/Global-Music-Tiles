export type DifficultyKey = 'easy' | 'normal' | 'hard' | 'expert';

export type RegionKey =
  | 'east-asia'
  | 'south-asia'
  | 'latin-america'
  | 'north-america'
  | 'europe'
  | 'africa'
  | 'global';

export type LicenseType =
  | 'Original'
  | 'CC0'
  | 'CC-BY-4.0'
  | 'Royalty-Free'
  | 'User-Authorized';

export interface DifficultySpec {
  level: number;
  noteCount: number;
  scrollSpeed: number;
  chartUrl?: string;
}

export interface SongMetadata {
  id: string;
  title: string;
  artist: string;
  country: string;
  countryCode: string;
  region: RegionKey;
  language: string;
  genre: string;
  bpm: number;
  durationSec: number;
  coverGradient: [string, string];
  accentColor: string;
  audioUrl: string;
  previewStartSec?: number;
  licenseType: LicenseType;
  attributionText: string;
  sourceUrl?: string;
  isUserImported?: boolean;
  tags: string[];
  difficulties: Partial<Record<DifficultyKey, DifficultySpec>>;
}
