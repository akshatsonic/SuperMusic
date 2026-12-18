import { DEFAULT_PALETTE } from '../../shared/defaults';
import { sendRuntimeMessage } from '../../shared/store';
import type {
  ExtractedPalette,
  FetchImageResponse,
  OklchColor,
} from '../../shared/types';
import { clampOklch, rgbToOklch } from './oklch';

interface ColorBucket {
  rSum: number;
  gSum: number;
  bSum: number;
  count: number;
}

/**
 * Quantizes an RGBA pixel buffer into up to 6 perceptually distinct OKLCH swatches,
 * favoring vibrant mid-tone colors over muddy blacks/whites while falling back gracefully
 * for monochrome or grayscale album covers.
 */
export function quantizePixels(data: Uint8ClampedArray): OklchColor[] {
  const vibrantBuckets = new Map<number, ColorBucket>();
  const allBuckets = new Map<number, ColorBucket>();
  let totalValidPixels = 0;

  // 4-bit per channel quantization (4096 possible buckets)
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 0;
    if (a < 128) continue;
    totalValidPixels += 1;

    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;

    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const existingAll = allBuckets.get(key);
    if (existingAll) {
      existingAll.rSum += r;
      existingAll.gSum += g;
      existingAll.bSum += b;
      existingAll.count += 1;
    } else {
      allBuckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
    }

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const chromaDiff = max - min;

    // Exclude near-black (including 4:3 pillarbox bars), near-white, and dead grays
    if (luma > 22 && luma < 238 && chromaDiff > 16) {
      const existing = vibrantBuckets.get(key);
      if (existing) {
        existing.rSum += r;
        existing.gSum += g;
        existing.bSum += b;
        existing.count += 1;
      } else {
        vibrantBuckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
      }
    }
  }

  const minSignificantCount = Math.max(2, Math.floor(totalValidPixels * 0.008));
  const significantVibrant = Array.from(vibrantBuckets.values()).filter(
    (b) => b.count >= minSignificantCount
  );

  const sourceList =
    significantVibrant.length >= 2
      ? significantVibrant
      : vibrantBuckets.size >= 4
        ? Array.from(vibrantBuckets.values())
        : Array.from(allBuckets.values());

  if (sourceList.length === 0) {
    return DEFAULT_PALETTE.swatches;
  }

  const scored = sourceList
    .map((bucket) => {
      const r = bucket.rSum / bucket.count;
      const g = bucket.gSum / bucket.count;
      const b = bucket.bSum / bucket.count;
      const oklch = rgbToOklch(r, g, b);
      // Weight mainly-used scene/cover colors strongly so tiny accent dots cannot hijack the theme
      const midtoneBoost = 1 - Math.abs(oklch.l - 0.54) * 0.42;
      const populationWeight = Math.pow(bucket.count, 0.65);
      const score = (oklch.c * 3.6 + 0.16) * populationWeight * midtoneBoost;
      return { oklch, score };
    })
    .sort((a, b) => b.score - a.score);

  const picked: OklchColor[] = [];
  for (const candidate of scored) {
    const tooClose = picked.some((existing) => {
      const dh = Math.min(
        Math.abs(existing.h - candidate.oklch.h),
        360 - Math.abs(existing.h - candidate.oklch.h)
      );
      const dl = Math.abs(existing.l - candidate.oklch.l);
      return dh < 24 && dl < 0.18;
    });

    if (!tooClose) {
      picked.push(candidate.oklch);
      if (picked.length === 6) break;
    }
  }

  // Top up if the image was nearly monochromatic
  for (const candidate of scored) {
    if (picked.length >= 6) break;
    if (!picked.includes(candidate.oklch)) {
      picked.push(candidate.oklch);
    }
  }

  return picked;
}

