import type { ExtractedPalette, OklchColor } from '../../shared/types';
import { buildPaletteFromSwatches, quantizePixels } from './extractPalette';
import { lerpToneOklab } from './visualizerPalette';

const DEG_TO_RAD = Math.PI / 180;

function lerpOklchColor(a: OklchColor, b: OklchColor, alpha: number): OklchColor {
  const mixed = lerpToneOklab(a, b, alpha);
  return {
    l: Number(mixed.l.toFixed(4)),
    c: Number(mixed.c.toFixed(4)),
    h: Number(mixed.h.toFixed(2)),
    hex: alpha >= 0.5 ? b.hex : a.hex,
  };
}

function oklabDist(a: OklchColor, b: OklchColor): number {
  const ar = a.h * DEG_TO_RAD;
  const br = b.h * DEG_TO_RAD;
  const ax = a.c * Math.cos(ar);
  const ay = a.c * Math.sin(ar);
  const bx = b.c * Math.cos(br);
  const by = b.c * Math.sin(br);
  return Math.hypot(a.l - b.l, ax - bx, ay - by);
}

/**
 * Checks whether a sampled video frame actually has visible non-black imagery
 * (returns false for audio-only black video buffers or fade-to-black cuts,
 * while tolerating 4:3 pillarbox / letterbox black bars).
 */
export function hasVisibleVideoFrame(data: Uint8ClampedArray): boolean {
  let valid = 0;
  let visible = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 0;
    if (a < 128) continue;
    valid += 1;
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (luma > 18) visible += 1;
  }
  return valid > 0 && visible / valid >= 0.06;
}

/**
 * Extracts a full OKLCH palette from a live `<video>` RGBA frame buffer,
 * returning null if the frame is effectively black/empty.
 */
export function extractPaletteFromVideoFrame(
  data: Uint8ClampedArray,
  sourceTag = 'video-frame'
): ExtractedPalette | null {
  if (!hasVisibleVideoFrame(data)) return null;
  const swatches = quantizePixels(data);
  if (swatches.length === 0) return null;
  return buildPaletteFromSwatches(swatches, sourceTag);
}

/**
 * Smoothly blends two ExtractedPalettes in Cartesian OKLab space so scene cuts
 * in music videos melt cinematically without flashing through unrelated hues.
 */
export function lerpExtractedPalette(
  current: ExtractedPalette,
  target: ExtractedPalette,
  alpha: number
): ExtractedPalette {
  const k = Math.max(0, Math.min(1, alpha));
  const swatches = target.swatches.map((tSwatch, idx) =>
    lerpOklchColor(current.swatches[idx] ?? current.dominant, tSwatch, k)
  );

  return {
    dominant: lerpOklchColor(current.dominant, target.dominant, k),
    vibrant: lerpOklchColor(current.vibrant, target.vibrant, k),
    accent: lerpOklchColor(current.accent, target.accent, k),
    deep: lerpOklchColor(current.deep, target.deep, k),
    glow1: lerpOklchColor(current.glow1, target.glow1, k),
    glow2: lerpOklchColor(current.glow2, target.glow2, k),
    swatches,
    sourceUrl: target.sourceUrl,
  };
}

/**
 * Perceptual OKLab distance between two palettes to suppress tiny no-op updates.
 */
export function paletteOklabDistance(
  a: ExtractedPalette,
  b: ExtractedPalette
): number {
  return (
    oklabDist(a.dominant, b.dominant) * 0.45 +
    oklabDist(a.vibrant, b.vibrant) * 0.35 +
    oklabDist(a.glow1, b.glow1) * 0.2
  );
}
