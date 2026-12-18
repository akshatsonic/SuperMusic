import type { OklchColor } from '../../shared/types';

function srgbToLinear(channel255: number): number {
  const c = Math.max(0, Math.min(255, channel255)) / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Converts 8-bit sRGB [0..255] into perceptual OKLCH using Bjorn Ottosson's
 * standard sRGB -> LMS -> OKLab -> OKLCH transformation matrix.
 */
export function rgbToOklch(r: number, g: number, b: number): OklchColor {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bLab = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  const C = Math.hypot(a, bLab);
  let H = (Math.atan2(bLab, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: Number(Math.max(0, Math.min(1, L)).toFixed(4)),
    c: Number(Math.max(0, Math.min(0.4, C)).toFixed(4)),
    h: Number((C < 0.002 ? 0 : H).toFixed(2)),
    hex: rgbToHex(r, g, b),
  };
}

export function clampOklch(
  color: OklchColor,
  minL = 0,
  maxL = 1,
  minC = 0,
  maxC = 0.35
): OklchColor {
  return {
    ...color,
    l: Number(Math.max(minL, Math.min(maxL, color.l)).toFixed(4)),
    c: Number(Math.max(minC, Math.min(maxC, color.c)).toFixed(4)),
  };
}

export function oklchToCss(
  l: number,
  c: number,
  h: number,
  alpha?: number
): string {
  const pct = (Math.max(0, Math.min(1, l)) * 100).toFixed(2);
  const chroma = Math.max(0, Math.min(0.4, c)).toFixed(4);
  const hue = (((h % 360) + 360) % 360).toFixed(2);
  if (alpha !== undefined && alpha < 1) {
    return `oklch(${pct}% ${chroma} ${hue} / ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  }
  return `oklch(${pct}% ${chroma} ${hue})`;
}

/**
 * Rewrites Google/YouTube Music thumbnail sizing query segments (e.g. w544-h544 or =s120)
 * to high-resolution square art while leaving unrelated URLs untouched.
 */
export function upgradeArtworkUrl(url: string, size = 1200): string {
  if (!url) return url;
  if (/w\d+-h\d+/.test(url)) {
    return url.replace(/w\d+-h\d+/g, `w${size}-h${size}`);
  }
  if (/=s\d+/.test(url)) {
    return url.replace(/=s\d+(-[^&\s]*)?/, `=s${size}$1`);
  }
  return url;
}
