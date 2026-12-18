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
};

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
 * Computes fast-transient kick "beat" punch (0..1), visceral 808 "thump" (0..1),
 * and sustained spectral "heat" (0..1) using spectral flux + adaptive onset + time-domain RMS.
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
  const nyquist = Math.max(8000, sampleRate / 2);
  const hzPerBin = nyquist / freqData.length;

  const subBass = avgBand(
    freqData,
    Math.floor(25 / hzPerBin),
    Math.ceil(110 / hzPerBin)
  );
  const punchBass = avgBand(
    freqData,
    Math.floor(110 / hzPerBin),
    Math.ceil(210 / hzPerBin)
  );
  const bass = subBass * 0.68 + punchBass * 0.32;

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

  // Rolling baseline adapts smoothly so drops and loud choruses both register kicks
  const avgAlpha = 1 - Math.exp(-clampedDt * 2.6);
  const bassAvg = Math.max(0.04, prev.bassAvg * (1 - avgAlpha) + bass * avgAlpha);

  const delta = bass - bassAvg * 1.07;
  const onset =
    delta > 0 ? Math.min(1, delta / Math.max(0.11, bassAvg * 0.68)) : 0;

  // Spectral flux detects sharp kick drum attacks even in compressed mixes
  const flux = Math.max(0, bass - prev.prevBass) * 4.6;
  const peak = computeTimeDomainPeak(timeDomainData);
  const peakSpike = Math.max(0, peak - prev.peak) * 2.2;

  const beatInstant = Math.min(1, Math.max(onset, flux, peakSpike));
  const beatDecay = Math.exp(-clampedDt * 9.5);
  const beat = Math.max(beatInstant, prev.beat * beatDecay);

  // Visceral 808 weight combining transient beat + sustained sub-bass rumble
  const thumpTarget = Math.min(
    1,
    beat * 0.72 + Math.pow(bass, 1.55) * 0.65
  );
  const thumpRate = thumpTarget > prev.thump ? 26 : 5.5;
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

  const scalePulse = 1 + Math.min(0.14, tNorm * 0.075 + bNorm * 0.035);
  const tiltDeg = beat * beatReactivity > 0.55 ? (beat * beatReactivity - 0.55) * 2.4 : 0;
  const glowSpreadPx = 42 + tNorm * 78 + bNorm * 45;
  const glowAlpha = Math.min(0.95, 0.25 + tNorm * 0.48 + hNorm * 0.2);

  const bgScale = 1.1 + tNorm * 0.11 + bNorm * 0.05 + hNorm * 0.05;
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
