import Phaser from 'phaser';
import type { BeatmapChart, LaneIndex, NoteEvent } from '../../types/beatmap';
import type { JudgmentType, LiveHudState, RunResult } from '../../types/gameplay';
import type { GameSettings } from '../../types/player';
import type { DifficultyKey, SongMetadata } from '../../types/song';
import { playHitTick } from '../../audio/soundEffects';
import { HOLD_TICK_INTERVAL_MS } from '../../utils/scoring';
import {
  JUDGMENT_COLORS,
  JUDGMENT_LABELS,
  JUDGMENT_WINDOWS_MS,
  computeNoteY,
  evaluateTimingDelta,
} from '../../utils/timing';
import { AudioClock } from '../systems/AudioClock';
import { InputManager, type HighwayGeometry } from '../systems/InputManager';
import { ScoreManager } from '../systems/ScoreManager';

export interface PlaySceneLaunchData {
  song: SongMetadata;
  chart: BeatmapChart;
  difficulty: DifficultyKey;
  settings: GameSettings;
  isDailyChallenge: boolean;
  onHudUpdate: (hud: LiveHudState) => void;
  onSongFinished: (result: RunResult) => void;
  onAudioReady: () => void;
  onError: (message: string) => void;
}

interface ActiveNoteVisual {
  note: NoteEvent;
  status: 'pending' | 'holding' | 'hit' | 'missed';
  container: Phaser.GameObjects.Container;
  bodyRect: Phaser.GameObjects.Rectangle;
  coreRect: Phaser.GameObjects.Rectangle;
  holdTrail?: Phaser.GameObjects.Rectangle;
  holdProgressRect?: Phaser.GameObjects.Rectangle;
  nextHoldTickMs: number;
}

const LANE_COLORS = [0x00f0ff, 0xff2ef5, 0xa855f7, 0x00f0ff];

export class PlayScene extends Phaser.Scene {
  private launchData!: PlaySceneLaunchData;
  private audioClock: AudioClock | null = null;
  private scoreManager!: ScoreManager;
  private inputManager: InputManager | null = null;
  private geometry!: HighwayGeometry;

  private highwayLayer!: Phaser.GameObjects.Graphics;
  private laneGlows: Phaser.GameObjects.Rectangle[] = [];
  private receptorPads: Phaser.GameObjects.Rectangle[] = [];
  private keyHintTexts: Phaser.GameObjects.Text[] = [];
  private chordLineLayer!: Phaser.GameObjects.Graphics;
  private noteLayer!: Phaser.GameObjects.Layer;
  private fxLayer!: Phaser.GameObjects.Layer;
  private judgmentText!: Phaser.GameObjects.Text;
  private judgmentTween?: Phaser.Tweens.Tween;

  private noteVisuals: ActiveNoteVisual[] = [];
  private nextSpawnIndex = 0;
  private scrollPxPerMs = 0.6;
  private audioReady = false;
  private finished = false;
  private paused = false;
  private lastHudPushTime = 0;
  private totalDurationMs = 30000;

  constructor() {
    super({ key: 'PlayScene' });
  }

  init(data: PlaySceneLaunchData): void {
    this.launchData = data;
    this.scoreManager = new ScoreManager();
    this.noteVisuals = [];
    this.nextSpawnIndex = 0;
    this.audioReady = false;
    this.finished = false;
    this.paused = false;
    this.lastHudPushTime = 0;
  }

