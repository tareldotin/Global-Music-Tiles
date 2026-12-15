import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { App } from '../src/app/App';
import { useGameStore, type AppScreen } from '../src/store/useGameStore';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('App root mounting & screen rendering', () => {
  it('mounts App into #root and renders all primary screens without throwing', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    const rootEl = document.getElementById('root');
    expect(rootEl).not.toBeNull();

    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => errors.push(e.error ?? e.message);
    window.addEventListener('error', onError);

    const root = createRoot(rootEl!);
    await act(async () => {
      root.render(<App />);
    });

    expect(errors).toEqual([]);
    expect(rootEl!.textContent).toContain('GLOBAL MUSIC TILES');
    expect(rootEl!.textContent).toContain('Feel the Rhythm of Every Culture');

    const screensToCheck: Array<{ screen: AppScreen; expectedText: string }> = [
      { screen: 'library', expectedText: 'Global Music Library' },
      { screen: 'challenges', expectedText: 'Daily Challenge' },
      { screen: 'leaderboard', expectedText: 'Global Leaderboards' },
      { screen: 'profile', expectedText: 'Music Passport' },
      { screen: 'settings', expectedText: 'Setup & Calibration' },
      { screen: 'results', expectedText: 'Return Home' },
    ];

    for (const { screen, expectedText } of screensToCheck) {
      await act(async () => {
        useGameStore.getState().navigate(screen);
      });
      expect(errors).toEqual([]);
      expect(rootEl!.textContent).toContain(expectedText);
    }

    await act(async () => {
      root.unmount();
    });
    window.removeEventListener('error', onError);
  });
});
