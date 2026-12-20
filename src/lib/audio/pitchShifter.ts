export const MIN_PITCH_SEMITONES = -12;
export const MAX_PITCH_SEMITONES = 12;

/** 70 ms grain window keeps bass/vocals clean without audible drum echoes */
export const PITCH_WINDOW_SEC = 0.07;

/** Keep DelayNode strictly above 0 ms across all browsers */
export const PITCH_MIN_DELAY_SEC = 0.004;

/** Power-of-two modulator lookup length for smooth linear interpolation */
export const PITCH_MOD_BUFFER_LENGTH = 4096;

export type PitchDirection = 'up' | 'down';

export function clampPitchSemitones(semitones: number): number {
  if (!Number.isFinite(semitones)) return 0;
  const clamped = Math.max(
    MIN_PITCH_SEMITONES,
    Math.min(MAX_PITCH_SEMITONES, semitones)
  );
  // Snap tiny floating-point noise back to 0 so bypass triggers reliably
  return Math.abs(clamped) < 0.01 ? 0 : Math.round(clamped * 2) / 2;
}

export function semitonesToRatio(semitones: number): number {
  return Math.pow(2, clampPitchSemitones(semitones) / 12);
}

/**
 * Cycle rate (Hz) for the sawtooth delay ramp:
 * effectiveRate = 1 - d(delay)/dt => |d(delay)/dt| = |ratio - 1|
 */
export function computePitchModCycleHz(
  semitones: number,
  windowSec = PITCH_WINDOW_SEC
): number {
  const ratio = semitonesToRatio(semitones);
  const delta = Math.abs(ratio - 1);
  if (delta < 1e-5 || windowSec <= 0) return 0;
  return delta / windowSec;
}

/**
 * Playback rate for an AudioBufferSourceNode looping a buffer of `bufferLength`
 * samples at `sampleRate` so it completes `cycleHz` cycles per second.
 */
export function computePitchModPlaybackRate(
  semitones: number,
  sampleRate: number,
  bufferLength = PITCH_MOD_BUFFER_LENGTH,
  windowSec = PITCH_WINDOW_SEC
): number {
  const cycleHz = computePitchModCycleHz(semitones, windowSec);
  if (cycleHz <= 0 || sampleRate <= 0 || bufferLength <= 0) return 0;
  return (cycleHz * bufferLength) / sampleRate;
}

export interface PitchModChannels {
  delayA: Float32Array<ArrayBuffer>;
  delayB: Float32Array<ArrayBuffer>;
  winA: Float32Array<ArrayBuffer>;
  winB: Float32Array<ArrayBuffer>;
}

/**
 * Generates 4 phase-locked modulator channels for dual-tap Hann-windowed
 * delay-line pitch shifting. Tap A and Tap B are offset by half a cycle (0.5),
 * so `sin²(πφ) + sin²(π(φ + 0.5)) === 1` everywhere (zero wobble, zero clicks).
 */
export function buildPitchModChannels(
  direction: PitchDirection,
  length = PITCH_MOD_BUFFER_LENGTH,
  windowSec = PITCH_WINDOW_SEC,
  minDelaySec = PITCH_MIN_DELAY_SEC
): PitchModChannels {
  const delayA = new Float32Array(new ArrayBuffer(length * 4));
  const delayB = new Float32Array(new ArrayBuffer(length * 4));
  const winA = new Float32Array(new ArrayBuffer(length * 4));
  const winB = new Float32Array(new ArrayBuffer(length * 4));
  const half = Math.floor(length / 2);

  for (let i = 0; i < length; i++) {
    const phaseA = i / (length - 1);
    const phaseB = (phaseA + 0.5) % 1;

    // Shift UP (ratio > 1) requires decreasing delay; shift DOWN requires increasing delay
    delayA[i] =
      direction === 'up'
        ? minDelaySec + windowSec * (1 - phaseA)
        : minDelaySec + windowSec * phaseA;
    delayB[i] =
      direction === 'up'
        ? minDelaySec + windowSec * (1 - phaseB)
        : minDelaySec + windowSec * phaseB;

    const sA = Math.sin(Math.PI * phaseA);
    const sB = Math.sin(Math.PI * phaseB);
    winA[i] = sA * sA;
    winB[i] = sB * sB;
  }

  // Hard-zero the wrap boundary samples so loop discontinuities are always silent
  winA[0] = 0;
  winA[length - 1] = 0;
  if (half > 0 && half < length) {
    winB[half] = 0;
  }
  if (half > 1 && half - 1 < length) {
    winB[half - 1] = 0;
  }

  return { delayA, delayB, winA, winB };
}

export function formatSemitones(semitones: number): string {
  const clean = clampPitchSemitones(semitones);
  if (clean === 0) return '0 st';
  const sign = clean > 0 ? '+' : '';
  const text = Number.isInteger(clean) ? String(clean) : clean.toFixed(1);
  return `${sign}${text} st`;
}
