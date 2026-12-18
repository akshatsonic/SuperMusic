import { describe, expect, it } from 'vitest';
import {
  buildPaletteFromSwatches,
  quantizePixels,
} from '../extractPalette';
import {
  oklchToCss,
  rgbToHex,
  rgbToOklch,
  upgradeArtworkUrl,
} from '../oklch';
import {
  buildVisualizerPalette,
  lerpToneOklab,
  sampleVisualizerLoop,
} from '../visualizerPalette';
import {
  extractPaletteFromVideoFrame,
  hasVisibleVideoFrame,
  lerpExtractedPalette,
  paletteOklabDistance,
} from '../videoFramePalette';

describe('oklch color helpers', () => {
  it('converts RGB to hex accurately', () => {
    expect(rgbToHex(0, 0, 0)).toBe('#000000');
    expect(rgbToHex(255, 255, 255)).toBe('#ffffff');
    expect(rgbToHex(99, 102, 241)).toBe('#6366f1');
  });

  it('converts pure sRGB primaries into expected OKLCH ranges', () => {
    const black = rgbToOklch(0, 0, 0);
    expect(black.l).toBe(0);
    expect(black.c).toBe(0);

    const white = rgbToOklch(255, 255, 255);
    expect(white.l).toBeCloseTo(1, 2);
    expect(white.c).toBeLessThan(0.01);

    const red = rgbToOklch(255, 0, 0);
    expect(red.l).toBeGreaterThan(0.55);
    expect(red.c).toBeGreaterThan(0.2);
    expect(red.h).toBeGreaterThan(20);
    expect(red.h).toBeLessThan(40);
  });

  it('formats oklch CSS strings with optional alpha', () => {
    expect(oklchToCss(0.65, 0.2, 280)).toBe('oklch(65.00% 0.2000 280.00)');
    expect(oklchToCss(0.5, 0.15, -30, 0.5)).toBe(
      'oklch(50.00% 0.1500 330.00 / 0.500)'
    );
  });

  it('upgrades Google/YTM artwork URLs to high resolution', () => {
    expect(
      upgradeArtworkUrl('https://lh3.googleusercontent.com/abc=w544-h544-l90-rj', 1200)
    ).toBe('https://lh3.googleusercontent.com/abc=w1200-h1200-l90-rj');

    expect(
      upgradeArtworkUrl('https://yt3.ggpht.com/xyz=s120-c-k-c0x00ffffff-no-rj', 1000)
    ).toBe('https://yt3.ggpht.com/xyz=s1000-c-k-c0x00ffffff-no-rj');

    expect(upgradeArtworkUrl('https://example.com/cover.jpg', 1200)).toBe(
      'https://example.com/cover.jpg'
    );
  });
});

describe('quantizePixels and buildPaletteFromSwatches', () => {
  it('extracts vibrant swatches from synthetic RGBA pixel buffers', () => {
    // 100 pixels: 50 vivid magenta, 30 deep teal, 20 dark background
    const pixels = new Uint8ClampedArray(100 * 4);
    for (let i = 0; i < 100; i++) {
      const idx = i * 4;
      if (i < 50) {
        pixels[idx] = 230;
        pixels[idx + 1] = 45;
        pixels[idx + 2] = 160;
      } else if (i < 80) {
        pixels[idx] = 20;
        pixels[idx + 1] = 185;
        pixels[idx + 2] = 195;
      } else {
        pixels[idx] = 10;
        pixels[idx + 1] = 10;
        pixels[idx + 2] = 12;
      }
      pixels[idx + 3] = 255;
    }

    const swatches = quantizePixels(pixels);
    expect(swatches.length).toBeGreaterThanOrEqual(2);
    const palette = buildPaletteFromSwatches(swatches, 'https://img.test/cover.jpg');
    expect(palette.swatches).toHaveLength(6);
    expect(palette.vibrant.c).toBeGreaterThan(0.1);
    expect(palette.sourceUrl).toBe('https://img.test/cover.jpg');
  });

  it('handles monochrome images gracefully without purple/cyan leakage', () => {
    const pixels = new Uint8ClampedArray(40 * 4);
    for (let i = 0; i < 40; i++) {
      const v = 90 + (i % 4) * 20;
      pixels[i * 4] = v;
      pixels[i * 4 + 1] = v;
      pixels[i * 4 + 2] = v;
      pixels[i * 4 + 3] = 255;
    }
    const swatches = quantizePixels(pixels);
    expect(swatches.length).toBeGreaterThan(0);
    const palette = buildPaletteFromSwatches(swatches, '');
    expect(palette.swatches).toHaveLength(6);
    expect(palette.vibrant.c).toBeLessThanOrEqual(0.02);
    expect(palette.swatches.every((s) => s.c <= 0.02)).toBe(true);

    const monoVp = buildVisualizerPalette(palette);
    expect(monoVp.isMonochrome).toBe(true);
    expect(monoVp.stops.every((s) => s.c <= 0.02)).toBe(true);
  });
});

