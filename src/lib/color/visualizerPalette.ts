import type { ExtractedPalette } from '../../shared/types';
import { oklchToCss } from './oklch';

export interface VisualizerTone {
  l: number;
  c: number;
  h: number;
}

export interface VisualizerPalette {
  stops: [VisualizerTone, VisualizerTone, VisualizerTone, VisualizerTone];
  deep: VisualizerTone;
  highlight: VisualizerTone;
  isMonochrome: boolean;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapHue(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(wrapHue(a) - wrapHue(b));
  return Math.min(diff, 360 - diff);
}

/**
 * Interpolates two OKLCH tones in Cartesian OKLab space so complementary
 * album colors crossfade naturally without passing through unrelated hues.
 */
export function lerpToneOklab(
  a: VisualizerTone,
  b: VisualizerTone,
  t: number
): VisualizerTone {
  const k = clamp(Number.isFinite(t) ? t : 0, 0, 1);

  const aRad = a.h * DEG_TO_RAD;
  const bRad = b.h * DEG_TO_RAD;

  const ax = a.c * Math.cos(aRad);
  const ay = a.c * Math.sin(aRad);
  const bx = b.c * Math.cos(bRad);
  const by = b.c * Math.sin(bRad);

  const l = a.l + (b.l - a.l) * k;
  const x = ax + (bx - ax) * k;
  const y = ay + (by - ay) * k;
  const c = Math.hypot(x, y);
  const h = c < 0.001 ? 0 : wrapHue(Math.atan2(y, x) * RAD_TO_DEG);

  return {
    l: clamp(l, 0, 1),
    c: clamp(c, 0, 0.4),
    h,
  };
}

function normalizeChromaticTone(tone: VisualizerTone): VisualizerTone {
  return {
    l: clamp(tone.l, 0.58, 0.84),
    c: clamp(tone.c * 1.12, 0.06, 0.3),
    h: wrapHue(tone.h),
  };
}

/**
 * Builds a cohesive 4-stop cover-matched palette for audio visualizers directly
 * from the album artwork's extracted OKLCH swatches.
 */
export function buildVisualizerPalette(
  palette: ExtractedPalette
): VisualizerPalette {
  const candidates: VisualizerTone[] = [
    palette.vibrant,
    palette.accent,
    palette.dominant,
    palette.glow2,
    ...palette.swatches,
  ];

  const chromatic = candidates.filter((c) => c.c >= 0.035);

  if (chromatic.length === 0) {
    return {
      stops: [
        { l: 0.86, c: 0.006, h: 240 },
        { l: 0.74, c: 0.008, h: 240 },
        { l: 0.94, c: 0.004, h: 240 },
        { l: 0.64, c: 0.008, h: 240 },
      ],
      deep: { l: 0.12, c: 0, h: 0 },
      highlight: { l: 0.98, c: 0.004, h: 240 },
      isMonochrome: true,
    };
  }

  const picked: VisualizerTone[] = [];
  for (const raw of chromatic) {
    const tone = normalizeChromaticTone(raw);
    const tooClose = picked.some(
      (existing) =>
        hueDistance(existing.h, tone.h) < 14 &&
        Math.abs(existing.l - tone.l) < 0.14
    );
    if (!tooClose) {
      picked.push(tone);
      if (picked.length === 4) break;
    }
  }

  const primary = picked[0] ?? normalizeChromaticTone(palette.vibrant);
  let stops: [VisualizerTone, VisualizerTone, VisualizerTone, VisualizerTone];

  if (picked.length === 1) {
    stops = [
      primary,
      {
        l: clamp(primary.l + 0.1, 0.58, 0.88),
        c: clamp(primary.c * 0.92, 0.06, 0.28),
        h: wrapHue(primary.h + 8),
      },
      {
        l: clamp(primary.l - 0.12, 0.46, 0.78),
        c: clamp(primary.c * 1.05, 0.06, 0.3),
        h: wrapHue(primary.h - 10),
      },
      {
        l: clamp(primary.l + 0.04, 0.56, 0.86),
        c: clamp(primary.c * 0.85, 0.06, 0.26),
        h: primary.h,
      },
    ];
  } else if (picked.length === 2) {
    const second = picked[1]!;
    stops = [
      primary,
      lerpToneOklab(primary, second, 0.45),
      second,
      {
        l: clamp(second.l + 0.09, 0.58, 0.88),
        c: clamp(second.c * 0.88, 0.06, 0.28),
        h: second.h,
      },
    ];
  } else if (picked.length === 3) {
    const second = picked[1]!;
    const third = picked[2]!;
    stops = [primary, second, lerpToneOklab(second, third, 0.55), third];
  } else {
    stops = [picked[0]!, picked[1]!, picked[2]!, picked[3]!];
  }

  return {
    stops,
    deep: {
      l: 0.13,
      c: clamp(palette.deep.c, 0, 0.08),
      h: wrapHue(palette.dominant.h),
    },
    highlight: {
      l: 0.94,
      c: clamp(stops[0].c * 0.45, 0, 0.11),
      h: stops[0].h,
    },
    isMonochrome: false,
  };
}

/**
 * Samples a linear 4-stop cover gradient across `t` in [0, 1].
 */
export function sampleVisualizerGradient(
  vp: VisualizerPalette,
  t: number,
  lightDelta = 0,
  alpha = 1
): string {
  const k = clamp(Number.isFinite(t) ? t : 0, 0, 1) * 3;
  const seg = Math.min(2, Math.floor(k));
  const localT = k - seg;
  const tone = lerpToneOklab(vp.stops[seg]!, vp.stops[seg + 1]!, localT);
  return oklchToCss(clamp(tone.l + lightDelta, 0, 1), tone.c, tone.h, alpha);
}

/**
 * Samples a seamless closed loop across all 4 cover stops so `t = 0` and `t = 1`
 * meet identically without a radial seam.
 */
export function sampleVisualizerLoop(
  vp: VisualizerPalette,
  t: number,
  lightDelta = 0,
  alpha = 1
): string {
  const u = (((Number.isFinite(t) ? t : 0) % 1) + 1) % 1;
  const scaled = u * 4;
  const idx = Math.floor(scaled) % 4;
  const localT = scaled - Math.floor(scaled);
  const a = vp.stops[idx]!;
  const b = vp.stops[(idx + 1) % 4]!;
  const tone = lerpToneOklab(a, b, localT);
  return oklchToCss(clamp(tone.l + lightDelta, 0, 1), tone.c, tone.h, alpha);
}

/**
 * Morphs a current VisualizerPalette toward a target VisualizerPalette per frame.
 */
export function lerpVisualizerPalette(
  current: VisualizerPalette,
  target: VisualizerPalette,
  alpha: number
): VisualizerPalette {
  const k = clamp(alpha, 0, 1);
  return {
    stops: [
      lerpToneOklab(current.stops[0], target.stops[0], k),
      lerpToneOklab(current.stops[1], target.stops[1], k),
      lerpToneOklab(current.stops[2], target.stops[2], k),
      lerpToneOklab(current.stops[3], target.stops[3], k),
    ],
    deep: lerpToneOklab(current.deep, target.deep, k),
    highlight: lerpToneOklab(current.highlight, target.highlight, k),
    isMonochrome: target.isMonochrome,
  };
}
