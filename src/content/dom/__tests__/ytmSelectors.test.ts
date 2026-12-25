import { describe, expect, it } from 'vitest';
import { computePlaybackTiming, parseClockSeconds } from '../ytmSelectors';

describe('parseClockSeconds', () => {
  it('parses mm:ss and hh:mm:ss timestamps', () => {
    expect(parseClockSeconds('3:48')).toBe(228);
    expect(parseClockSeconds('0:05')).toBe(5);
    expect(parseClockSeconds('1:02:15')).toBe(3735);
    expect(parseClockSeconds('invalid')).toBeNull();
  });
});

describe('computePlaybackTiming', () => {
  it('returns raw video timing when no MSE offset is present', () => {
    const res = computePlaybackTiming({
      rawTime: 45.25,
      rawDuration: 228.4,
      barTime: 45,
      barDuration: 228,
    });
    expect(res.offset).toBe(0);
    expect(res.currentTime).toBeCloseTo(45.25, 2);
    expect(res.duration).toBeCloseTo(228.4, 2);
  });

  it('subtracts cumulative MSE offset during gapless autoplay', () => {
    // Previous tracks ended at 603.4s; current 3:48 (228s) track is at 107.9s
    const res = computePlaybackTiming({
      rawTime: 711.3,
      rawDuration: 831.4,
      barTime: 108,
      barDuration: 228,
    });
    expect(res.offset).toBeCloseTo(603.4, 1);
    expect(res.currentTime).toBeCloseTo(107.9, 1);
    expect(res.duration).toBe(228);
  });

  it('uses barTime offset when video.duration is still stale at autoplay transition', () => {
    // Track 3 ended at 632s; Track 4 (228s) just started at 2s, rawDuration still 632s
    const res = computePlaybackTiming({
      rawTime: 634.2,
      rawDuration: 632,
      barTime: 2,
      barDuration: 228,
    });
    expect(res.offset).toBeCloseTo(632.2, 1);
    expect(res.currentTime).toBeCloseTo(2, 1);
    expect(res.duration).toBe(228);
  });

  it('handles autoplay transition when new track is longer than previous rawTime', () => {
    // Previous track ended at 167s (2:47); new track is 204s (3:24) at barTime 0
    const res = computePlaybackTiming({
      rawTime: 167,
      rawDuration: 167,
      barTime: 0,
      barDuration: 204,
    });
    expect(res.offset).toBeCloseTo(167, 1);
    expect(res.currentTime).toBe(0);
    expect(res.duration).toBe(204);
  });

  it('preserves user seek target even before player bar aria-valuenow catches up', () => {
    // Non-MSE seek from 7s to 105s while barTime is still 7
    const normalSeek = computePlaybackTiming({
      rawTime: 105,
      rawDuration: 194,
      barTime: 7,
      barDuration: 194,
    });
    expect(normalSeek.offset).toBe(0);
    expect(normalSeek.currentTime).toBe(105);
    expect(normalSeek.duration).toBe(194);

    // MSE seek from 7s to 105s (offset 500s) while barTime is still 7
    const mseSeek = computePlaybackTiming({
      rawTime: 605,
      rawDuration: 694,
      barTime: 7,
      barDuration: 194,
    });
    expect(mseSeek.offset).toBe(500);
    expect(mseSeek.currentTime).toBe(105);
    expect(mseSeek.duration).toBe(194);
  });

  it('falls back to raw video timing when player bar is unavailable', () => {
    const res = computePlaybackTiming({
      rawTime: 12.5,
      rawDuration: 180,
      barTime: null,
      barDuration: null,
    });
    expect(res).toEqual({ currentTime: 12.5, duration: 180, offset: 0 });
  });
});
