import { useCallback, useEffect, useState } from 'react';
import { Flame, Pause, Play, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { NeonButton } from '../../components/ui/NeonButton';
import { DIFFICULTY_META } from '../../data/taxonomy';
import { PhaserStage } from '../../game/PhaserStage';
import { useGameStore } from '../../store/useGameStore';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import type { BeatmapChart } from '../../types/beatmap';
import type { RunResult } from '../../types/gameplay';
import { formatScore } from '../../utils/scoring';

export function GameplayScreen() {
  const activeSongId = useGameStore((s) => s.activeSongId);
  const activeDifficulty = useGameStore((s) => s.activeDifficulty);
  const isDailyChallengeRun = useGameStore((s) => s.isDailyChallengeRun);
  const isPaused = useGameStore((s) => s.isPaused);
  const hud = useGameStore((s) => s.hud);
  const sessionNonce = useGameStore((s) => s.sessionNonce);
  const setPaused = useGameStore((s) => s.setPaused);
  const updateHud = useGameStore((s) => s.updateHud);
  const restartSession = useGameStore((s) => s.restartSession);
  const finishSession = useGameStore((s) => s.finishSession);
  const navigate = useGameStore((s) => s.navigate);

  const songs = useLibraryStore((s) => s.songs);
  const getChartForSong = useLibraryStore((s) => s.getChartForSong);
  const userTrackCount = useLibraryStore((s) => Object.keys(s.userTrackRecords).length);

  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const setAudioOffsetMs = useSettingsStore((s) => s.setAudioOffsetMs);

  const recordRunResult = usePlayerStore((s) => s.recordRunResult);

  const song = songs.find((s) => s.id === activeSongId);

  const [chart, setChart] = useState<BeatmapChart | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!activeSongId) {
      Promise.resolve().then(() => {
        if (!cancelled) setErrorMsg('No song selected.');
      });
      return () => {
        cancelled = true;
      };
    }

    getChartForSong(activeSongId, activeDifficulty)
      .then((loaded) => {
        if (!cancelled) setChart(loaded);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load song chart.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSongId, activeDifficulty, sessionNonce, getChartForSong]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPaused(!isPaused);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaused, setPaused]);

  const handleSongFinished = useCallback(
    async (result: RunResult) => {
      if (!song) return;
      const unlocked = await recordRunResult(result, song, userTrackCount);
      finishSession(result, unlocked);
    },
    [song, recordRunResult, userTrackCount, finishSession],
  );

  if (!song) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <div className="glass-panel max-w-md rounded-2xl p-6 text-center">
          <p className="text-sm text-rose-300">{errorMsg ?? 'Track unavailable.'}</p>
          <NeonButton className="mt-4" onClick={() => navigate('library')}>
            Back to Library
          </NeonButton>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      {/* Phaser 3 Canvas Stage */}
      {chart && !errorMsg && (
        <PhaserStage
          song={song}
          chart={chart}
          difficulty={activeDifficulty}
          settings={settings}
          isPaused={isPaused}
          isDailyChallenge={isDailyChallengeRun}
          sessionNonce={sessionNonce}
          onHudUpdate={updateHud}
          onSongFinished={(res) => void handleSongFinished(res)}
          onAudioReady={() => setAudioReady(true)}
          onError={(msg) => setErrorMsg(msg)}
        />
      )}

      {/* Top Gameplay HUD Overlay */}
      <div className="safe-pt pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto max-w-4xl px-3 pt-3 sm:px-6">
        <div className="glass-panel pointer-events-auto flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-bold text-white sm:text-sm">{song.title}</span>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase ${DIFFICULTY_META[activeDifficulty].badgeClass}`}
              >
                {activeDifficulty}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-white/10 sm:w-48">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-[width] duration-75"
                style={{ width: `${Math.round(hud.progress * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-right">
              <div className="font-display text-lg font-extrabold text-white sm:text-2xl">
                {formatScore(hud.score)}
              </div>
              <div className="flex items-center justify-end gap-2 text-[11px]">
                <span className="text-cyan-300">{hud.accuracy.toFixed(1)}%</span>
                <span
                  className={`inline-flex items-center gap-0.5 font-bold ${
                    hud.feverActive ? 'text-amber-300' : 'text-fuchsia-300'
                  }`}
                >
                  {hud.feverActive && <Flame className="h-3 w-3" />}
                  {hud.combo}x (x{hud.multiplier})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaused(!isPaused)}
              aria-label="Pause game"
              className="cursor-pointer rounded-xl border border-white/15 bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading Audio Overlay */}
      {!audioReady && !errorMsg && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060714]/85 backdrop-blur-md">
          <div className="glass-panel neon-border-cyan rounded-2xl px-8 py-6 text-center">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
            <div className="font-display mt-3 text-sm font-bold text-cyan-200">
              Syncing Audio & Neon Highway...
            </div>
            <p className="mt-1 text-xs text-slate-400">{song.title}</p>
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {errorMsg && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="glass-panel max-w-md rounded-2xl p-6 text-center">
            <XCircle className="mx-auto h-10 w-10 text-rose-400" />
            <h3 className="mt-3 text-base font-bold text-white">Audio Playback Interrupted</h3>
            <p className="mt-1 text-xs text-slate-300">{errorMsg}</p>
            <div className="mt-4 flex justify-center gap-3">
              <NeonButton onClick={restartSession}>Retry</NeonButton>
              <NeonButton variant="ghost" onClick={() => navigate('library')}>
                Back
              </NeonButton>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {isPaused && !errorMsg && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="glass-panel neon-border-cyan w-full max-w-sm space-y-5 rounded-3xl p-6">
            <div className="text-center">
              <h2 className="font-display text-xl font-extrabold text-white">Paused</h2>
              <p className="text-xs text-slate-400">{song.title}</p>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-black/35 p-4 text-xs">
              <div>
                <div className="mb-1 flex justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Volume2 className="h-3.5 w-3.5" /> Music Volume
                  </span>
                  <span>{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-300">Audio Offset Sync</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAudioOffsetMs(settings.audioOffsetMs - 10)}
                    className="cursor-pointer rounded-md border border-white/15 px-2 py-0.5 text-slate-200 hover:bg-white/10"
                  >
                    -10ms
                  </button>
                  <span className="font-display w-14 text-center font-bold text-cyan-300">
                    {settings.audioOffsetMs}ms
                  </span>
                  <button
                    type="button"
                    onClick={() => setAudioOffsetMs(settings.audioOffsetMs + 10)}
                    className="cursor-pointer rounded-md border border-white/15 px-2 py-0.5 text-slate-200 hover:bg-white/10"
                  >
                    +10ms
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <NeonButton size="lg" onClick={() => setPaused(false)}>
                <Play className="h-4 w-4 fill-current" />
                Resume
              </NeonButton>
              <NeonButton variant="secondary" onClick={restartSession}>
                <RotateCcw className="h-4 w-4" />
                Restart Song
              </NeonButton>
              <NeonButton variant="ghost" onClick={() => navigate('library')}>
                Exit to Library
              </NeonButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
