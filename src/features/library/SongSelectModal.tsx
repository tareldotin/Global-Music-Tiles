import { useState } from 'react';
import { Globe2, Play, ShieldCheck, Trophy, X } from 'lucide-react';
import { unlockSharedAudioContext } from '../../audio/soundEffects';
import { GradeBadge } from '../../components/ui/GradeBadge';
import { NeonButton } from '../../components/ui/NeonButton';
import { DIFFICULTY_META, DIFFICULTY_ORDER, formatDuration } from '../../data/taxonomy';
import { useGameStore } from '../../store/useGameStore';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import type { DifficultyKey, SongMetadata } from '../../types/song';

interface SongSelectModalProps {
  song: SongMetadata;
  onClose: () => void;
}

export function SongSelectModal({ song, onClose }: SongSelectModalProps) {
  const availableDiffs = DIFFICULTY_ORDER.filter((d) => Boolean(song.difficulties[d]));
  const [difficulty, setDifficulty] = useState<DifficultyKey>(
    availableDiffs.includes('normal') ? 'normal' : availableDiffs[0] ?? 'normal',
  );

  const selectSong = useLibraryStore((s) => s.selectSong);
  const startSession = useGameStore((s) => s.startSession);
  const navigate = useGameStore((s) => s.navigate);
  const bests = usePlayerStore((s) => s.bests);

  const spec = song.difficulties[difficulty];
  const bestRecord = bests[`${song.id}::${difficulty}`];

  const handlePlay = async () => {
    try {
      await unlockSharedAudioContext();
    } catch {
      // Phaser PlayScene handles fallback unlock safely if needed
    }
    selectSong(song.id, difficulty);
    onClose();
    startSession(song.id, difficulty, false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Song details for ${song.title}`}
    >
      <div className="glass-panel neon-border-cyan w-full max-w-lg overflow-hidden rounded-3xl">
        {/* Header gradient */}
        <div
          className="relative p-6"
          style={{
            background: `linear-gradient(135deg, ${song.coverGradient[0]}45, ${song.coverGradient[1]}65)`,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close song modal"
            className="absolute right-4 top-4 cursor-pointer rounded-full bg-black/50 p-2 text-slate-200 hover:bg-black/75"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5">
              <Globe2 className="h-3.5 w-3.5 text-cyan-300" />
              {song.country}
            </span>
            <span className="rounded-full bg-black/55 px-2.5 py-0.5">{song.language}</span>
            <span className="rounded-full bg-black/55 px-2.5 py-0.5">{song.bpm} BPM</span>
            <span className="rounded-full bg-black/55 px-2.5 py-0.5">
              {formatDuration(song.durationSec)}
            </span>
          </div>

          <h2 className="font-display mt-3 text-2xl font-extrabold text-white">{song.title}</h2>
          <p className="text-sm text-slate-200">
            {song.artist} · {song.genre}
          </p>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Select Difficulty</span>
              {spec && <span className="text-cyan-300">{spec.noteCount} Tiles · Lv.{spec.level}</span>}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {availableDiffs.map((d) => {
                const meta = DIFFICULTY_META[d];
                const active = d === difficulty;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-center text-xs font-bold transition-all ${
                      active
                        ? meta.activeBg
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div>{meta.label}</div>
                    <div className="mt-0.5 text-[10px] opacity-80">
                      Lv.{song.difficulties[d]?.level}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Best */}
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 p-3.5">
            <div>
              <div className="text-xs text-slate-400">Personal Best ({DIFFICULTY_META[difficulty].label})</div>
              {bestRecord ? (
                <div className="mt-0.5 flex items-center gap-3">
                  <span className="font-display text-lg font-bold text-white">
                    {bestRecord.bestScore.toLocaleString()}
                  </span>
                  <span className="text-xs text-cyan-300">{bestRecord.bestAccuracy}%</span>
                  <span className="text-xs text-slate-400">Max {bestRecord.maxCombo}x</span>
                </div>
              ) : (
                <div className="mt-0.5 text-xs text-slate-300">No record yet — set the first score!</div>
              )}
            </div>
            {bestRecord && <GradeBadge grade={bestRecord.bestGrade} />}
          </div>

          {/* Legal Attribution Box */}
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-200/90">
            <div className="flex items-center gap-1.5 font-bold text-emerald-200">
              <ShieldCheck className="h-4 w-4" />
              License: {song.licenseType}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-emerald-100/80">
              {song.attributionText}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <NeonButton className="flex-1" size="lg" onClick={() => void handlePlay()}>
              <Play className="h-4 w-4 fill-current" />
              Play Now
            </NeonButton>
            <NeonButton
              variant="secondary"
              size="lg"
              onClick={() => {
                selectSong(song.id, difficulty);
                onClose();
                navigate('leaderboard');
              }}
            >
              <Trophy className="h-4 w-4" />
              Ranks
            </NeonButton>
          </div>
        </div>
      </div>
    </div>
  );
}
