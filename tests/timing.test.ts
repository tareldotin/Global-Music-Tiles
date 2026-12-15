import { describe, expect, it } from 'vitest';
import {
  clampOffsetMs,
  computeNoteY,
  evaluateTimingDelta,
  getEffectiveTimeMs,
} from '../src/utils/timing';

describe('rhythm timing utilities', () => {
  it('evaluates exact judgment windows cleanly', () => {
    expect(evaluateTimingDelta(0)).toBe('perfect');
    expect(evaluateTimingDelta(-45)).toBe('perfect');
    expect(evaluateTimingDelta(45)).toBe('perfect');

    expect(evaluateTimingDelta(46)).toBe('great');
    expect(evaluateTimingDelta(-85)).toBe('great');

    expect(evaluateTimingDelta(86)).toBe('good');
    expect(evaluateTimingDelta(-125)).toBe('good');

    expect(evaluateTimingDelta(135)).toBe('miss');
    expect(evaluateTimingDelta(-190)).toBeNull();
  });

  it('applies calibration offset consistently so delayed Bluetooth audio aligns', () => {
    expect(getEffectiveTimeMs(1120, 120)).toBe(1000);
    expect(clampOffsetMs(500)).toBe(250);
    expect(clampOffsetMs(-400)).toBe(-250);
  });

  it('computes note Y monotonically from audio time with zero drift', () => {
    const hitLineY = 600;
    const scrollPxPerMs = 0.5;
    // 400ms before hit -> 200px above hitLine
    expect(computeNoteY(2000, 1600, hitLineY, scrollPxPerMs)).toBe(400);
    // Exact hit time -> directly on hitLineY
    expect(computeNoteY(2000, 2000, hitLineY, scrollPxPerMs)).toBe(600);
    // 100ms past hit -> 50px below hitLineY
    expect(computeNoteY(2000, 2100, hitLineY, scrollPxPerMs)).toBe(650);
  });
});
