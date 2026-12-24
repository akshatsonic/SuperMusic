export interface BeatHeatState {
  bass: number;
  mid: number;
  treble: number;
  bassAvg: number;
  prevBass: number;
  beat: number;
  thump: number;
  heat: number;
  peak: number;
  /** Accumulated frame time (sec) for refractory beat gating */
  timeSec?: number;
  /** Timestamp (sec) of the last accepted kick transient */
  lastBeatAtSec?: number;
}

export const INITIAL_BEAT_HEAT: BeatHeatState = {
  bass: 0,
  mid: 0,
  treble: 0,
  bassAvg: 0.08,
  prevBass: 0,
  beat: 0,
  thump: 0,
  heat: 0,
  peak: 0,
  timeSec: 0,
  lastBeatAtSec: -10,
};

/** Minimum spacing between distinct kick impulses (~272 BPM max) to prevent jitter */
const BEAT_REFRACTORY_SEC = 0.22;

function avgBand(
  freqData: Uint8Array,
  fromBin: number,
  toBin: number
): number {
  const start = Math.max(0, fromBin);
  const end = Math.min(freqData.length - 1, Math.max(start, toBin));
  let sum = 0;
  let count = 0;
  for (let i = start; i <= end; i++) {
    sum += freqData[i] ?? 0;
    count++;
  }
  return count > 0 ? sum / (count * 255) : 0;
}

function computeTimeDomainPeak(timeDomainData?: Uint8Array): number {
  if (!timeDomainData || timeDomainData.length === 0) return 0;
  let sumSq = 0;
  const stride = Math.max(1, Math.floor(timeDomainData.length / 128));
  let count = 0;
  for (let i = 0; i < timeDomainData.length; i += stride) {
    const centered = ((timeDomainData[i] ?? 128) - 128) / 128;
    sumSq += centered * centered;
    count++;
  }
  const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
  return Math.min(1, rms * 2.1);
}

/**
 * Computes uniform kick-drum "beat" punch (0..1), smooth 808 "thump" (0..1),
 * and sustained spectral "heat" (0..1) using DC-excluded low-end bins,
 * adaptive baseline onset, bass spectral flux, and a refractory cooldown gate.
 */
export function analyzeAudioFrame(
  freqData: Uint8Array,
  sampleRate: number,
  prev: BeatHeatState,
  dtSec: number,
  timeDomainData?: Uint8Array
): BeatHeatState {
  if (freqData.length === 0) return prev;
  const clampedDt = Math.max(0.001, Math.min(0.1, dtSec));
  const timeSec = (prev.timeSec ?? 0) + clampedDt;
  let lastBeatAtSec = prev.lastBeatAtSec ?? -10;
  const nyquist = Math.max(8000, sampleRate / 2);
  const hzPerBin = nyquist / freqData.length;

  // Skip bin 0 (DC offset / sub-audible rumble) and tighten upper range away from vocals/snare
  const subFrom = Math.max(1, Math.floor(40 / hzPerBin));
  const subTo = Math.max(subFrom, Math.ceil(100 / hzPerBin));
  const punchFrom = Math.max(subTo, Math.floor(100 / hzPerBin));
  const punchTo = Math.max(punchFrom, Math.ceil(165 / hzPerBin));

  const subBass = avgBand(freqData, subFrom, subTo);
  const punchBass = avgBand(freqData, punchFrom, punchTo);
  const bass = subBass * 0.72 + punchBass * 0.28;

  const mid = avgBand(
    freqData,
    Math.floor(250 / hzPerBin),
    Math.ceil(2500 / hzPerBin)
  );
  const treble = avgBand(
    freqData,
    Math.floor(3000 / hzPerBin),
    Math.ceil(12000 / hzPerBin)
  );

  // Rolling baseline adapts smoothly so drops and loud choruses both register kicks cleanly
  const avgAlpha = 1 - Math.exp(-clampedDt * 2.2);
  const bassAvg = Math.max(0.05, prev.bassAvg * (1 - avgAlpha) + bass * avgAlpha);

  // Require real bass energy above baseline + suppress broadband hi-hat/vocal false triggers
  const delta = bass - bassAvg * 1.12;
  const onset =
    delta > 0 ? Math.min(1, delta / Math.max(0.12, bassAvg * 0.65)) : 0;

  // Normalize bass flux across frame rates (30fps vs 60fps) so kick detection stays uniform
  const dtScale = Math.max(0.5, Math.min(2.0, (1 / 60) / clampedDt));
  const bassFlux = Math.max(0, bass - prev.prevBass) * 3.4 * dtScale;
  const peak = computeTimeDomainPeak(timeDomainData);

  const rawKick = Math.min(1, Math.max(onset, bassFlux));
  const canRetrigger = timeSec - lastBeatAtSec >= BEAT_REFRACTORY_SEC;
  const beatDecay = Math.exp(-clampedDt * 7.8);
  let beat = prev.beat * beatDecay;

  if (rawKick > 0.22 && (canRetrigger || rawKick > prev.beat + 0.18)) {
    const gated = Math.max(rawKick, beat);
    // Smooth fast attack avoids jagged single-frame snaps while staying punchy on kick hits
    const attackAlpha = 1 - Math.exp(-clampedDt * 52);
    beat = Math.max(beat, prev.beat + (gated - prev.beat) * attackAlpha);
    if (canRetrigger && rawKick > 0.34) {
      lastBeatAtSec = timeSec;
    }
  }
  beat = Math.max(0, Math.min(1, beat));

  // Smooth musical 808 weight combining gated kick transient + gentle sustained sub-bass
  const thumpTarget = Math.min(
    1,
    beat * 0.78 + Math.pow(Math.max(0, bass - bassAvg * 0.55), 1.35) * 0.52
  );
  const thumpRate = thumpTarget > prev.thump ? 16 : 6.0;
  const thumpAlpha = 1 - Math.exp(-clampedDt * thumpRate);
  const thump = Math.max(
    0,
    Math.min(1, prev.thump * (1 - thumpAlpha) + thumpTarget * thumpAlpha)
  );

  // Sustained spectral intensity ("heat")
  const instantEnergy = Math.min(1, bass * 0.4 + mid * 0.45 + treble * 0.4);
  const heatRate = instantEnergy > prev.heat ? 3.2 : 0.9;
  const heatAlpha = 1 - Math.exp(-clampedDt * heatRate);
  const heat = Math.max(
    0,
    Math.min(1, prev.heat * (1 - heatAlpha) + instantEnergy * heatAlpha)
  );

  return {
    bass,
    mid,
    treble,
    bassAvg,
    prevBass: bass,
    beat,
    thump,
    heat,
    peak,
    timeSec,
    lastBeatAtSec,
  };
}

