import { describe, expect, it } from 'vitest';
import {
  analyzeAudioFrame,
  computeHeatShift,
  INITIAL_BEAT_HEAT,
} from '../beatHeatAnalyzer';

describe('beatHeatAnalyzer', () => {
  it('stays near zero on silence', () => {
    const silent = new Uint8Array(512);
    const silentTd = new Uint8Array(1024).fill(128);
    const next = analyzeAudioFrame(
      silent,
      48000,
      INITIAL_BEAT_HEAT,
      0.016,
      silentTd
    );
    expect(next.beat).toBeLessThan(0.01);
    expect(next.thump).toBeLessThan(0.02);
    expect(next.heat).toBeLessThan(0.01);
  });

  it('detects sudden bass impulse + time-domain spike and decays smoothly', () => {
    const bassHit = new Uint8Array(512);
    // Bins 1..5 correspond to ~46-234Hz at 48kHz / 1024 FFT
    for (let i = 1; i <= 5; i++) {
      bassHit[i] = 240;
    }
    const loudTd = new Uint8Array(1024).fill(230);

    const hitState = analyzeAudioFrame(
      bassHit,
      48000,
      INITIAL_BEAT_HEAT,
      0.016,
      loudTd
    );
    expect(hitState.beat).toBeGreaterThan(0.5);
    expect(hitState.thump).toBeGreaterThan(0.15);

    const silent = new Uint8Array(512);
    const decayed = analyzeAudioFrame(silent, 48000, hitState, 0.08);
    expect(decayed.beat).toBeLessThan(hitState.beat);
    expect(decayed.beat).toBeGreaterThan(0);
  });

  it('ignores broadband high-frequency/vocal spikes without a real bass kick', () => {
    const vocalHiHat = new Uint8Array(512);
    // Energy strictly above kick band (500Hz - 10kHz)
    for (let i = 15; i <= 220; i++) {
      vocalHiHat[i] = 230;
    }
    const loudTd = new Uint8Array(1024).fill(230);

    const state = analyzeAudioFrame(
      vocalHiHat,
      48000,
      INITIAL_BEAT_HEAT,
      0.033,
      loudTd
    );
    expect(state.beat).toBeLessThan(0.05);
  });

  it('keeps beat pulse symmetrical with zero crooked tilt twitching', () => {
    const shift = computeHeatShift(260, 0.8, 0.95, 0.9, 1.2, 1.2);
    expect(shift.tiltDeg).toBe(0);
    expect(shift.scalePulse).toBeGreaterThan(1.0);
    expect(shift.scalePulse).toBeLessThanOrEqual(1.085);
  });

  it('ramps spectral heat and drives smooth artwork/background pulse', () => {
    const loud = new Uint8Array(512).fill(210);
    const loudTd = new Uint8Array(1024).fill(220);
    let state = { ...INITIAL_BEAT_HEAT };
    for (let i = 0; i < 20; i++) {
      state = analyzeAudioFrame(loud, 48000, state, 0.05, loudTd);
    }
    expect(state.heat).toBeGreaterThan(0.55);

    const calmShift = computeHeatShift(260, 0, 0, 0, 1.0, 1.0);
    const hotShift = computeHeatShift(260, state.heat, 0.9, 0.85, 1.2, 1.25);

    expect(hotShift.hueShiftDeg).toBeGreaterThan(calmShift.hueShiftDeg);
    expect(hotShift.speedMult).toBeGreaterThan(calmShift.speedMult);
    expect(hotShift.chromaBoost).toBeGreaterThan(calmShift.chromaBoost);
    expect(hotShift.scalePulse).toBeGreaterThan(1.04);
    expect(hotShift.tiltDeg).toBe(0);
    expect(hotShift.bgScale).toBeGreaterThan(1.12);
    expect(hotShift.glowSpreadPx).toBeGreaterThan(70);
  });
});
