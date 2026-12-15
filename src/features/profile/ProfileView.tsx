import { useState } from 'react';
import { Award, Check, Globe2, Lock, Sparkles, User } from 'lucide-react';
import { GlassCard } from '../../components/ui/GlassCard';
import { GradeBadge } from '../../components/ui/GradeBadge';
import { NeonButton } from '../../components/ui/NeonButton';
import { ACHIEVEMENTS } from '../../data/achievements';
import { useLibraryStore } from '../../store/useLibraryStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import { levelFromXp } from '../../utils/scoring';

const COUNTRY_CODES = ['GL', 'US', 'JP', 'IN', 'BR', 'KR', 'DE', 'NG', 'GB', 'FR', 'CA', 'AU'];

export function ProfileView() {
  const profile = usePlayerStore((s) => s.profile);
  const bests = usePlayerStore((s) => s.bests);
  const achievements = usePlayerStore((s) => s.achievements);
  const updateProfileMeta = usePlayerStore((s) => s.updateProfileMeta);
  const songs = useLibraryStore((s) => s.songs);

  const [username, setUsername] = useState(profile.username);
  const [countryCode, setCountryCode] = useState(profile.countryCode);
  const [savedNotice, setSavedNotice] = useState(false);

  const levelInfo = levelFromXp(profile.xp);
  const bestList = Object.values(bests).sort((a, b) => b.bestScore - a.bestScore);

  const handleSave = async () => {
    await updateProfileMeta({ username, countryCode });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Profile Card */}
        <GlassCard glow="cyan" className="p-6 lg:col-span-2">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-cyan-300/60 shadow-[0_0_25px_rgba(0,240,255,0.28)]"
                style={{
                  background: `linear-gradient(135deg, hsl(${profile.avatarHue}, 90%, 50%), hsl(${(profile.avatarHue + 90) % 360}, 85%, 45%))`,
                }}
              >
                <User className="h-8 w-8 text-slate-950" />
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-white">
                  {profile.username}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-cyan-300">
                  <span>Level {levelInfo.level}</span>
                  <span>•</span>
                  <span>{profile.xp.toLocaleString()} Total XP</span>
                  <span>•</span>
                  <span>{profile.countryCode}</span>
                </div>
              </div>
            </div>

            <div className="w-full sm:w-52">
              <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                <span>Next Level</span>
                <span>
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-300">Player Nickname</label>
              <input
                type="text"
                maxLength={20}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-300">Country Code</label>
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-[#090d22] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <NeonButton className="w-full" size="md" onClick={() => void handleSave()}>
                {savedNotice ? (
                  <>
                    <Check className="h-4 w-4" /> Saved
                  </>
                ) : (
                  'Save Profile'
                )}
              </NeonButton>
            </div>
          </div>
        </GlassCard>

        {/* Global Passport Card */}
        <GlassCard className="space-y-3 p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Globe2 className="h-4 w-4 text-cyan-300" />
            Music Passport
          </div>
          <div className="text-xs text-slate-400">Countries Played</div>
          <div className="flex flex-wrap gap-1.5">
            {profile.countriesPlayed.length > 0 ? (
              profile.countriesPlayed.map((c) => (
                <span
                  key={c}
                  className="rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-200"
                >
                  {c}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">Play tracks to collect country stamps!</span>
            )}
          </div>
          <div className="pt-2 text-xs text-slate-400">Languages Explored</div>
          <div className="flex flex-wrap gap-1.5">
            {profile.languagesPlayed.length > 0 ? (
              profile.languagesPlayed.map((l) => (
                <span
                  key={l}
                  className="rounded-md border border-fuchsia-400/35 bg-fuchsia-500/10 px-2 py-0.5 text-[11px] font-semibold text-fuchsia-200"
                >
                  {l}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">None yet</span>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Achievements Showcase */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
            <Award className="h-5 w-5 text-amber-300" />
            Achievements ({Object.keys(achievements).length} / {ACHIEVEMENTS.length})
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = achievements[ach.id];
            return (
              <GlassCard
                key={ach.id}
                glow={unlocked ? 'cyan' : 'none'}
                className={`p-4 ${unlocked ? 'opacity-100' : 'opacity-60'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                      {unlocked ? (
                        <Sparkles className="h-4 w-4 text-amber-300" />
                      ) : (
                        <Lock className="h-4 w-4 text-slate-500" />
                      )}
                      {ach.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{ach.description}</p>
                  </div>
                  <span className="rounded-md border border-white/10 bg-black/35 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                    {ach.rarity}
                  </span>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Personal High Scores */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">Top Personal Records</h2>
        {bestList.length === 0 ? (
          <GlassCard className="p-6 text-center text-xs text-slate-400">
            Complete a song to record your first personal high score!
          </GlassCard>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {bestList.slice(0, 6).map((b) => {
              const song = songs.find((s) => s.id === b.songId);
              return (
                <GlassCard key={b.key} className="flex items-center justify-between p-4">
                  <div>
                    <div className="text-sm font-bold text-white">{song?.title ?? b.songId}</div>
                    <div className="text-xs text-slate-400">
                      {b.difficulty.toUpperCase()} · {b.bestAccuracy.toFixed(1)}% · Max {b.maxCombo}x
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-base font-bold text-cyan-300">
                      {b.bestScore.toLocaleString()}
                    </span>
                    <GradeBadge grade={b.bestGrade} />
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