  create(): void {
    this.createParticleTexture();
    this.geometry = this.computeGeometry(this.scale.width, this.scale.height);
    this.updateScrollSpeed();

    this.highwayLayer = this.add.graphics();
    this.chordLineLayer = this.add.graphics();
    this.noteLayer = this.add.layer();
    this.fxLayer = this.add.layer();

    this.buildHighwayVisuals();

    this.judgmentText = this.add
      .text(this.geometry.left + this.geometry.width / 2, this.geometry.hitLineY - 92, '', {
        fontFamily: 'Orbitron, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#FFB800',
        stroke: '#060714',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setAlpha(0);

    this.inputManager = new InputManager(
      this,
      this.geometry,
      this.launchData.settings.keyBindings,
      {
        onLanePress: (lane) => this.handleLanePress(lane),
        onLaneRelease: (lane) => this.handleLaneRelease(lane),
      },
    );

    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    void this.bootAudio();
  }

  private createParticleTexture(): void {
    if (this.textures.exists('neon-spark')) return;
    const g = this.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(6, 6, 6);
    g.generateTexture('neon-spark', 12, 12);
    g.destroy();
  }

  private computeGeometry(width: number, height: number): HighwayGeometry {
    const highwayWidth =
      width <= 540 ? Math.max(260, width - 16) : Math.min(480, Math.round(width * 0.88));
    const left = Math.round((width - highwayWidth) / 2);
    const laneWidth = highwayWidth / 4;
    const hitLineY = Math.round(height * 0.82);
    return { left, width: highwayWidth, laneWidth, hitLineY, height };
  }

  private updateScrollSpeed(): void {
    const baseRate = this.launchData.chart.scrollRate ?? 0.68;
    const scale = this.launchData.settings.noteSpeedScale;
    this.scrollPxPerMs = (this.geometry.height * baseRate * scale) / 1000;
  }

  private buildHighwayVisuals(): void {
    this.laneGlows.forEach((g) => g.destroy());
    this.receptorPads.forEach((p) => p.destroy());
    this.keyHintTexts.forEach((t) => t.destroy());
    this.laneGlows = [];
    this.receptorPads = [];
    this.keyHintTexts = [];

    const { left, laneWidth, hitLineY, height } = this.geometry;

    for (let i = 0; i < 4; i++) {
      const cx = left + laneWidth * i + laneWidth / 2;
      const glow = this.add
        .rectangle(cx, height / 2, laneWidth - 4, height, LANE_COLORS[i], 0)
        .setDepth(1);
      this.laneGlows.push(glow);

      const pad = this.add
        .rectangle(cx, hitLineY, laneWidth - 10, 22, LANE_COLORS[i], 0.14)
        .setStrokeStyle(2, LANE_COLORS[i], 0.72)
        .setDepth(4);
      this.receptorPads.push(pad);

      const keyLabel = this.launchData.settings.keyBindings[i] ?? '';
      const hint = this.add
        .text(cx, hitLineY + 34, keyLabel, {
          fontFamily: 'Orbitron, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#94A3B8',
        })
        .setOrigin(0.5)
        .setDepth(5)
        .setVisible(this.launchData.settings.showKeyHints && this.scale.width >= 640);
      this.keyHintTexts.push(hint);
    }

    this.redrawStaticHighway();
  }

  private redrawStaticHighway(feverActive = false): void {
    const g = this.highwayLayer;
    const { left, width, laneWidth, hitLineY, height } = this.geometry;
    g.clear();

    // Highway background panel
    g.fillStyle(0x070a1d, 0.88);
    g.fillRect(left, 0, width, height);

    // Outer neon border
    const borderColor = feverActive ? 0xffb800 : 0x00f0ff;
    g.lineStyle(feverActive ? 3 : 2, borderColor, feverActive ? 0.82 : 0.45);
    g.strokeRect(left, 0, width, height);

    // Lane dividers
    g.lineStyle(1, 0xffffff, 0.1);
    for (let i = 1; i < 4; i++) {
      const x = left + laneWidth * i;
      g.lineBetween(x, 0, x, height);
    }

    // Glowing horizontal hit line
    g.lineStyle(3, 0x00f0ff, 0.9);
    g.lineBetween(left, hitLineY, left + width, hitLineY);
    g.lineStyle(10, 0x00f0ff, 0.14);
    g.lineBetween(left, hitLineY, left + width, hitLineY);
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.scene.isActive()) return;
    this.geometry = this.computeGeometry(gameSize.width, gameSize.height);
    this.updateScrollSpeed();
    this.inputManager?.setGeometry(this.geometry);
    this.buildHighwayVisuals();
    this.judgmentText?.setPosition(
      this.geometry.left + this.geometry.width / 2,
      this.geometry.hitLineY - 92,
    );

    // Reposition active notes horizontally to match new lane width
    for (const item of this.noteVisuals) {
      const { left, laneWidth } = this.geometry;
      const laneW = laneWidth - 14;
      item.container.x = left + item.note.lane * laneWidth + laneWidth / 2;
      item.bodyRect.setSize(laneW, item.bodyRect.height);
      item.coreRect.setSize(Math.max(12, laneW - 14), item.coreRect.height);
      if (item.holdTrail) {
        item.holdTrail.setSize(Math.max(16, laneW * 0.48), item.holdTrail.height);
      }
      if (item.holdProgressRect) {
        item.holdProgressRect.setSize(Math.max(12, laneW * 0.36), item.holdProgressRect.height);
      }
    }
  }

  private async bootAudio(): Promise<void> {
    try {
      const clock = new AudioClock(this.launchData.settings.masterVolume);
      await clock.load(this.launchData.song.audioUrl);
      if (this.finished || !this.scene.isActive()) {
        clock.dispose();
        return;
      }

      this.audioClock = clock;
      const lastNote = this.launchData.chart.notes[this.launchData.chart.notes.length - 1];
      const lastNoteEnd = lastNote ? lastNote.timeMs + (lastNote.durationMs ?? 0) + 1200 : 0;
      this.totalDurationMs = Math.max(clock.durationMs, lastNoteEnd);

      await clock.start(0);
      this.audioReady = true;
      this.launchData.onAudioReady();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start audio playback.';
      this.launchData.onError(msg);
    }
  }

  public setPaused(paused: boolean): void {
    if (this.finished || this.paused === paused) return;
    this.paused = paused;
    this.inputManager?.setEnabled(!paused);
    if (paused) {
      this.audioClock?.pause();
    } else {
      void this.audioClock?.resume();
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.launchData.settings = settings;
    this.audioClock?.setVolume(settings.masterVolume);
    this.inputManager?.setKeyBindings(settings.keyBindings);
    this.updateScrollSpeed();
    this.keyHintTexts.forEach((txt, idx) => {
      txt.setText(settings.keyBindings[idx] ?? '');
      txt.setVisible(settings.showKeyHints && this.scale.width >= 640);
    });
  }

  update(time: number): void {
    if (!this.audioReady || !this.audioClock || this.paused || this.finished) return;

    const currentMs = this.audioClock.getEffectiveTimeMs(this.launchData.settings.audioOffsetMs);
    this.spawnVisibleNotes(currentMs);
    this.updateNotesAndHolds(currentMs);
    this.drawChordConnectors();

    if (time - this.lastHudPushTime >= 50) {
      this.lastHudPushTime = time;
      const progress = this.totalDurationMs > 0 ? currentMs / this.totalDurationMs : 0;
      this.launchData.onHudUpdate(this.scoreManager.getHudState(progress));
    }

    const allNotesProcessed =
      this.nextSpawnIndex >= this.launchData.chart.notes.length &&
      this.noteVisuals.length === 0;

    if (this.audioClock.hasEnded() || (allNotesProcessed && currentMs >= this.totalDurationMs)) {
      this.finishSong(true);
    }
  }

  private spawnVisibleNotes(currentMs: number): void {
    const notes = this.launchData.chart.notes;
    const lookaheadMs = this.geometry.hitLineY / Math.max(0.15, this.scrollPxPerMs) + 320;

    while (this.nextSpawnIndex < notes.length) {
      const note = notes[this.nextSpawnIndex];
      if (note.timeMs > currentMs + lookaheadMs) break;
      this.createNoteVisual(note);
      this.nextSpawnIndex += 1;
    }
  }

  private createNoteVisual(note: NoteEvent): void {
    const { left, laneWidth } = this.geometry;
    const laneColor = LANE_COLORS[note.lane];
    const tileW = laneWidth - 14;
    const tileH = 26;
    const cx = left + note.lane * laneWidth + laneWidth / 2;

    const container = this.add.container(cx, -100);
    const items: Phaser.GameObjects.GameObject[] = [];

    let holdTrail: Phaser.GameObjects.Rectangle | undefined;
    let holdProgressRect: Phaser.GameObjects.Rectangle | undefined;

    if (note.type === 'hold' && (note.durationMs ?? 0) > 0) {
      const trailHeight = Math.max(20, (note.durationMs ?? 0) * this.scrollPxPerMs);
      holdTrail = this.add
        .rectangle(0, -trailHeight / 2, Math.max(16, tileW * 0.48), trailHeight, laneColor, 0.28)
        .setStrokeStyle(2, laneColor, 0.72);
      holdProgressRect = this.add
        .rectangle(0, 0, Math.max(12, tileW * 0.34), 0, 0xffffff, 0.75)
        .setOrigin(0.5, 1);
      items.push(holdTrail, holdProgressRect);
    }

    const bodyRect = this.add
      .rectangle(0, 0, tileW, tileH, laneColor, 0.92)
      .setStrokeStyle(2, 0xffffff, 0.85);
    const coreRect = this.add.rectangle(0, 0, Math.max(12, tileW - 14), 8, 0xffffff, 0.88);
    items.push(bodyRect, coreRect);

    container.add(items);
    this.noteLayer.add(container);

    this.noteVisuals.push({
      note,
      status: 'pending',
      container,
      bodyRect,
      coreRect,
      holdTrail,
      holdProgressRect,
      nextHoldTickMs: note.timeMs + HOLD_TICK_INTERVAL_MS,
    });
  }

  private updateNotesAndHolds(currentMs: number): void {
    const { hitLineY, height } = this.geometry;
    const toRemove: ActiveNoteVisual[] = [];

    for (const item of this.noteVisuals) {
      const y = computeNoteY(item.note.timeMs, currentMs, hitLineY, this.scrollPxPerMs);

      if (item.status === 'holding') {
        // Pin head to hit line while the hold tail shrinks smoothly into it
        const holdEndMs = item.note.timeMs + (item.note.durationMs ?? 0);
        const remainingMs = Math.max(0, holdEndMs - currentMs);
        const remainingPx = remainingMs * this.scrollPxPerMs;

        item.container.y = hitLineY;
        if (item.holdTrail) {
          item.holdTrail.setSize(item.holdTrail.width, Math.max(4, remainingPx));
          item.holdTrail.y = -remainingPx / 2;
          item.holdTrail.setFillStyle(0xffb800, 0.45);
        }
        if (item.holdProgressRect) {
          item.holdProgressRect.setSize(item.holdProgressRect.width, Math.max(4, remainingPx));
          item.holdProgressRect.y = 0;
        }

        while (currentMs >= item.nextHoldTickMs && item.nextHoldTickMs <= holdEndMs) {
          this.scoreManager.addHoldTick();
          item.nextHoldTickMs += HOLD_TICK_INTERVAL_MS;
        }

        if (currentMs >= holdEndMs - 25) {
          item.status = 'hit';
          this.spawnHitBurst(item.container.x, hitLineY, 0xffb800);
          toRemove.push(item);
        }
        continue;
      }

      item.container.y = y;

      if (item.status === 'pending' && currentMs - item.note.timeMs > JUDGMENT_WINDOWS_MS.missAfter) {
        item.status = 'missed';
        item.bodyRect.setFillStyle(0x475569, 0.45);
        item.holdTrail?.setFillStyle(0x475569, 0.2);
        this.registerJudgment('miss', null);
      }

      const tailOffsetPx =
        item.note.type === 'hold' ? (item.note.durationMs ?? 0) * this.scrollPxPerMs : 0;
      if (y - tailOffsetPx > height + 80) {
        toRemove.push(item);
      }
    }

    if (toRemove.length > 0) {
      for (const item of toRemove) {
        item.container.destroy();
      }
      this.noteVisuals = this.noteVisuals.filter((n) => !toRemove.includes(n));
    }
  }

  private drawChordConnectors(): void {
    const g = this.chordLineLayer;
    g.clear();

    const pendingByGroup = new Map<string, ActiveNoteVisual[]>();
    for (const item of this.noteVisuals) {
      if (item.status === 'pending' && item.note.chordGroup) {
        const list = pendingByGroup.get(item.note.chordGroup) ?? [];
        list.push(item);
        pendingByGroup.set(item.note.chordGroup, list);
      }
    }

    for (const group of pendingByGroup.values()) {
      if (group.length < 2) continue;
      group.sort((a, b) => a.container.x - b.container.x);
      const first = group[0];
      const last = group[group.length - 1];
      g.lineStyle(3, 0xffb800, 0.72);
      g.lineBetween(first.container.x, first.container.y, last.container.x, last.container.y);
    }
  }

  private handleLanePress(lane: LaneIndex): void {
    this.flashLane(lane, true);
    if (!this.audioReady || !this.audioClock || this.paused || this.finished) return;

    const currentMs = this.audioClock.getEffectiveTimeMs(this.launchData.settings.audioOffsetMs);

    // Find earliest pending note in this lane
    const candidate = this.noteVisuals.find(
      (item) => item.status === 'pending' && item.note.lane === lane,
    );
    if (!candidate) return;

    const deltaMs = currentMs - candidate.note.timeMs;
    const judgment = evaluateTimingDelta(deltaMs);
    if (!judgment) return;

    if (judgment === 'miss') {
      candidate.status = 'missed';
      candidate.bodyRect.setFillStyle(0x475569, 0.45);
      this.registerJudgment('miss', deltaMs);
      return;
    }

    this.registerJudgment(judgment, deltaMs);
    this.spawnHitBurst(candidate.container.x, this.geometry.hitLineY, LANE_COLORS[lane]);

    if (this.launchData.settings.hapticsEnabled && navigator.vibrate) {
      navigator.vibrate(10);
    }

    if (candidate.note.type === 'hold' && (candidate.note.durationMs ?? 0) > 0) {
      candidate.status = 'holding';
      candidate.bodyRect.setFillStyle(0xffb800, 1);
    } else {
      candidate.status = 'hit';
      candidate.container.destroy();
      this.noteVisuals = this.noteVisuals.filter((n) => n !== candidate);
    }
  }

  private handleLaneRelease(lane: LaneIndex): void {
    this.flashLane(lane, false);
    if (!this.audioReady || !this.audioClock || this.paused || this.finished) return;

    const holdingNote = this.noteVisuals.find(
      (item) => item.status === 'holding' && item.note.lane === lane,
    );
    if (!holdingNote) return;

    const currentMs = this.audioClock.getEffectiveTimeMs(this.launchData.settings.audioOffsetMs);
    const holdEndMs = holdingNote.note.timeMs + (holdingNote.note.durationMs ?? 0);

    // Allow 140ms early-release tolerance on long tiles
    if (holdEndMs - currentMs <= 140) {
      holdingNote.status = 'hit';
      this.spawnHitBurst(holdingNote.container.x, this.geometry.hitLineY, 0xffb800);
      holdingNote.container.destroy();
      this.noteVisuals = this.noteVisuals.filter((n) => n !== holdingNote);
    } else {
      holdingNote.status = 'missed';
      holdingNote.bodyRect.setFillStyle(0x475569, 0.45);
      holdingNote.holdTrail?.setFillStyle(0x475569, 0.2);
      this.registerJudgment('miss', null);
    }
  }

  private registerJudgment(judgment: JudgmentType, deltaMs: number | null): void {
    this.scoreManager.applyJudgment(judgment, deltaMs);
    playHitTick(judgment, this.launchData.settings.sfxVolume);

    const hud = this.scoreManager.getHudState(
      this.totalDurationMs > 0
        ? (this.audioClock?.getEffectiveTimeMs(this.launchData.settings.audioOffsetMs) ?? 0) /
            this.totalDurationMs
        : 0,
    );
    this.redrawStaticHighway(hud.feverActive);
    this.launchData.onHudUpdate(hud);

    this.judgmentText.setText(JUDGMENT_LABELS[judgment]);
    this.judgmentText.setColor(JUDGMENT_COLORS[judgment]);
    this.judgmentText.setAlpha(1).setScale(1.16);
    this.judgmentTween?.stop();
    this.judgmentTween = this.tweens.add({
      targets: this.judgmentText,
      scale: 0.96,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
    });
  }

  private flashLane(lane: LaneIndex, pressed: boolean): void {
    const glow = this.laneGlows[lane];
    const pad = this.receptorPads[lane];
    if (!glow || !pad) return;

    glow.setFillStyle(LANE_COLORS[lane], pressed ? 0.16 : 0);
    pad.setFillStyle(LANE_COLORS[lane], pressed ? 0.52 : 0.14);
    pad.setScale(pressed ? 1.05 : 1);
  }

  private spawnHitBurst(x: number, y: number, tint: number): void {
    if (this.launchData.settings.reducedMotion) return;

    const ring = this.add.circle(x, y, 16, tint, 0.35).setStrokeStyle(2, 0xffffff, 0.85);
    this.fxLayer.add(ring);
    this.tweens.add({
      targets: ring,
      scale: 2.3,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    const emitter = this.add.particles(x, y, 'neon-spark', {
      speed: { min: 90, max: 240 },
      angle: { min: 210, max: 330 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 260,
      quantity: 8,
      tint,
      emitting: false,
    });
    this.fxLayer.add(emitter);
    emitter.explode(8);
    this.time.delayedCall(300, () => emitter.destroy());
  }

  public finishSong(completed: boolean): void {
    if (this.finished) return;
    this.finished = true;
    this.inputManager?.setEnabled(false);
    this.audioClock?.dispose();
    this.audioClock = null;

    const result = this.scoreManager.finalize(
      this.launchData.song.id,
      this.launchData.song.title,
      this.launchData.difficulty,
      completed,
      this.launchData.isDailyChallenge,
    );
    this.launchData.onSongFinished(result);
  }

  private cleanup(): void {
    this.scale.off('resize', this.handleResize, this);
    this.inputManager?.destroy();
    this.inputManager = null;
    this.audioClock?.dispose();
    this.audioClock = null;
  }
}
