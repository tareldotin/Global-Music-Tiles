import { Award, Home, Library, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { GlassCard } from '../../components/ui/GlassCard';
import { GradeBadge } from '../../components/ui/GradeBadge';
import { NeonButton } from '../../components/ui/NeonButton';
import { ACHIEVEMENTS } from '../../data/achievements';
import { DIFFICULTY_META } from '../../data/taxonomy';
import { useGameStore } from '../../store/useGameStore';
import { formatScore } from '../../utils/scoring';

export function ResultsScreen() {
  const result = useGameStore((s) => s.lastResult);
  const unlockedIds = useGameStore((s) => s.lastUnlockedAchievements);
  const restartSession = useGameStore((s) => s.restartSession);
  const navigate = useGameStore((s) => s.navigate);

  if (!result) {
    return (
      <GlassCard className="p-8 text-center">
        <p className="text-sm text-slate-300">No recent run summary found.</p>
        <NeonButton className="mt-4" onClick={() => navigate('home')}>
          Return Home
        </NeonButton>
      </GlassCard>
    );
  }

  const unlockedObjects = ACHIEVEMENTS.filter((a) => unlockedIds.includes(a.id));

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <GlassCard glow="cyan" className="p-6 sm:p-8">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-bold uppercase ${DIFFICULTY_META[result.difficulty].badgeClass}`}
              >
                {result.difficulty}
              </span>
              {result.isDailyChallenge && (
                <span className="rounded-md border border-fuchsia-400/40 bg-fuchsia-500/20 px-2 py-0.5 text-xs font-bold text-fuchsia-200">
                  Daily Challenge
                </span>
              )}
            </div>
            <h1 className="font-display mt-2 text-2xl font-extrabold text-white">
              {result.songTitle}
            </h1>
            <p className="mt-1 text-xs text-slate-300">
              {result.counts.miss === 0
                ? 'Full Combo! Incredible rhythm precision.'
                : 'Performance recorded to your profile.'}
            </p>
          </div>

          <GradeBadge grade={result.grade} size="lg" />
        </div>

        {/* Big Metrics */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5 text-center">
            <div className="text-[11px] text-slate-400">Score</div>
            <div className="font-display mt-1 text-lg font-extrabold text-white sm:text-2xl">
              {formatScore(result.score)}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5 text-center">
            <div className="text-[11px] text-slate-400">Accuracy</div>
            <div className="font-display mt-1 text-lg font-extrabold text-cyan-300 sm:text-2xl">
              {result.accuracy.toFixed(2)}%
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/35 p-3.5 text-center">
            <div className="text-[11px] text-slate-400">Max Combo</div>
            <div className="font-display mt-1 text-lg font-extrabold text-fuchsia-300 sm:text-2xl">
              {result.maxCombo}x
            </div>
          </div>
        </div>

        {/* Judgment Breakdown */}
        <div className="mt-5 grid grid-cols-4 gap-2 text-center text-xs">
          <div className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-2.5">
            <div className="font-bold text-amber-300">PERFECT</div>
            <div className="font-display mt-1 text-base font-bold text-white">
              {result.counts.perfect}
            </div>
          </div>
          <div className="rounded-xl border border-cyan-400/25 bg-cyan-400/10 p-2.5">
            <div className="font-bold text-cyan-300">GREAT</div>
            <div className="font-display mt-1 text-base font-bold text-white">
              {result.counts.great}
            </div>
          </div>
          <div className="rounded-xl border border-violet-400/25 bg-violet-400/10 p-2.5">
            <div className="font-bold text-violet-300">GOOD</div>
            <div className="font-display mt-1 text-base font-bold text-white">
              {result.counts.good}
            </div>
          </div>
          <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-2.5">
            <div className="font-bold text-rose-300">MISS</div>
            <div className="font-display mt-1 text-base font-bold text-white">
              {result.counts.miss}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-amber-300">
          <Sparkles className="h-4 w-4" />
          <span>+{result.xpEarned} XP Earned</span>
        </div>

        {/* Newly Unlocked Achievements */}
        {unlockedObjects.length > 0 && (
          <div className="mt-5 space-y-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Award className="h-4 w-4" />
              Achievements Unlocked!
            </div>
            {unlockedObjects.map((ach) => (
              <div key={ach.id} className="text-xs text-white">
                <strong>{ach.title}</strong> — <span className="text-slate-300">{ach.description}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <NeonButton onClick={restartSession}>
            <RotateCcw className="h-4 w-4" />
            Retry
          </NeonButton>
          <NeonButton variant="secondary" onClick={() => navigate('library')}>
            <Library className="h-4 w-4" />
            Library
          </NeonButton>
          <NeonButton variant="secondary" onClick={() => navigate('leaderboard')}>
            <Trophy className="h-4 w-4" />
            Ranks
          </NeonButton>
          <NeonButton variant="ghost" onClick={() => navigate('home')}>
            <Home className="h-4 w-4" />
            Home
          </NeonButton>
        </div>
      </GlassCard>
    </div>
  );
}
