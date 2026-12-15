import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Flame, Play, Target } from 'lucide-react';
import { unlockSharedAudioContext } from '../../audio/soundEffects';
import { GlassCard } from '../../components/ui/GlassCard';
import { NeonButton } from '../../components/ui/NeonButton';
import { DIFFICULTY_META, formatDuration } from '../../data/taxonomy';
import { useGameStore } from '../../store/useGameStore';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';

function getTimeUntilMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
    .toString()
    .padStart(2, '0')}`;
}

export function DailyChallengeView() {
  const daily = usePlayerStore((s) => s.dailyChallenge);
  const dailyCompletedCount = usePlayerStore((s) => s.dailyCompletedCount);
  const songs = useLibraryStore((s) => s.songs);
  const startSession = useGameStore((s) => s.startSession);

  const [countdown, setCountdown] = useState(getTimeUntilMidnight);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getTimeUntilMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const song = songs.find((s) => s.id === daily.songId) ?? songs[0];
  const dailyDifficulty = daily.difficulty ?? 'normal';

  const handleAccept = async () => {
    if (!song) return;
    try {
      await unlockSharedAudioContext();
    } catch {
      // Handled gracefully in scene
    }
    startSession(song.id, dailyDifficulty, true);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Daily Challenge</h1>
          <p className="text-xs text-slate-300">
            One global spotlight track every day with bonus XP rewards.
          </p>
        </div>
        <div className="glass-panel flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-cyan-200">
          <Clock className="h-4 w-4 text-cyan-300" />
          <span>Resets in</span>
          <strong className="font-display">{countdown}</strong>
        </div>
      </div>

      {song && (
        <GlassCard glow="magenta" className="overflow-hidden">
          <div
            className="p-6 sm:p-8"
            style={{
              background: `linear-gradient(135deg, ${song.coverGradient[0]}35, ${song.coverGradient[1]}55)`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-fuchsia-200">
                <Calendar className="h-3.5 w-3.5" />
                Challenge · {daily.dateKey}
              </span>
              <span
                className={`rounded-md border px-2.5 py-1 text-xs font-bold uppercase ${DIFFICULTY_META[dailyDifficulty].badgeClass}`}
              >
                {dailyDifficulty}
              </span>
            </div>

            <h2 className="font-display mt-4 text-3xl font-extrabold text-white">{song.title}</h2>
            <p className="mt-1 text-sm text-slate-200">
              {song.country} ({song.language}) · {song.bpm} BPM · {formatDuration(song.durationSec)}
            </p>
          </div>

          <div className="space-y-5 p-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Target className="h-4 w-4 text-cyan-300" />
                  Target Score
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-cyan-300">
                  {daily.targetScore.toLocaleString()}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Flame className="h-4 w-4 text-amber-300" />
                  Min Accuracy
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-amber-300">
                  {daily.targetAccuracy}%
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                <div className="text-xs text-slate-400">Reward & Best Attempt</div>
                <div className="font-display mt-1 text-xl font-extrabold text-fuchsia-300">
                  +{daily.bonusXp} XP
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  Your best: {daily.bestAttemptScore.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-200">
                <CheckCircle2
                  className={`h-5 w-5 ${daily.completed ? 'text-emerald-400' : 'text-slate-500'}`}
                />
                <span>
                  {daily.completed
                    ? 'Today’s challenge cleared! Replay anytime to push your high score.'
                    : 'Beat both target score and accuracy in a single run to earn the bonus XP.'}
                </span>
              </div>
              <NeonButton size="lg" onClick={() => void handleAccept()}>
                <Play className="h-4 w-4 fill-current" />
                {daily.completed ? 'Replay Challenge' : 'Start Challenge'}
              </NeonButton>
            </div>
          </div>
        </GlassCard>
      )}

      <GlassCard className="p-4 text-xs text-slate-300">
        Total Daily Challenges Completed: <strong className="text-white">{dailyCompletedCount}</strong>
      </GlassCard>
    </div>
  );
}
