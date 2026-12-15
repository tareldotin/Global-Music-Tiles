import generatedCatalog from './generatedCatalog.json';
import type { DifficultyKey, RegionKey, SongMetadata } from '../types/song';

export const STARTER_SONGS: SongMetadata[] = generatedCatalog as SongMetadata[];

export interface SongFilterCriteria {
  query: string;
  region: RegionKey | 'all';
  language: string | 'all';
  country: string | 'all';
  difficulty?: DifficultyKey | 'all';
  onlyUserImported?: boolean;
}

export function filterSongs(songs: SongMetadata[], criteria: SongFilterCriteria): SongMetadata[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return songs.filter((song) => {
    if (criteria.onlyUserImported && !song.isUserImported) return false;
    if (criteria.region !== 'all' && song.region !== criteria.region) return false;
    if (criteria.language !== 'all' && song.language !== criteria.language) return false;
    if (criteria.country !== 'all' && song.country !== criteria.country) return false;
    if (
      criteria.difficulty &&
      criteria.difficulty !== 'all' &&
      !song.difficulties[criteria.difficulty]
    ) {
      return false;
    }

    if (!normalizedQuery) return true;

    const haystack = [
      song.title,
      song.artist,
      song.country,
      song.language,
      song.genre,
      ...song.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getDistinctLanguages(songs: SongMetadata[]): string[] {
  return Array.from(new Set(songs.map((s) => s.language))).sort();
}

export function getDistinctCountries(songs: SongMetadata[]): string[] {
  return Array.from(new Set(songs.map((s) => s.country))).sort();
}
