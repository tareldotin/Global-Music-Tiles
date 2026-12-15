import type { BeatmapChart, LaneIndex, NoteEvent } from '../types/beatmap';
import type { DifficultyKey } from '../types/song';

/**
 * Pure client-side onset/beat detector for user-authorized local audio.
 * Analyzes an AudioBuffer in memory (audio never leaves the player's device)
 * and builds playable Easy / Normal / Hard / Expert charts.
 */
export function generateChartFromAudioBuffer(
  audioBuffer: AudioBuffer,
  songId: string,
  difficulty: DifficultyKey,
): { chart: BeatmapChart; estimatedBpm: number } {
  const channel = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const windowSize = Math.floor(sampleRate * 0.025); // 25ms energy windows
  const energies: number[] = [];

  for (let i = 0; i < channel.length; i += windowSize) {
    let sumSq = 0;
    const end = Math.min(channel.length, i + windowSize);
    for (let j = i; j < end; j++) {
      sumSq += channel[j] * channel[j];
    }
    energies.push(Math.sqrt(sumSq / Math.max(1, end - i)));
  }

  // Adaptive local threshold peak picking
  const rawPeaksMs: number[] = [];
  const contextRadius = 8; // ~200ms each side
  const sensitivity =
    difficulty === 'easy'
      ? 1.55
      : difficulty === 'normal'
        ? 1.32
        : difficulty === 'hard'
          ? 1.18
          : 1.08;

  for (let i = 2; i < energies.length - 1; i++) {
    let localAvg = 0;
    let count = 0;
    for (let k = Math.max(0, i - contextRadius); k <= Math.min(energies.length - 1, i + contextRadius); k++) {
      localAvg += energies[k];
      count++;
    }
    localAvg /= Math.max(1, count);

    if (
      energies[i] > Math.max(0.035, localAvg * sensitivity) &&
      energies[i] >= energies[i - 1] &&
      energies[i] >= energies[i + 1]
    ) {
      const timeMs = Math.round(((i * windowSize) / sampleRate) * 1000);
      if (timeMs >= 800) {
        rawPeaksMs.push(timeMs);
      }
    }
  }

  // Estimate BPM from inter-onset intervals
  const intervals: number[] = [];
  for (let i = 1; i < Math.min(rawPeaksMs.length, 140); i++) {
    const dt = rawPeaksMs[i] - rawPeaksMs[i - 1];
    if (dt >= 250 && dt <= 950) {
      intervals.push(dt);
    }
  }
  intervals.sort((a, b) => a - b);
  const medianInterval = intervals.length > 0 ? intervals[Math.floor(intervals.length / 2)] : 500;
  let estimatedBpm = Math.round(60000 / Math.max(250, medianInterval));
  while (estimatedBpm < 80) estimatedBpm *= 2;
  while (estimatedBpm > 175) estimatedBpm = Math.round(estimatedBpm / 2);

  const minSpacingMs =
    difficulty === 'easy'
      ? 420
      : difficulty === 'normal'
        ? 280
        : difficulty === 'hard'
          ? 185
          : 135;

  const notes: NoteEvent[] = [];
  let lastAcceptedMs = -1000;
  let prevLane: LaneIndex = 0;

  for (let idx = 0; idx < rawPeaksMs.length; idx++) {
    const t = rawPeaksMs[idx];
    if (t - lastAcceptedMs < minSpacingMs) continue;

    const lane = (((prevLane + 1 + (idx % 3 === 0 ? 1 : 0)) % 4) as LaneIndex);
    const nextT = rawPeaksMs[idx + 1];
    const gapToNext = nextT ? nextT - t : 0;

    const makeHold = gapToNext >= 580 && idx % 6 === 0;
    notes.push(
      makeHold
        ? {
            id: `${songId}-${difficulty}-u${notes.length}`,
            timeMs: t,
            lane,
            type: 'hold',
            durationMs: Math.min(620, Math.round(gapToNext * 0.62)),
          }
        : {
            id: `${songId}-${difficulty}-u${notes.length}`,
            timeMs: t,
            lane,
            type: 'tap',
          },
    );

    lastAcceptedMs = t;
    prevLane = lane;
  }

  // Fallback pulse grid if an ambient track had very few sharp transients
  if (notes.length < 8) {
    const stepMs = Math.round(60000 / estimatedBpm);
    const totalMs = Math.floor(audioBuffer.duration * 1000) - 500;
    let laneIdx = 0;
    for (let t = 1200; t < totalMs; t += stepMs * (difficulty === 'easy' ? 2 : 1)) {
      notes.push({
        id: `${songId}-${difficulty}-fb${notes.length}`,
        timeMs: t,
        lane: (laneIdx % 4) as LaneIndex,
        type: 'tap',
      });
      laneIdx++;
    }
  }

  const scrollRate =
    difficulty === 'easy' ? 0.54 : difficulty === 'normal' ? 0.68 : difficulty === 'hard' ? 0.84 : 0.98;

  return {
    estimatedBpm,
    chart: {
      version: 1,
      songId,
      difficulty,
      bpm: estimatedBpm,
      scrollRate,
      notes,
    },
  };
}
