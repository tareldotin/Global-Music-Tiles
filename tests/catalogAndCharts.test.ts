import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { STARTER_SONGS, filterSongs } from '../src/data/songCatalog';
import type { BeatmapChart } from '../src/types/beatmap';
import type { DifficultyKey } from '../src/types/song';

const ROOT = path.resolve(__dirname, '..');

describe('starter catalog & generated charts integrity', () => {
  it('filters songs by query, region, country, and language', () => {
    const byCountry = filterSongs(STARTER_SONGS, {
      query: '',
      region: 'all',
      language: 'all',
      country: 'Japan',
    });
    expect(byCountry.some((s) => s.id === 'tokyo-neon-skyline')).toBe(true);

    const byLang = filterSongs(STARTER_SONGS, {
      query: '',
      region: 'all',
      language: 'Hindi',
      country: 'all',
    });
    expect(byLang.map((s) => s.id)).toContain('mumbai-midnight-pulse');

    const bySearch = filterSongs(STARTER_SONGS, {
      query: 'carnival',
      region: 'all',
      language: 'all',
      country: 'all',
    });
    expect(bySearch.map((s) => s.id)).toContain('rio-cyber-carnival');
  });

  it('ships valid audio files and non-overlapping synced beatmaps for every difficulty', () => {
    expect(STARTER_SONGS.length).toBeGreaterThanOrEqual(8);

    for (const song of STARTER_SONGS) {
      expect(song.licenseType).toBe('Original');
      const audioFile = path.join(ROOT, 'public', song.audioUrl.replace(/^\//, ''));
      expect(fs.existsSync(audioFile)).toBe(true);

      const diffs = Object.keys(song.difficulties) as DifficultyKey[];
      expect(diffs.length).toBe(4);

      for (const diff of diffs) {
        const spec = song.difficulties[diff]!;
        const chartFile = path.join(ROOT, 'public', spec.chartUrl!.replace(/^\//, ''));
        expect(fs.existsSync(chartFile)).toBe(true);

        const chart = JSON.parse(fs.readFileSync(chartFile, 'utf8')) as BeatmapChart;
        expect(chart.songId).toBe(song.id);
        expect(chart.difficulty).toBe(diff);
        expect(chart.notes.length).toBe(spec.noteCount);

        const laneEndTimes = [0, 0, 0, 0];
        let prevTime = -1;

        for (const note of chart.notes) {
          expect(note.lane).toBeGreaterThanOrEqual(0);
          expect(note.lane).toBeLessThanOrEqual(3);
          expect(note.timeMs).toBeGreaterThanOrEqual(prevTime);
          expect(note.timeMs).toBeGreaterThanOrEqual(laneEndTimes[note.lane]);

          laneEndTimes[note.lane] = note.timeMs + (note.durationMs ?? 0) + 95;
          prevTime = note.timeMs;
        }
      }
    }
  });
});
