import type { ReactNode } from 'react';
import {
  Calendar,
  Globe2,
  Home,
  Library,
  Settings,
  Trophy,
  User,
} from 'lucide-react';
import { useGameStore, type AppScreen } from '../../store/useGameStore';
import { usePlayerStore } from '../../store/usePlayerStore';
import { levelFromXp } from '../../utils/scoring';

interface NavItem {
  id: AppScreen;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'challenges', label: 'Daily', icon: Calendar },
  { id: 'leaderboard', label: 'Ranks', icon: Trophy },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Setup', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const activeScreen = useGameStore((s) => s.activeScreen);
  const navigate = useGameStore((s) => s.navigate);
  const profile = usePlayerStore((s) => s.profile);
  const levelInfo = levelFromXp(profile.xp);

  if (activeScreen === 'gameplay') {
    return <div className="neon-bg-grid h-dvh w-full overflow-hidden">{children}</div>;
  }

  return (
    <div className="neon-bg-grid flex min-h-dvh flex-col text-slate-100">
      {/* Top Desktop/Tablet Header */}
      <header className="safe-pt sticky top-0 z-30 border-b border-white/10 bg-[#060714]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex cursor-pointer items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-fuchsia-500/25 border border-cyan-400/40 shadow-[0_0_18px_rgba(0,240,255,0.2)]">
              <Globe2 className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold tracking-wider text-white sm:text-base">
                GLOBAL MUSIC TILES
              </div>
              <div className="text-[11px] text-cyan-300/80">World Rhythm Neon Stage</div>
            </div>
          </button>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-cyan-400/15 text-cyan-200 border border-cyan-400/45 shadow-[0_0_16px_rgba(0,240,255,0.18)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Player XP Pill */}
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="flex cursor-pointer items-center gap-2.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 hover:border-cyan-400/40"
          >
            <span className="font-display text-xs font-bold text-cyan-300">
              LV {levelInfo.level}
            </span>
            <span className="hidden text-xs font-medium text-slate-200 sm:inline">
              {profile.username}
            </span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:pb-8">{children}</main>

      {/* Mobile Bottom Nav */}
      <nav
        className="safe-pb fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#060714]/92 backdrop-blur-xl md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-6 gap-1 px-2 pt-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-cyan-300 bg-cyan-400/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
