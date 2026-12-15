import { useMemo, useState } from 'react';
import { CloudOff, Globe2, Trophy } from 'lucide-react';
import { GlassCard } from '../../components/ui/GlassCard';
import { GradeBadge } from '../../components/ui/GradeBadge';
import { buildLeaderboardForSong } from '../../data/leaderboardSeeds';
import { DIFFICULTY_META, DIFFICULTY_ORDER } from '../../data/taxonomy';
import { getCloudSyncStatus } from '../../services/backend/cloudAdapter';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import type { DifficultyKey } from '../../types/song';

export function LeaderboardView() {
  const songs = useLibraryStore((s) => s.songs);
  const selectedSongId = useLibraryStore((s) => s.selectedSongId);
  const selectedDifficulty = useLibraryStore((s) => s.selectedDifficulty);

  const [songId, setSongId] = useState(selectedSongId || songs[0]?.id || '');
  const [difficulty, setDifficulty] = useState<DifficultyKey>(selectedDifficulty);
  const [countryFilter, setCountryFilter] = useState<'all' | string>('all');

  const profile = usePlayerStore((s) => s.profile);
  const bests = usePlayerStore((s) => s.bests);

  const activeSong = songs.find((s) => s.id === songId) ?? songs[0];
  const cloudStatus = getCloudSyncStatus();

  const entries = useMemo(() => {
    if (!activeSong) return [];
    const userBest = bests[`${activeSong.id}::${difficulty}`];
    const all = buildLeaderboardForSong(
      activeSong,
      difficulty,
      profile.username,
      profile.countryCode,
      userBest,
    );
    if (countryFilter === 'all') return all;
    return all.filter((e) => e.countryCode === countryFilter);
  }, [activeSong, difficulty, bests, profile.username, profile.countryCode, countryFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-extrabold text-white">
            <Trophy className="h-6 w-6 text-amber-300" />
            Global Leaderboards
          </h1>
          <p className="text-xs text-slate-300">
            Compare your personal records against global benchmark ranks per track & difficulty.
          </p>
        </div>

        <div className="glass-panel inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] text-cyan-200">
          <CloudOff className="h-3.5 w-3.5 text-amber-300" />
          <span>{cloudStatus.enabled ? 'Supabase Live' : 'Offline + Benchmark Mode (Phase 5 Ready)'}</span>
        </div>
      </div>

      {/* Selectors */}
      <GlassCard className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select track for leaderboard"
            value={activeSong?.id ?? ''}
            onChange={(e) => setSongId(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#090d22] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-cyan-400"
          >
            {songs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.country})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter leaderboard by player country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#090d22] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-cyan-400"
          >
            <option value="all">All Countries</option>
            <option value="JP">JP</option>
            <option value="IN">IN</option>
            <option value="BR">BR</option>
            <option value="KR">KR</option>
            <option value="DE">DE</option>
            <option value="NG">NG</option>
            <option value={profile.countryCode}>My Country ({profile.countryCode})</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DIFFICULTY_ORDER.map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setDifficulty(diff)}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                difficulty === diff
                  ? DIFFICULTY_META[diff].activeBg
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {DIFFICULTY_META[diff].label}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Leaderboard Table */}
      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/5 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Accuracy</th>
                <th className="px-4 py-3">Combo</th>
                <th className="px-4 py-3 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className={
                    entry.isCurrentUser
                      ? 'bg-cyan-500/15 text-white'
                      : 'text-slate-200 hover:bg-white/5'
                  }
                >
                  <td className="font-display px-4 py-3 font-extrabold">
                    #{entry.rank}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {entry.username}
                    {entry.isCurrentUser && (
                      <span className="ml-2 rounded bg-cyan-400/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                        YOU
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/30 px-2 py-0.5 text-[10px]">
                      <Globe2 className="h-3 w-3 text-cyan-300" />
                      {entry.countryCode}
                    </span>
                  </td>
                  <td className="font-display px-4 py-3 font-bold text-white">
                    {entry.score.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-cyan-300">{entry.accuracy.toFixed(1)}%</td>
                  <td className="px-4 py-3 text-fuchsia-300">{entry.maxCombo}x</td>
                  <td className="px-4 py-3 text-right">
                    <GradeBadge grade={entry.grade} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