export function computeHeatShift(
  baseHue: number,
  heat: number,
  beat: number,
  thump: number,
  heatSensitivity: number,
  beatReactivity: number
): {
  hueShiftDeg: number;
  shiftedHue: number;
  chromaBoost: number;
  lightBoost: number;
  speedMult: number;
  scalePulse: number;
  tiltDeg: number;
  glowSpreadPx: number;
  glowAlpha: number;
  bgScale: number;
  bgBrightness: number;
  bgSaturate: number;
} {
  const hNorm = Math.max(0, Math.min(2.0, heat * heatSensitivity));
  const bNorm = Math.max(0, Math.min(2.0, beat * beatReactivity));
  const tNorm = Math.max(0, Math.min(2.0, thump * beatReactivity));

  const hueShiftDeg = hNorm * 55 + bNorm * 20;
  const chromaBoost = hNorm * 0.1 + bNorm * 0.07;
  const lightBoost = hNorm * 0.13 + bNorm * 0.16;
  const speedMult = 1 + hNorm * 2.4 + bNorm * 1.1;

  // Uniform, symmetrical centered pulse (zero crooked tilt-snap twitching)
  const pulseEnergy = Math.min(1.8, tNorm * 0.65 + bNorm * 0.35);
  const scalePulse = 1 + Math.min(0.085, pulseEnergy * 0.048);
  const tiltDeg = 0;
  const glowSpreadPx = 42 + tNorm * 78 + bNorm * 45;
  const glowAlpha = Math.min(0.95, 0.25 + tNorm * 0.48 + hNorm * 0.2);

  const bgScale = 1.1 + tNorm * 0.09 + bNorm * 0.04 + hNorm * 0.05;
  const bgBrightness = 0.42 + bNorm * 0.34 + hNorm * 0.24;
  const bgSaturate = 1.35 + hNorm * 0.9 + bNorm * 0.55;

  return {
    hueShiftDeg,
    shiftedHue: (((baseHue + hueShiftDeg) % 360) + 360) % 360,
    chromaBoost,
    lightBoost,
    speedMult,
    scalePulse,
    tiltDeg,
    glowSpreadPx,
    glowAlpha,
    bgScale,
    bgBrightness,
    bgSaturate,
  };
}
