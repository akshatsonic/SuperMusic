import { describe, expect, it } from 'vitest';
import { computeTrackFadeGain } from '../trackFadeCurve';

describe('computeTrackFadeGain', () => {
  it('returns unity gain when disabled, during ads, or with invalid duration', () => {
    expect(
      computeTrackFadeGain({
        currentTime: 0.2,
        duration: 180,
        fadeDurationSec: 3,
        enabled: false,
        isAd: false,
      })
    ).toBe(1);

    expect(
      computeTrackFadeGain({
        currentTime: 0.2,
        duration: 180,
        fadeDurationSec: 3,
        enabled: true,
        isAd: true,
      })
    ).toBe(1);

    expect(
      computeTrackFadeGain({
        currentTime: 0,
        duration: Number.NaN,
        fadeDurationSec: 3,
        enabled: true,
        isAd: false,
      })
    ).toBe(1);
  });

  it('ramps smoothly from near-silence to unity during fade-in', () => {
    const gStart = computeTrackFadeGain({
      currentTime: 0,
      duration: 200,
      fadeDurationSec: 4,
      enabled: true,
      isAd: false,
    });
    const gMid = computeTrackFadeGain({
      currentTime: 2,
      duration: 200,
      fadeDurationSec: 4,
      enabled: true,
      isAd: false,
    });
    const gAfter = computeTrackFadeGain({
      currentTime: 5,
      duration: 200,
      fadeDurationSec: 4,
      enabled: true,
      isAd: false,
    });

    expect(gStart).toBeCloseTo(0.001, 3);
    expect(gMid).toBeCloseTo(0.5, 2);
    expect(gAfter).toBe(1);
  });

  it('ramps smoothly from unity down to near-silence during fade-out', () => {
    const gBefore = computeTrackFadeGain({
      currentTime: 190,
      duration: 200,
      fadeDurationSec: 4,
      enabled: true,
      isAd: false,
    });
    const gMidOut = computeTrackFadeGain({
      currentTime: 198,
      duration: 200,
      fadeDurationSec: 4,
      enabled: true,
      isAd: false,
    });
    const gEnd = computeTrackFadeGain({
      currentTime: 200,
      duration: 200,
      fadeDurationSec: 4,
      enabled: true,
      isAd: false,
    });

    expect(gBefore).toBe(1);
    expect(gMidOut).toBeCloseTo(0.5, 2);
    expect(gEnd).toBeCloseTo(0.001, 3);
  });

  it('caps fade window cleanly on very short tracks', () => {
    const gCenter = computeTrackFadeGain({
      currentTime: 5,
      duration: 10,
      fadeDurationSec: 6,
      enabled: true,
      isAd: false,
    });
    expect(gCenter).toBe(1);
  });
});