export function buildPaletteFromSwatches(
  swatches: OklchColor[],
  sourceUrl: string
): ExtractedPalette {
  const safe = swatches.length > 0 ? swatches : DEFAULT_PALETTE.swatches;
  const primary = safe[0] ?? DEFAULT_PALETTE.dominant;
  const secondary = safe[1] ?? primary;
  const tertiary = safe[2] ?? secondary;

  // Pick vibrant lead from the top 2 mainly-used swatches so tiny 1% corner dots cannot hijack the theme
  const mostVibrant =
    secondary.c > primary.c * 1.25 && secondary.c >= 0.06
      ? secondary
      : primary;
  const secondVibrant = mostVibrant === primary ? secondary : primary;
  const isMonochrome =
    Math.max(primary.c, secondary.c, tertiary.c) < 0.03;

  const dominant = isMonochrome
    ? clampOklch(primary, 0.34, 0.68, 0, 0.015)
    : clampOklch(primary, 0.34, 0.68, 0.03, 0.26);
  const vibrant = isMonochrome
    ? clampOklch(mostVibrant, 0.56, 0.78, 0, 0.015)
    : clampOklch(mostVibrant, 0.5, 0.76, 0.07, 0.3);
  const accent = isMonochrome
    ? clampOklch(secondVibrant, 0.62, 0.84, 0, 0.015)
    : clampOklch(secondVibrant, 0.55, 0.8, 0.06, 0.28);
  const deep = isMonochrome
    ? clampOklch(
        { ...primary, l: Math.min(0.22, primary.l * 0.4), c: 0 },
        0.12,
        0.24,
        0,
        0.012
      )
    : clampOklch(
        { ...primary, l: Math.min(0.24, primary.l * 0.45), c: primary.c * 0.55 },
        0.14,
        0.26,
        0.02,
        0.12
      );
  const glow1 = isMonochrome
    ? clampOklch(mostVibrant, 0.52, 0.76, 0, 0.015)
    : clampOklch(mostVibrant, 0.46, 0.72, 0.07, 0.28);
  const glow2 = isMonochrome
    ? clampOklch(secondVibrant, 0.5, 0.74, 0, 0.015)
    : clampOklch(
        tertiary.c > 0.035
          ? tertiary
          : secondVibrant.c > 0.035
            ? secondVibrant
            : { ...mostVibrant, h: (mostVibrant.h + 18) % 360 },
        0.46,
        0.72,
        0.06,
        0.26
      );

  const paddedSwatches = [...safe];
  let padIdx = 0;
  while (paddedSwatches.length < 6) {
    const base = safe[padIdx % safe.length] ?? primary;
    const shiftDir = padIdx % 2 === 0 ? 1 : -1;
    const shifted = clampOklch(
      { ...base, l: base.l + shiftDir * 0.08 },
      0.2,
      0.85,
      0,
      isMonochrome ? 0.015 : 0.35
    );
    paddedSwatches.push(shifted);
    padIdx += 1;
  }

  return {
    dominant,
    vibrant,
    accent,
    deep,
    glow1,
    glow2,
    swatches: paddedSwatches.slice(0, 6),
    sourceUrl,
  };
}

function loadImage(src: string, withCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (withCors) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function sampleImageToPalette(
  img: HTMLImageElement,
  sourceUrl: string
): ExtractedPalette {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { ...DEFAULT_PALETTE, sourceUrl };

  ctx.drawImage(img, 0, 0, size, size);
  const imageData = ctx.getImageData(0, 0, size, size);
  const swatches = quantizePixels(imageData.data);
  return buildPaletteFromSwatches(swatches, sourceUrl);
}

const paletteCache = new Map<string, ExtractedPalette>();

export async function extractPaletteFromUrl(
  imageUrl: string
): Promise<ExtractedPalette> {
  if (!imageUrl || imageUrl === 'https://music.youtube.com/') {
    return DEFAULT_PALETTE;
  }

  const cached = paletteCache.get(imageUrl);
  if (cached) return cached;

  try {
    const img = await loadImage(imageUrl, true);
    const palette = sampleImageToPalette(img, imageUrl);
    paletteCache.set(imageUrl, palette);
    return palette;
  } catch {
    // Fallback: ask background service worker to fetch bytes cleanly without CORS taint
    try {
      const response = await sendRuntimeMessage<FetchImageResponse>({
        type: 'FETCH_IMAGE_DATA_URL',
        url: imageUrl,
      });
      if (response?.ok && response.dataUrl) {
        const img = await loadImage(response.dataUrl, false);
        const palette = sampleImageToPalette(img, imageUrl);
        paletteCache.set(imageUrl, palette);
        return palette;
      }
    } catch {
      // Ignore and fall back to default palette
    }
  }

  return { ...DEFAULT_PALETTE, sourceUrl: imageUrl };
}
