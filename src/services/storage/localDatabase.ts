import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { BeatmapChart } from '../../types/beatmap';
import type { DifficultyKey, SongMetadata } from '../../types/song';
import type {
  DailyChallengeState,
  PlayerProfile,
  SongBestRecord,
  UnlockedAchievement,
} from '../../types/player';

export interface StoredUserTrack {
  id: string;
  metadata: SongMetadata;
  audioBlob: Blob;
  charts: Record<DifficultyKey, BeatmapChart>;
  createdAt: number;
}

interface GlobalMusicTilesDB extends DBSchema {
  profile: {
    key: string;
    value: PlayerProfile;
  };
  bests: {
    key: string;
    value: SongBestRecord;
  };
  achievements: {
    key: string;
    value: UnlockedAchievement;
  };
  daily: {
    key: string;
    value: DailyChallengeState;
  };
  userTracks: {
    key: string;
    value: StoredUserTrack;
  };
}

const DB_NAME = 'global-music-tiles-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<GlobalMusicTilesDB>> | null = null;

async function getDb(): Promise<IDBPDatabase<GlobalMusicTilesDB> | null> {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB<GlobalMusicTilesDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile');
        }
        if (!db.objectStoreNames.contains('bests')) {
          db.createObjectStore('bests', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('achievements')) {
          db.createObjectStore('achievements', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('daily')) {
          db.createObjectStore('daily', { keyPath: 'dateKey' });
        }
        if (!db.objectStoreNames.contains('userTracks')) {
          db.createObjectStore('userTracks', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function dbGetProfile(): Promise<PlayerProfile | undefined> {
  const db = await getDb();
  return db?.get('profile', 'current');
}

export async function dbSaveProfile(profile: PlayerProfile): Promise<void> {
  const db = await getDb();
  await db?.put('profile', profile, 'current');
}

export async function dbGetAllBests(): Promise<SongBestRecord[]> {
  const db = await getDb();
  return (await db?.getAll('bests')) ?? [];
}

export async function dbSaveBest(record: SongBestRecord): Promise<void> {
  const db = await getDb();
  await db?.put('bests', record);
}

export async function dbGetAllAchievements(): Promise<UnlockedAchievement[]> {
  const db = await getDb();
  return (await db?.getAll('achievements')) ?? [];
}

export async function dbSaveAchievement(item: UnlockedAchievement): Promise<void> {
  const db = await getDb();
  await db?.put('achievements', item);
}

export async function dbGetAllDailyStates(): Promise<DailyChallengeState[]> {
  const db = await getDb();
  return (await db?.getAll('daily')) ?? [];
}

export async function dbSaveDailyState(state: DailyChallengeState): Promise<void> {
  const db = await getDb();
  await db?.put('daily', state);
}

export async function dbGetAllUserTracks(): Promise<StoredUserTrack[]> {
  const db = await getDb();
  return (await db?.getAll('userTracks')) ?? [];
}

export async function dbSaveUserTrack(track: StoredUserTrack): Promise<void> {
  const db = await getDb();
  await db?.put('userTracks', track);
}

export async function dbDeleteUserTrack(id: string): Promise<void> {
  const db = await getDb();
  await db?.delete('userTracks', id);
}
