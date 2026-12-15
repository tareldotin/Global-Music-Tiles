import { Suspense, lazy, useEffect } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { DailyChallengeView } from '../features/challenges/DailyChallengeView';
import { ResultsScreen } from '../features/gameplay/ResultsScreen';
import { HomeDashboard } from '../features/home/HomeDashboard';
import { LeaderboardView } from '../features/leaderboard/LeaderboardView';
import { MusicLibrary } from '../features/library/MusicLibrary';
import { ProfileView } from '../features/profile/ProfileView';
import { SettingsAndCalibrationView } from '../features/settings/SettingsAndCalibrationView';
import { useGameStore } from '../store/useGameStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { usePlayerStore } from '../store/usePlayerStore';

const GameplayScreen = lazy(() =>
  import('../features/gameplay/GameplayScreen').then((m) => ({ default: m.GameplayScreen })),
);

export function App() {
  const activeScreen = useGameStore((s) => s.activeScreen);
  const sessionNonce = useGameStore((s) => s.sessionNonce);
  const hydrateUserTracks = useLibraryStore((s) => s.hydrateUserTracks);
  const hydratePlayer = usePlayerStore((s) => s.hydratePlayer);

  useEffect(() => {
    void hydrateUserTracks();
    void hydratePlayer();
  }, [hydrateUserTracks, hydratePlayer]);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeDashboard />;
      case 'library':
        return <MusicLibrary />;
      case 'gameplay':
        return (
          <Suspense
            fallback={
              <div className="flex h-dvh items-center justify-center bg-[#060714] text-sm font-semibold text-cyan-300">
                Loading Rhythm Engine...
              </div>
            }
          >
            <GameplayScreen key={`session-${sessionNonce}`} />
          </Suspense>
        );
      case 'results':
        return <ResultsScreen />;
      case 'challenges':
        return <DailyChallengeView />;
      case 'leaderboard':
        return <LeaderboardView />;
      case 'profile':
        return <ProfileView />;
      case 'settings':
        return <SettingsAndCalibrationView />;
    }
  };

  return <AppShell>{renderScreen()}</AppShell>;
}
