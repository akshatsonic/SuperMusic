import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, mergeSettings } from '../../../shared/defaults';
import {
  PITCH_MIN_DELAY_SEC,
  PITCH_WINDOW_SEC,
  buildPitchModChannels,
  clampPitchSemitones,
  computePitchModCycleHz,
  computePitchModPlaybackRate,
  formatSemitones,
  semitonesToRatio,
} from '../pitchShifter';

describe('pitchShifter', () => {
  it('converts semitones to exact frequency ratios and clamps to [-12, +12]', () => {
    expect(semitonesToRatio(0)).toBeCloseTo(1, 6);
    expect(semitonesToRatio(12)).toBeCloseTo(2, 6);
    expect(semitonesToRatio(-12)).toBeCloseTo(0.5, 6);
    expect(semitonesToRatio(24)).toBeCloseTo(2, 6);
    expect(semitonesToRatio(-24)).toBeCloseTo(0.5, 6);
    expect(semitonesToRatio(7)).toBeCloseTo(Math.pow(2, 7 / 12), 6);
    expect(clampPitchSemitones(0.004)).toBe(0);
    expect(clampPitchSemitones(Number.NaN)).toBe(0);
  });

  it('computes modulator cycle Hz and AudioBufferSourceNode playbackRate accurately', () => {
    expect(computePitchModCycleHz(0)).toBe(0);
    expect(computePitchModPlaybackRate(0, 48000)).toBe(0);

    const upOctaveHz = computePitchModCycleHz(12, 0.07);
    expect(upOctaveHz).toBeCloseTo(1 / 0.07, 5);

    const downOctaveHz = computePitchModCycleHz(-12, 0.07);
    expect(downOctaveHz).toBeCloseTo(0.5 / 0.07, 5);

    const rate = computePitchModPlaybackRate(12, 48000, 4096, 0.07);
    expect(rate).toBeCloseTo(((1 / 0.07) * 4096) / 48000, 5);
  });

  it('generates click-free constant-sum Hann windows and bounded monotonic ramps', () => {
    const up = buildPitchModChannels('up', 4096);
    const down = buildPitchModChannels('down', 4096);

    expect(up.winA[0]).toBe(0);
    expect(up.winA[4095]).toBe(0);
    expect(up.delayA[0]).toBeCloseTo(PITCH_MIN_DELAY_SEC + PITCH_WINDOW_SEC, 6);
    expect(up.delayA[4095]).toBeCloseTo(PITCH_MIN_DELAY_SEC, 6);
    expect(up.delayA[100]!).toBeLessThan(up.delayA[50]!);

    expect(down.delayA[0]).toBeCloseTo(PITCH_MIN_DELAY_SEC, 6);
    expect(down.delayA[4095]).toBeCloseTo(PITCH_MIN_DELAY_SEC + PITCH_WINDOW_SEC, 6);
    expect(down.delayA[100]!).toBeGreaterThan(down.delayA[50]!);

    // Constant amplitude sum = 1 across interior samples away from wrap guard
    for (let i = 4; i < 4092; i++) {
      if (i === 2047 || i === 2048) continue;
      expect(up.winA[i]! + up.winB[i]!).toBeCloseTo(1, 2);
      expect(up.delayA[i]).toBeGreaterThanOrEqual(PITCH_MIN_DELAY_SEC);
      expect(up.delayA[i]).toBeLessThanOrEqual(
        PITCH_MIN_DELAY_SEC + PITCH_WINDOW_SEC + 1e-6
      );
      expect(down.delayB[i]).toBeGreaterThanOrEqual(PITCH_MIN_DELAY_SEC);
      expect(down.delayB[i]).toBeLessThanOrEqual(
        PITCH_MIN_DELAY_SEC + PITCH_WINDOW_SEC + 1e-6
      );
    }
  });

  it('formats semitones cleanly and migrates legacy settings without pitchSemitones', () => {
    expect(formatSemitones(0)).toBe('0 st');
    expect(formatSemitones(3)).toBe('+3 st');
    expect(formatSemitones(-2.5)).toBe('-2.5 st');

    expect(DEFAULT_SETTINGS.audio.pitchSemitones).toBe(0);
    const merged = mergeSettings(DEFAULT_SETTINGS, {
      audio: { playbackRate: 1.1 },
    });
    expect(merged.audio.pitchSemitones).toBe(0);
    expect(merged.audio.playbackRate).toBe(1.1);
  });
});