describe('visualizerPalette OKLab helpers', () => {
  it('interpolates complementary red and blue in OKLab without green spikes', () => {
    const red = { l: 0.63, c: 0.25, h: 25 };
    const blue = { l: 0.55, c: 0.22, h: 260 };
    const mid = lerpToneOklab(red, blue, 0.5);

    // Average angle through green (~142deg) must NOT happen; OKLab travels via magenta/purple (~310-340deg)
    expect(mid.h > 280 || mid.h < 40).toBe(true);

    const mono = { l: 0.8, c: 0, h: 0 };
    const fromMono = lerpToneOklab(mono, blue, 0.5);
    expect(fromMono.c).toBeGreaterThan(0.05);
    expect(fromMono.h).toBeCloseTo(260, 0);
  });

  it('keeps extracted red/gold visualizer stops strictly inside the cover color family', () => {
    const redGoldPixels = new Uint8ClampedArray(60 * 4);
    for (let i = 0; i < 60; i++) {
      const idx = i * 4;
      if (i < 40) {
        // Warm red
        redGoldPixels[idx] = 225;
        redGoldPixels[idx + 1] = 45;
        redGoldPixels[idx + 2] = 40;
      } else {
        // Warm gold
        redGoldPixels[idx] = 240;
        redGoldPixels[idx + 1] = 185;
        redGoldPixels[idx + 2] = 45;
      }
      redGoldPixels[idx + 3] = 255;
    }

    const swatches = quantizePixels(redGoldPixels);
    const palette = buildPaletteFromSwatches(swatches, 'https://img.test/rg.jpg');
    const vp = buildVisualizerPalette(palette);

    expect(vp.isMonochrome).toBe(false);
    // Warm red..gold occupies OKLCH hues roughly 0..105deg (no neon green ~140+ or violet ~280+)
    for (const stop of vp.stops) {
      expect(stop.h <= 115 || stop.h >= 345).toBe(true);
    }
  });

  it('wraps sampleVisualizerLoop seamlessly between t=0 and t=1', () => {
    const swatches = [
      rgbToOklch(230, 50, 90),
      rgbToOklch(70, 150, 240),
    ];
    const vp = buildVisualizerPalette(
      buildPaletteFromSwatches(swatches, 'https://img.test/loop.jpg')
    );
    expect(sampleVisualizerLoop(vp, 0, 0, 0.8)).toBe(
      sampleVisualizerLoop(vp, 1, 0, 0.8)
    );
  });
});

describe('videoFramePalette & dominant scene accuracy', () => {
  it('ignores tiny neon-green artifacts when warm amber/red dominates the scene', () => {
    // 1000 pixels: 400 black pillarbox, 595 warm amber/crimson car scene, 5 tiny bright green dots
    const pixels = new Uint8ClampedArray(1000 * 4);
    for (let i = 0; i < 1000; i++) {
      const idx = i * 4;
      if (i < 400) {
        pixels[idx] = 2;
        pixels[idx + 1] = 2;
        pixels[idx + 2] = 2;
      } else if (i < 995) {
        pixels[idx] = 175;
        pixels[idx + 1] = 90;
        pixels[idx + 2] = 42;
      } else {
        pixels[idx] = 30;
        pixels[idx + 1] = 245;
        pixels[idx + 2] = 55;
      }
      pixels[idx + 3] = 255;
    }

    expect(hasVisibleVideoFrame(pixels)).toBe(true);
    const framePalette = extractPaletteFromVideoFrame(pixels, 'video-frame:test');
    expect(framePalette).not.toBeNull();
    // Dominant, vibrant, and glow1 must remain warm amber/orange (hue < 85), NOT green (~140)
    expect(framePalette!.dominant.h).toBeLessThan(85);
    expect(framePalette!.vibrant.h).toBeLessThan(85);
    expect(framePalette!.glow1.h).toBeLessThan(85);
  });

  it('rejects all-black audio-only video frames and smoothly lerps scene transitions', () => {
    const black = new Uint8ClampedArray(200 * 4);
    for (let i = 0; i < 200; i++) {
      black[i * 4 + 3] = 255;
    }
    expect(hasVisibleVideoFrame(black)).toBe(false);
    expect(extractPaletteFromVideoFrame(black)).toBeNull();

    const warm = buildPaletteFromSwatches([rgbToOklch(220, 95, 40)], 'scene-a');
    const cool = buildPaletteFromSwatches([rgbToOklch(45, 130, 235)], 'scene-b');

    expect(paletteOklabDistance(warm, warm)).toBeCloseTo(0, 5);
    expect(paletteOklabDistance(warm, cool)).toBeGreaterThan(0.15);

    const mid = lerpExtractedPalette(warm, cool, 0.5);
    expect(paletteOklabDistance(warm, mid)).toBeLessThan(
      paletteOklabDistance(warm, cool)
    );
    expect(paletteOklabDistance(mid, cool)).toBeLessThan(
      paletteOklabDistance(warm, cool)
    );
  });
});
