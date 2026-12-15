import {
  Award,
  Calendar,
  Compass,
  Disc3,
  Globe2,
  Play,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { GlassCard } from '../../components/ui/GlassCard';
import { NeonButton } from '../../components/ui/NeonButton';
import { REGION_LABELS, formatDuration } from '../../data/taxonomy';
import { useGameStore } from '../../store/useGameStore';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import type { RegionKey } from '../../types/song';
import { levelFromXp } from '../../utils/scoring';

const FEATURED_REGIONS: { key: RegionKey; subtitle: string; glow: string }[] = [
  { key: 'east-asia', subtitle: 'Tokyo & Seoul Beats', glow: 'from-cyan-500/25 to-blue-600/20' },
  { key: 'south-asia', subtitle: 'Raga Electronic Fusion', glow: 'from-amber-500/25 to-fuchsia-600/20' },
  { key: 'latin-america', subtitle: 'Rio Electro Bossa', glow: 'from-emerald-500/25 to-cyan-500/20' },
  { key: 'africa', subtitle: 'Afro-Solar Grooves', glow: 'from-orange-500/25 to-rose-500/20' },
  { key: 'europe', subtitle: 'Berlin & Vienna Remix', glow: 'from-sky-500/25 to-indigo-600/20' },
  { key: 'north-america', subtitle: 'Neo-Soul Synth Keys', glow: 'from-violet-500/25 to-pink-500/20' },
];

export function HomeDashboard() {
  const navigate = useGameStore((s) => s.navigate);
  const startSession = useGameStore((s) => s.startSession);
  const songs = useLibraryStore((s) => s.songs);
  const setSelectedRegion = useLibraryStore((s) => s.setSelectedRegion);
  const clearFilters = useLibraryStore((s) => s.clearFilters);
  const selectSong = useLibraryStore((s) => s.selectSong);

  const profile = usePlayerStore((s) => s.profile);
  const daily = usePlayerStore((s) => s.dailyChallenge);
  const unlockedCount = usePlayerStore((s) => Object.keys(s.achievements).length);

  const levelInfo = levelFromXp(profile.xp);
  const spotlightSong = songs[0];
  const dailySong = songs.find((s) => s.id === daily.songId) ?? spotlightSong;

  const openRegion = (region: RegionKey) => {
    clearFilters();
    setSelectedRegion(region);
    navigate('library');
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="grid gap-5 lg:grid-cols-3">
        <GlassCard glow="cyan" className="relative overflow-hidden p-6 lg:col-span-2">
          <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-cyan-400/15 blur-3xl" />
          <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Legally Sourced Global Rhythm Arcade</span>
              </div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Feel the Rhythm of Every Culture
              </h1>
              <p className="max-w-xl text-sm text-slate-300">
                Tap, hold, and chain combos across 4 neon lanes on desktop keyboards or mobile
                multi-touch. Explore cleared world music or import your own authorized tracks.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {spotlightSong && (
                  <NeonButton
                    size="lg"
                    onClick={() => {
                      selectSong(spotlightSong.id, 'normal');
                      startSession(spotlightSong.id, 'normal', false);
                    }}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Quick Play: {spotlightSong.title}
                  </NeonButton>
                )}
                <NeonButton variant="secondary" size="lg" onClick={() => navigate('library')}>
                  <Globe2 className="h-4 w-4" />
                  Browse {songs.length} Tracks
                </NeonButton>
              </div>
            </div>

            {spotlightSong && (
              <div className="shrink-0 rounded-2xl border border-white/15 bg-black/35 p-4 sm:w-56">
                <div
                  className="mb-3 flex h-24 items-end rounded-xl p-3"
                  style={{
                    background: `linear-gradient(135deg, ${spotlightSong.coverGradient[0]}44, ${spotlightSong.coverGradient[1]}66)`,
                    border: `1px solid ${spotlightSong.accentColor}55`,
                  }}
                >
                  <span className="rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {spotlightSong.countryCode} · {spotlightSong.language}
                  </span>
                </div>
                <div className="text-sm font-bold text-white">{spotlightSong.title}</div>
                <div className="text-xs text-slate-400">
                  {spotlightSong.bpm} BPM · {formatDuration(spotlightSong.durationSec)}
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Daily Challenge Card */}
        <GlassCard glow="magenta" className="flex flex-col justify-between p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                <Calendar className="h-4 w-4" />
                Daily Challenge
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  daily.completed
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40'
                }`}
              >
                {daily.completed ? 'Cleared' : `+${daily.bonusXp} XP`}
              </span>
            </div>

            {dailySong && (
              <div>
                <h2 className="font-display text-lg font-bold text-white">{dailySong.title}</h2>
                <p className="text-xs text-slate-300">
                  {dailySong.country} · {(daily.difficulty ?? 'normal').toUpperCase()}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Target Score</span>
                <span className="font-display font-bold text-cyan-300">
                  {daily.targetScore.toLocaleString()}
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Min Accuracy</span>
                <span className="font-display font-bold text-amber-300">
                  {daily.targetAccuracy}%
                </span>
              </div>
            </div>
          </div>

          <NeonButton
            className="mt-4 w-full"
            variant="secondary"
            onClick={() => navigate('challenges')}
          >
            Open Daily Challenge
          </NeonButton>
        </GlassCard>
      </div>

      {/* Player Quick Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Player Level</div>
          <div className="font-display mt-1 text-xl font-extrabold text-cyan-300">
            LV {levelInfo.level}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Countries Played</div>
          <div className="font-display mt-1 text-xl font-extrabold text-white">
            {profile.countriesPlayed.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {profile.languagesPlayed.length} languages explored
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Achievements</div>
          <div className="font-display mt-1 flex items-center gap-1.5 text-xl font-extrabold text-amber-300">
            <Award className="h-5 w-5" />
            {unlockedCount} / 10
          </div>
          <div className="mt-1 text-[11px] text-slate-400">View badges in Profile</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Total Perfects</div>
          <div className="font-display mt-1 text-xl font-extrabold text-fuchsia-300">
            {profile.totalPerfects.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">{profile.totalPlays} completed runs</div>
        </GlassCard>
      </div>

      {/* Regional Spotlight */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
            <Compass className="h-5 w-5 text-cyan-300" />
            Explore World Regions
          </h2>
          <button
            type="button"
            onClick={() => {
              clearFilters();
              navigate('library');
            }}
            className="cursor-pointer text-xs font-semibold text-cyan-300 hover:text-cyan-200"
          >
            View All Songs →
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_REGIONS.map((region) => (
            <button
              key={region.key}
              type="button"
              onClick={() => openRegion(region.key)}
              className={`glass-panel group cursor-pointer rounded-2xl bg-gradient-to-br ${region.glow} p-4 text-left transition-all hover:scale-[1.01] hover:border-cyan-400/50`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-white">
                  {REGION_LABELS[region.key]}
                </span>
                <Disc3 className="h-4 w-4 text-cyan-300 transition-transform group-hover:rotate-45" />
              </div>
              <p className="mt-1 text-xs text-slate-300">{region.subtitle}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Quick Tools Strip */}
      <div className="grid gap-4 sm:grid-cols-2">
        <GlassCard className="flex items-center justify-between gap-4 p-4">
          <div>
            <h3 className="text-sm font-bold text-white">Import Your Own Legal Audio</h3>
            <p className="text-xs text-slate-400">
              Load personal .mp3 / .wav files privately on your device with auto beat detection.
            </p>
          </div>
          <NeonButton variant="secondary" size="sm" onClick={() => navigate('library')}>
            <Upload className="h-4 w-4" />
            Import
          </NeonButton>
        </GlassCard>

        <GlassCard className="flex items-center justify-between gap-4 p-4">
          <div>
            <h3 className="text-sm font-bold text-white">Bluetooth / Audio Sync Calibration</h3>
            <p className="text-xs text-slate-400">
              Tap along to a test beat so notes align accurately with your headphones or speakers.
            </p>
          </div>
          <NeonButton variant="secondary" size="sm" onClick={() => navigate('settings')}>
            <SlidersHorizontal className="h-4 w-4" />
            Calibrate
          </NeonButton>
        </GlassCard>
      </div>
    </div>
  );
}
