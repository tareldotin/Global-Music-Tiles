import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { BeatmapChart } from '../types/beatmap';
import type { LiveHudState, RunResult } from '../types/gameplay';
import type { GameSettings } from '../types/player';
import type { DifficultyKey, SongMetadata } from '../types/song';
import { PlayScene, type PlaySceneLaunchData } from './scenes/PlayScene';

interface PhaserStageProps {
  song: SongMetadata;
  chart: BeatmapChart;
  difficulty: DifficultyKey;
  settings: GameSettings;
  isPaused: boolean;
  isDailyChallenge: boolean;
  sessionNonce: number;
  onHudUpdate: (hud: LiveHudState) => void;
  onSongFinished: (result: RunResult) => void;
  onAudioReady: () => void;
  onError: (msg: string) => void;
}

export function PhaserStage({
  song,
  chart,
  difficulty,
  settings,
  isPaused,
  isDailyChallenge,
  sessionNonce,
  onHudUpdate,
  onSongFinished,
  onAudioReady,
  onError,
}: PhaserStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<PlayScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const callbacksRef = useRef({ onHudUpdate, onSongFinished, onAudioReady, onError });
  useEffect(() => {
    callbacksRef.current = { onHudUpdate, onSongFinished, onAudioReady, onError };
  }, [onHudUpdate, onSongFinished, onAudioReady, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: container.clientWidth || 420,
      height: container.clientHeight || 720,
      transparent: true,
      antialias: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [],
    });
    gameRef.current = game;

    const launchData: PlaySceneLaunchData = {
      song,
      chart,
      difficulty,
      settings,
      isDailyChallenge,
      onHudUpdate: (hud) => callbacksRef.current.onHudUpdate(hud),
      onSongFinished: (res) => callbacksRef.current.onSongFinished(res),
      onAudioReady: () => callbacksRef.current.onAudioReady(),
      onError: (msg) => callbacksRef.current.onError(msg),
    };

    game.events.once(Phaser.Core.Events.READY, () => {
      const addedScene = game.scene.add('PlayScene', PlayScene, true, launchData) as PlayScene;
      sceneRef.current = addedScene;
    });

    return () => {
      sceneRef.current = null;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
    // Mount fresh Phaser instance only when starting/restarting a session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id, difficulty, sessionNonce]);

  useEffect(() => {
    sceneRef.current?.setPaused(isPaused);
  }, [isPaused]);

  useEffect(() => {
    sceneRef.current?.updateSettings(settings);
  }, [settings]);

  return (
    <div
      ref={containerRef}
      className="game-canvas-surface relative h-full w-full overflow-hidden"
      aria-label="Global Music Tiles gameplay stage"
    />
  );
}
