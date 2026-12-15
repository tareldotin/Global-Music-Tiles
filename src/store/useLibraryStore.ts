import { create } from 'zustand';
import type { BeatmapChart } from '../types/beatmap';
import type { DifficultyKey, RegionKey, SongMetadata } from '../types/song';
import { STARTER_SONGS } from '../data/songCatalog';
import {
  dbDeleteUserTrack,
  dbGetAllUserTracks,
  dbSaveUserTrack,
  type StoredUserTrack,
} from '../services/storage/localDatabase';

interface LibraryState {
  songs: SongMetadata[];
  userTrackRecords: Record<string, StoredUserTrack>;
  userObjectUrls: Record<string, string>;
  searchQuery: string;
  selectedRegion: RegionKey | 'all';
  selectedLanguage: string | 'all';
  selectedCountry: string | 'all';
  onlyUserTracks: boolean;
  selectedSongId: string;
  selectedDifficulty: DifficultyKey;
  hydrated: boolean;
  hydrateUserTracks: () => Promise<void>;
  addUserTrack: (track: StoredUserTrack) => Promise<void>;
  removeUserTrack: (songId: string) => Promise<void>;
  getChartForSong: (songId: string, difficulty: DifficultyKey) => Promise<BeatmapChart>;
  getAudioUrlForSong: (songId: string) => string | undefined;
  setSearchQuery: (query: string) => void;
  setSelectedRegion: (region: RegionKey | 'all') => void;
  setSelectedLanguage: (language: string | 'all') => void;
  setSelectedCountry: (country: string | 'all') => void;
  setOnlyUserTracks: (only: boolean) => void;
  clearFilters: () => void;
  selectSong: (songId: string, difficulty?: DifficultyKey) => void;
  setSelectedDifficulty: (difficulty: DifficultyKey) => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  songs: STARTER_SONGS,
  userTrackRecords: {},
  userObjectUrls: {},
  searchQuery: '',
  selectedRegion: 'all',
  selectedLanguage: 'all',
  selectedCountry: 'all',
  onlyUserTracks: false,
  selectedSongId: STARTER_SONGS[0]?.id ?? '',
  selectedDifficulty: 'normal',
  hydrated: false,

  hydrateUserTracks: async () => {
    if (get().hydrated) return;
    try {
      const stored = await dbGetAllUserTracks();
      const records: Record<string, StoredUserTrack> = {};
      const urls: Record<string, string> = {};
      const userSongs: SongMetadata[] = [];

      for (const item of stored) {
        const objectUrl = URL.createObjectURL(item.audioBlob);
        records[item.id] = item;
        urls[item.id] = objectUrl;
        userSongs.push({ ...item.metadata, audioUrl: objectUrl, isUserImported: true });
      }

      set({
        songs: [...STARTER_SONGS, ...userSongs],
        userTrackRecords: records,
        userObjectUrls: urls,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  addUserTrack: async (track) => {
    await dbSaveUserTrack(track);
    const objectUrl = URL.createObjectURL(track.audioBlob);
    const meta: SongMetadata = { ...track.metadata, audioUrl: objectUrl, isUserImported: true };

    set((state) => ({
      songs: [...state.songs.filter((s) => s.id !== track.id), meta],
      userTrackRecords: { ...state.userTrackRecords, [track.id]: track },
      userObjectUrls: { ...state.userObjectUrls, [track.id]: objectUrl },
      selectedSongId: track.id,
    }));
  },

  removeUserTrack: async (songId) => {
    await dbDeleteUserTrack(songId);
    const oldUrl = get().userObjectUrls[songId];
    if (oldUrl) URL.revokeObjectURL(oldUrl);

    set((state) => {
      const nextRecords = { ...state.userTrackRecords };
      delete nextRecords[songId];
      const nextUrls = { ...state.userObjectUrls };
      delete nextUrls[songId];
      const nextSongs = state.songs.filter((s) => s.id !== songId);
      const nextSelected =
        state.selectedSongId === songId ? nextSongs[0]?.id ?? '' : state.selectedSongId;
      return {
        songs: nextSongs,
        userTrackRecords: nextRecords,
        userObjectUrls: nextUrls,
        selectedSongId: nextSelected,
      };
    });
  },

  getChartForSong: async (songId, difficulty) => {
    const userTrack = get().userTrackRecords[songId];
    if (userTrack?.charts[difficulty]) {
      return userTrack.charts[difficulty];
    }

    const song = get().songs.find((s) => s.id === songId);
    const chartUrl = song?.difficulties[difficulty]?.chartUrl ?? `/assets/charts/${songId}/${difficulty}.json`;
    const res = await fetch(chartUrl);
    if (!res.ok) {
      throw new Error(`Unable to load beatmap chart (${res.status})`);
    }
    return (await res.json()) as BeatmapChart;
  },

  getAudioUrlForSong: (songId) => {
    const userUrl = get().userObjectUrls[songId];
    if (userUrl) return userUrl;
    return get().songs.find((s) => s.id === songId)?.audioUrl;
  },

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedRegion: (selectedRegion) => set({ selectedRegion }),
  setSelectedLanguage: (selectedLanguage) => set({ selectedLanguage }),
  setSelectedCountry: (selectedCountry) => set({ selectedCountry }),
  setOnlyUserTracks: (onlyUserTracks) => set({ onlyUserTracks }),
  clearFilters: () =>
    set({
      searchQuery: '',
      selectedRegion: 'all',
      selectedLanguage: 'all',
      selectedCountry: 'all',
      onlyUserTracks: false,
    }),
  selectSong: (selectedSongId, difficulty) =>
    set((state) => ({
      selectedSongId,
      selectedDifficulty: difficulty ?? state.selectedDifficulty,
    })),
  setSelectedDifficulty: (selectedDifficulty) => set({ selectedDifficulty }),
}));
