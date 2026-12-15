import type Phaser from 'phaser';
import type { LaneIndex } from '../../types/beatmap';

export interface HighwayGeometry {
  left: number;
  width: number;
  laneWidth: number;
  hitLineY: number;
  height: number;
}

export interface InputCallbacks {
  onLanePress: (lane: LaneIndex) => void;
  onLaneRelease: (lane: LaneIndex) => void;
}

export class InputManager {
  private scene: Phaser.Scene;
  private geometry: HighwayGeometry;
  private keyMap = new Map<string, LaneIndex>();
  private activePointerLanes = new Map<number, LaneIndex>();
  private activeKeys = new Set<string>();
  private laneHoldCounts = [0, 0, 0, 0];
  private callbacks: InputCallbacks;
  private enabled = true;

  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handlePointerDownBound: (p: Phaser.Input.Pointer) => void;
  private handlePointerUpBound: (p: Phaser.Input.Pointer) => void;

  constructor(
    scene: Phaser.Scene,
    geometry: HighwayGeometry,
    keyBindings: [string, string, string, string],
    callbacks: InputCallbacks,
  ) {
    this.scene = scene;
    this.geometry = geometry;
    this.callbacks = callbacks;
    this.setKeyBindings(keyBindings);

    // Enable up to 4 simultaneous touch points on phones & tablets
    this.scene.input.addPointer(3);

    this.handleKeyDownBound = (e) => this.onKeyDown(e);
    this.handleKeyUpBound = (e) => this.onKeyUp(e);
    this.handlePointerDownBound = (p) => this.onPointerDown(p);
    this.handlePointerUpBound = (p) => this.onPointerUp(p);

    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    this.scene.input.on('pointerdown', this.handlePointerDownBound);
    this.scene.input.on('pointerup', this.handlePointerUpBound);
    this.scene.input.on('pointerupoutside', this.handlePointerUpBound);
  }

  setGeometry(geometry: HighwayGeometry): void {
    this.geometry = geometry;
  }

  setKeyBindings(bindings: [string, string, string, string]): void {
    this.keyMap.clear();
    bindings.forEach((key, idx) => {
      this.keyMap.set(key.toUpperCase(), idx as LaneIndex);
    });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.releaseAll();
    }
  }

  isLanePressed(lane: LaneIndex): boolean {
    return this.laneHoldCounts[lane] > 0;
  }

  private pressLane(lane: LaneIndex): void {
    this.laneHoldCounts[lane] += 1;
    if (this.laneHoldCounts[lane] === 1) {
      this.callbacks.onLanePress(lane);
    }
  }

  private releaseLane(lane: LaneIndex): void {
    if (this.laneHoldCounts[lane] <= 0) return;
    this.laneHoldCounts[lane] -= 1;
    if (this.laneHoldCounts[lane] === 0) {
      this.callbacks.onLaneRelease(lane);
    }
  }

  private releaseAll(): void {
    this.activeKeys.clear();
    this.activePointerLanes.clear();
    for (let i = 0; i < 4; i++) {
      if (this.laneHoldCounts[i] > 0) {
        this.laneHoldCounts[i] = 0;
        this.callbacks.onLaneRelease(i as LaneIndex);
      }
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (!this.enabled || e.repeat) return;
    const key = e.key.toUpperCase();
    const lane = this.keyMap.get(key);
    if (lane === undefined || this.activeKeys.has(key)) return;
    this.activeKeys.add(key);
    this.pressLane(lane);
  }

  private onKeyUp(e: KeyboardEvent): void {
    const key = e.key.toUpperCase();
    const lane = this.keyMap.get(key);
    if (lane === undefined || !this.activeKeys.has(key)) return;
    this.activeKeys.delete(key);
    this.releaseLane(lane);
  }

  private pointerToLane(x: number): LaneIndex | null {
    const { left, width, laneWidth } = this.geometry;
    if (x < left - 18 || x > left + width + 18) return null;
    const clampedX = Math.max(left, Math.min(left + width - 1, x));
    const idx = Math.floor((clampedX - left) / laneWidth);
    return Math.max(0, Math.min(3, idx)) as LaneIndex;
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (!this.enabled) return;
    const lane = this.pointerToLane(pointer.x);
    if (lane === null) return;
    this.activePointerLanes.set(pointer.id, lane);
    this.pressLane(lane);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    const lane = this.activePointerLanes.get(pointer.id);
    if (lane === undefined) return;
    this.activePointerLanes.delete(pointer.id);
    this.releaseLane(lane);
  }

  destroy(): void {
    this.releaseAll();
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    this.scene.input.off('pointerdown', this.handlePointerDownBound);
    this.scene.input.off('pointerup', this.handlePointerUpBound);
    this.scene.input.off('pointerupoutside', this.handlePointerUpBound);
  }
}
