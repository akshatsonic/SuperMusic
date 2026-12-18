import { describe, expect, it } from 'vitest';
import {
  StereoTailRingBuffer,
  computeMashupTriggerLeadSec,
} from '../crossfadeRingBuffer';

describe('StereoTailRingBuffer', () => {
  it('captures chronological stereo samples across wrap-around boundaries', () => {
    const ring = new StereoTailRingBuffer(2000, 1.0); // 2000 sample capacity
    const chunkA = new Float32Array(1400).fill(0.25);
    const chunkB = new Float32Array(1000).fill(0.5);

    ring.push(chunkA, chunkA);
    ring.push(chunkB, chunkB);

    expect(ring.availableSamples).toBe(2000);

    const tail = ring.extractSeamlessTail(1.0, 0.1);
    expect(tail).not.toBeNull();
    expect(tail!.rms).toBeGreaterThan(0.2);
    // Final samples of the extracted buffer should come from chunkB (0.5)
    expect(tail!.left[tail!.left.length - 1]).toBeCloseTo(0.5, 2);
  });

  it('returns null for dead-silent outro tails', () => {
    const ring = new StereoTailRingBuffer(1000, 1.0);
    const silence = new Float32Array(1000).fill(0.0005);
    ring.push(silence, silence);

    expect(ring.extractSeamlessTail(1.0, 0.1)).toBeNull();
  });

  it('computes safe mashup trigger lead time and skips very short tracks', () => {
    expect(computeMashupTriggerLeadSec(10, 4)).toBe(0);
    expect(computeMashupTriggerLeadSec(200, 4)).toBeCloseTo(3.4, 2);
    expect(computeMashupTriggerLeadSec(30, 8)).toBeCloseTo(3.6, 2);
  });
});
