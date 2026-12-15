import type { DifficultyKey } from '../../types/song';
import type { LeaderboardEntry } from '../../types/player';
import type { RunResult } from '../../types/gameplay';

export interface CloudSyncStatus {
  enabled: boolean;
  provider: 'local-only' | 'supabase';
  message: string;
}

/**
 * Clean backend abstraction ready for Phase 5 (Supabase integration).
 * Currently operates strictly in local-first mode until Supabase credentials are configured.
 */
export function getCloudSyncStatus(): CloudSyncStatus {
  const hasSupabase = Boolean(
    import.meta.env?.VITE_SUPABASE_URL && import.meta.env?.VITE_SUPABASE_ANON_KEY,
  );

  if (hasSupabase) {
    return {
      enabled: true,
      provider: 'supabase',
      message: 'Supabase environment detected.',
    };
  }

  return {
    enabled: false,
    provider: 'local-only',
    message:
      'Running in local-first offline mode. Connect Supabase in Phase 5 for live global score syncing.',
  };
}

export interface CloudLeaderboardService {
  fetchTopScores(songId: string, difficulty: DifficultyKey): Promise<LeaderboardEntry[]>;
  submitVerifiedRun(run: RunResult): Promise<{ accepted: boolean; reason?: string }>;
}
