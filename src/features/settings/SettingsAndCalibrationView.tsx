import { useEffect, useRef, useState } from 'react';
import { Keyboard, RotateCcw, SlidersHorizontal, Volume2 } from 'lucide-react';
import {
  getSharedAudioContext,
  playCalibrationClick,
  unlockSharedAudioContext,
} from '../../audio/soundEffects';
import { GlassCard } from '../../components/ui/GlassCard';
import { NeonButton } from '../../components/ui/NeonButton';
import { useSettingsStore } from '../../store/useSettingsStore';

export function SettingsAndCalibrationView() {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const setAudioOffsetMs = useSettingsStore((s) => s.setAudioOffsetMs);
  const setKeyBinding = useSettingsStore((s) => s.setKeyBinding);
  const resetSettings = useSettingsStore((s) => s.resetSettings);

  // Audio Calibration Wizard State
  const [calibrating, setCalibrating] = useState(false);
  const [tapSamples, setTapSamples] = useState<number[]>([]);
  const [beatFlash, setBeatFlash] = useState(false);
  const beatTimesRef = useRef<number[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const stopCalibration = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setCalibrating(false);
  };

  const startCalibration = async () => {
    await unlockSharedAudioContext();
    beatTimesRef.current = [];
    setTapSamples([]);
    setCalibrating(true);

    const triggerBeat = () => {
      const ctx = getSharedAudioContext();
      beatTimesRef.current.push(ctx.currentTime * 1000);
      if (beatTimesRef.current.length > 24) {
        beatTimesRef.current.shift();
      }
      playCalibrationClick(settings.sfxVolume);
      setBeatFlash(true);
      window.setTimeout(() => setBeatFlash(false), 110);
    };

    triggerBeat();
    timerRef.current = window.setInterval(triggerBeat, 600);
  };

  const handleCalibrationTap = () => {
    if (!calibrating || beatTimesRef.current.length === 0) return;
    const nowMs = getSharedAudioContext().currentTime * 1000;

    // Match tap to nearest metronome beat
    let nearestDelta = 0;
    let minAbs = Infinity;
    for (const beatMs of beatTimesRef.current) {
      const delta = nowMs - beatMs;
      if (Math.abs(delta) < minAbs) {
        minAbs = Math.abs(delta);
        nearestDelta = delta;
      }
    }

    if (Math.abs(nearestDelta) > 260) return;
    const nextSamples = [...tapSamples, Math.round(nearestDelta)].slice(-8);
    setTapSamples(nextSamples);

    const avg = Math.round(nextSamples.reduce((a, b) => a + b, 0) / nextSamples.length);
    setAudioOffsetMs(avg);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Setup & Calibration</h1>
          <p className="text-xs text-slate-300">
            Tune audio lag, keyboard lanes, scroll speed, and visual accessibility.
          </p>
        </div>
        <NeonButton variant="ghost" size="sm" onClick={resetSettings}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </NeonButton>
      </div>

      {/* Audio Sync Calibration Wizard */}
      <GlassCard glow="cyan" className="space-y-4 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-white">
              <SlidersHorizontal className="h-4 w-4 text-cyan-300" />
              Audio Sync Calibration (Speakers & Bluetooth)
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Tap the beat pad in time with the pulse sound to measure your device latency.
            </p>
          </div>
          <span className="font-display rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-sm font-bold text-cyan-200">
            {settings.audioOffsetMs > 0 ? `+${settings.audioOffsetMs}` : settings.audioOffsetMs} ms
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!calibrating ? (
            <NeonButton onClick={() => void startCalibration()}>Start Beat Test</NeonButton>
          ) : (
            <>
              <NeonButton variant="danger" onClick={stopCalibration}>
                Stop Test
              </NeonButton>
              <button
                type="button"
                onPointerDown={handleCalibrationTap}
                className={`cursor-pointer rounded-2xl border-2 px-6 py-3 font-display text-sm font-extrabold transition-all ${
                  beatFlash
                    ? 'border-amber-300 bg-amber-400/35 text-white scale-105'
                    : 'border-cyan-400 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
                }`}
              >
                TAP ON THE BEEP ({tapSamples.length}/8)
              </button>
            </>
          )}
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-slate-400">
            <span>Manual Fine-Tune (-250ms to +250ms)</span>
            <span>{settings.audioOffsetMs} ms</span>
          </div>
          <input
            type="range"
            min={-250}
            max={250}
            step={5}
            value={settings.audioOffsetMs}
            onChange={(e) => setAudioOffsetMs(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>
      </GlassCard>

      {/* Audio & Gameplay Speed */}
      <GlassCard className="space-y-4 p-6">
        <h2 className="font-display flex items-center gap-2 text-base font-bold text-white">
          <Volume2 className="h-4 w-4 text-fuchsia-300" />
          Audio & Tile Speed
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-300">
              <span>Music Volume</span>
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

          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-300">
              <span>Hit SFX Volume</span>
              <span>{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) / 100 })}
              className="w-full accent-fuchsia-400"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-300">
              <span>Scroll Speed</span>
              <span>{settings.noteSpeedScale.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={70}
              max={150}
              step={5}
              value={Math.round(settings.noteSpeedScale * 100)}
              onChange={(e) => updateSettings({ noteSpeedScale: Number(e.target.value) / 100 })}
              className="w-full accent-cyan-400"
            />
          </div>
        </div>
      </GlassCard>

      {/* Keyboard Controls & Accessibility */}
      <GlassCard className="space-y-4 p-6">
        <h2 className="font-display flex items-center gap-2 text-base font-bold text-white">
          <Keyboard className="h-4 w-4 text-cyan-300" />
          Desktop Lane Keys & Accessibility
        </h2>

        <div className="grid grid-cols-4 gap-3">
          {([0, 1, 2, 3] as const).map((lane) => (
            <div key={lane} className="rounded-xl border border-white/10 bg-black/35 p-3 text-center">
              <div className="text-[10px] text-slate-400">Lane {lane + 1}</div>
              <input
                type="text"
                maxLength={1}
                value={settings.keyBindings[lane]}
                onChange={(e) => setKeyBinding(lane, e.target.value)}
                aria-label={`Lane ${lane + 1} key binding`}
                className="font-display mt-1 w-12 rounded-lg border border-cyan-400/40 bg-[#070a1d] py-1 text-center text-base font-extrabold text-cyan-200 uppercase outline-none focus:border-cyan-300"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-3 pt-2 sm:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
            <span>Show Key Hints</span>
            <input
              type="checkbox"
              checked={settings.showKeyHints}
              onChange={(e) => updateSettings({ showKeyHints: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
            <span>Reduced Motion</span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
            <span>Touch Haptics</span>
            <input
              type="checkbox"
              checked={settings.hapticsEnabled}
              onChange={(e) => updateSettings({ hapticsEnabled: e.target.checked })}
              className="accent-cyan-400"
            />
          </label>
        </div>
      </GlassCard>
    </div>
  );
}
