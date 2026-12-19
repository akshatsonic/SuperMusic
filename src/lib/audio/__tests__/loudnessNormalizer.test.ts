import { describe, expect, it } from 'vitest';
import {
  computeByteTimeDomainRms,
  gainToDecibels,
  stepNormalizerGain,
} from '../loudnessNormalizer';

describe('loudnessNormalizer', () => {
  it('computes 0 RMS for silent centered 128 samples and >0 for signal', () => {
    expect(computeByteTimeDomainRms(new Uint8Array([128, 128, 128, 128]))).toBe(0);
    const rms = computeByteTimeDomainRms(new Uint8Array([200, 56, 200, 56]));
    expect(rms).toBeGreaterThan(0.5);
  });

  it('boosts quiet tracks smoothly up to maxGain and ducks loud tracks fast', () => {
    let gain = 1;
    // Quiet track (rms 0.05 -> desired > 2.1, clamped to 2.1)
    for (let i = 0; i < 60; i++) {
      gain = stepNormalizerGain(gain, 0.05, true);
    }
    expect(gain).toBeGreaterThan(1.8);
    expect(gain).toBeLessThanOrEqual(2.1);

    // Sudden loud passage (rms 0.6 -> fast attack downward)
    const afterLoud = stepNormalizerGain(gain, 0.6, true);
    expect(afterLoud).toBeLessThan(gain - 0.3);
  });

  it('returns unity gain immediately when disabled', () => {
    expect(stepNormalizerGain(1.7, 0.05, false)).toBe(1);
    expect(gainToDecibels(1)).toBe(0);
  });
});
