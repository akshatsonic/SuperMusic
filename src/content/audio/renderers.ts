import { oklchToCss } from '../../lib/color/oklch';
import {
  buildVisualizerPalette,
  sampleVisualizerGradient,
  sampleVisualizerLoop,
  type VisualizerPalette,
} from '../../lib/color/visualizerPalette';
import type { ExtractedPalette, VisualizerSettings } from '../../shared/types';

export interface VisualizerRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  freqData: Uint8Array<ArrayBuffer>;
  timeData: Uint8Array<ArrayBuffer>;
  palette: ExtractedPalette;
  vizPalette?: VisualizerPalette;
  settings: VisualizerSettings;
  timeSec: number;
  peaks: Float32Array;
}

function getBassEnergy(
  freqData: Uint8Array<ArrayBuffer>,
  sensitivity: number
): number {
  let sum = 0;
  const count = 18;
  for (let i = 1; i <= count; i++) {
    sum += freqData[i] ?? 0;
  }
  return Math.min(1.5, (sum / count / 255) * sensitivity);
}

function drawCoverBottomScrim(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  vp: VisualizerPalette,
  alpha: number,
  topFrac: number
): void {
  const startY = height * topFrac;
  const scrim = ctx.createLinearGradient(0, startY, 0, height);
  scrim.addColorStop(0, 'transparent');
  scrim.addColorStop(
    1,
    oklchToCss(vp.deep.l, vp.deep.c, vp.deep.h, Math.min(0.65, alpha))
  );
  ctx.fillStyle = scrim;
  ctx.fillRect(0, startY, width, height - startY);
}

export function renderAmbientPulse(rc: VisualizerRenderContext): void {
  const { ctx, width, height, freqData, palette, settings, timeSec } = rc;
  const vp = rc.vizPalette ?? buildVisualizerPalette(palette);
  const cx = width / 2;
  const cy = height / 2;
  const bass = getBassEnergy(freqData, settings.sensitivity);
  const maxR = Math.min(width, height) * 0.48;
  const [stop0, stop1, stop2] = vp.stops;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Soft outer breathing aura sampled strictly from the cover's tones
  const auraR = maxR * (0.66 + bass * 0.34);
  const grad = ctx.createRadialGradient(cx, cy, auraR * 0.12, cx, cy, auraR);
  grad.addColorStop(
    0,
    oklchToCss(stop0.l, stop0.c, stop0.h, 0.34 * settings.opacity)
  );
  grad.addColorStop(
    0.48,
    oklchToCss(stop1.l, stop1.c, stop1.h, 0.22 * settings.opacity)
  );
  grad.addColorStop(
    0.78,
    oklchToCss(stop2.l, stop2.c, stop2.h, 0.1 * settings.opacity)
  );
  grad.addColorStop(1, 'transparent');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Concentric harmonic pulse rings matched to stops[0..2]
  for (let ring = 0; ring < 3; ring++) {
    const tone = vp.stops[ring] ?? stop0;
    const binIdx = 4 + ring * 12;
    const energy = Math.min(
      1.4,
      ((freqData[binIdx] ?? 0) / 255) * settings.sensitivity
    );
    const phase = (timeSec * 0.6 + ring * 0.33) % 1;
    const r = maxR * (0.34 + ring * 0.18 + energy * 0.14 + phase * 0.06);
    const lineW = 2 + energy * 3.2;

    // Soft outer glow stroke
    ctx.strokeStyle = oklchToCss(
      tone.l,
      tone.c,
      tone.h,
      (0.24 - ring * 0.04) * settings.opacity
    );
    ctx.lineWidth = lineW * 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp luminous inner core stroke
    ctx.strokeStyle = oklchToCss(
      Math.min(0.92, tone.l + 0.1),
      tone.c,
      tone.h,
      (0.56 - ring * 0.11) * settings.opacity
    );
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderSpectrumBars(rc: VisualizerRenderContext): void {
  const { ctx, width, height, freqData, palette, settings, peaks } = rc;
  const vp = rc.vizPalette ?? buildVisualizerPalette(palette);
  const barCount = 56;
  const half = barCount / 2;
  const gap = 3;
  const totalWidth = width * 0.88;
  const startX = (width - totalWidth) / 2;
  const step = totalWidth / barCount;
  const barWidth = Math.max(2, step - gap);
  const baselineY = height - 14;
  const maxBarH = height * 0.42;

  // Delicate bottom scrim keeps bars crisp even on white/bright album covers
  drawCoverBottomScrim(ctx, width, height, vp, 0.34 * settings.opacity, 0.56);

  // Subtle baseline glow
  const baseGrad = ctx.createLinearGradient(startX, 0, startX + totalWidth, 0);
  baseGrad.addColorStop(
    0,
    sampleVisualizerGradient(vp, 1, 0, 0.25 * settings.opacity)
  );
  baseGrad.addColorStop(
    0.5,
    sampleVisualizerGradient(vp, 0, 0.08, 0.45 * settings.opacity)
  );
  baseGrad.addColorStop(
    1,
    sampleVisualizerGradient(vp, 1, 0, 0.25 * settings.opacity)
  );
  ctx.fillStyle = baseGrad;
  ctx.fillRect(startX, baselineY - 1, totalWidth, 2);

  for (let i = 0; i < half; i++) {
    const bin = Math.floor(Math.pow(i / half, 1.45) * 180) + 2;
    const raw = (freqData[bin] ?? 0) / 255;
    const val = Math.min(1, raw * settings.sensitivity);
    const barH = Math.max(4, val * maxBarH);
    const barT = half > 1 ? i / (half - 1) : 0;

    // Symmetric mirrored indices (sub/bass at center, highs at outer edges)
    const leftIdx = half - 1 - i;
    const rightIdx = half + i;

    for (const idx of [leftIdx, rightIdx]) {
      const prevPeak = peaks[idx] ?? 0;
      const nextPeak = Math.max(barH, prevPeak - 1.4);
      peaks[idx] = nextPeak;

      const x = startX + idx * step;
      const grad = ctx.createLinearGradient(0, baselineY - barH, 0, baselineY);
      grad.addColorStop(
        0,
        sampleVisualizerGradient(vp, barT, 0.08, 0.94 * settings.opacity)
      );
      grad.addColorStop(
        1,
        sampleVisualizerGradient(
          vp,
          Math.min(1, barT * 0.65 + 0.35),
          -0.22,
          0.52 * settings.opacity
        )
      );

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, baselineY - barH, barWidth, barH, barWidth / 2);
      ctx.fill();

      // Glowing cover-tinted peak cap
      ctx.fillStyle =
        val > 0.72
          ? oklchToCss(
              vp.highlight.l,
              vp.highlight.c,
              vp.highlight.h,
              0.92 * settings.opacity
            )
          : sampleVisualizerGradient(vp, barT, 0.18, 0.88 * settings.opacity);
      ctx.beginPath();
      ctx.roundRect(x, baselineY - nextPeak - 4, barWidth, 2.5, 2);
      ctx.fill();
    }
  }
}

export function renderSilkWave(rc: VisualizerRenderContext): void {
  const { ctx, width, height, timeData, freqData, palette, settings, timeSec } =
    rc;
  const vp = rc.vizPalette ?? buildVisualizerPalette(palette);
  const bass = getBassEnergy(freqData, settings.sensitivity);
  const layers = 3;

  drawCoverBottomScrim(ctx, width, height, vp, 0.24 * settings.opacity, 0.5);

  const samples = 72;
  for (let layer = 0; layer < layers; layer++) {
    const baseY = height * (0.68 + layer * 0.06);
    const amp =
      (28 + layer * 14) * settings.sensitivity * (0.55 + bass * 0.85);

    const ptsX = new Float32Array(samples + 1);
    const ptsY = new Float32Array(samples + 1);
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const tdIdx = Math.floor(t * (timeData.length - 1));
      const wave = ((timeData[tdIdx] ?? 128) - 128) / 128;
      const harmonic = Math.sin(
        t * Math.PI * (2.5 + layer) + timeSec * (1.4 + layer * 0.4)
      );
      const envelope = Math.sin(t * Math.PI);
      ptsX[i] = t * width;
      ptsY[i] = baseY + (wave * 0.65 + harmonic * 0.35) * amp * envelope;
    }

    const traceCurve = () => {
      ctx.beginPath();
      ctx.moveTo(ptsX[0]!, ptsY[0]!);
      for (let i = 1; i < samples; i++) {
        const xc = (ptsX[i]! + ptsX[i + 1]!) * 0.5;
        const yc = (ptsY[i]! + ptsY[i + 1]!) * 0.5;
        ctx.quadraticCurveTo(ptsX[i]!, ptsY[i]!, xc, yc);
      }
      ctx.lineTo(ptsX[samples]!, ptsY[samples]!);
    };

    const stopShift = layer * 0.22;
    const strokeAlpha = (0.82 - layer * 0.16) * settings.opacity;
    const hGrad = ctx.createLinearGradient(0, 0, width, 0);
    hGrad.addColorStop(
      0,
      sampleVisualizerLoop(vp, stopShift, 0.04, strokeAlpha)
    );
    hGrad.addColorStop(
      0.34,
      sampleVisualizerLoop(vp, stopShift + 0.28, 0.06, strokeAlpha)
    );
    hGrad.addColorStop(
      0.68,
      sampleVisualizerLoop(vp, stopShift + 0.56, 0.02, strokeAlpha)
    );
    hGrad.addColorStop(
      1,
      sampleVisualizerLoop(vp, stopShift + 0.85, 0.04, strokeAlpha)
    );

    // Gossamer vertical fill beneath the curve
    traceCurve();
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    const fillGrad = ctx.createLinearGradient(0, baseY - amp, 0, height);
    fillGrad.addColorStop(
      0,
      sampleVisualizerLoop(
        vp,
        stopShift + 0.25,
        0,
        (0.16 - layer * 0.03) * settings.opacity
      )
    );
    fillGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Soft outer glow stroke
    ctx.save();
    ctx.globalAlpha = 0.28;
    traceCurve();
    ctx.strokeStyle = hGrad;
    ctx.lineWidth = (3.2 - layer * 0.5) * 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // Crisp core silk stroke
    traceCurve();
    ctx.strokeStyle = hGrad;
    ctx.lineWidth = 3 - layer * 0.45;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function renderOrbitalRings(rc: VisualizerRenderContext): void {
  const { ctx, width, height, freqData, palette, settings, timeSec } = rc;
  const vp = rc.vizPalette ?? buildVisualizerPalette(palette);
  const cx = width / 2;
  const cy = height / 2;
  const bass = getBassEnergy(freqData, settings.sensitivity);
  const minDim = Math.min(width, height);
  const baseRadius = minDim * (0.28 + bass * 0.04);
  const points = 72;
  const [stop0, stop1] = vp.stops;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft breathing inner halo ring around baseRadius
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const haloGrad = ctx.createRadialGradient(
    0,
    0,
    Math.max(4, baseRadius * 0.8),
    0,
    0,
    baseRadius * 1.42
  );
  haloGrad.addColorStop(
    0,
    oklchToCss(stop0.l, stop0.c, stop0.h, (0.22 + bass * 0.14) * settings.opacity)
  );
  haloGrad.addColorStop(
    0.55,
    oklchToCss(stop1.l, stop1.c, stop1.h, 0.14 * settings.opacity)
  );
  haloGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius * 1.42, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = oklchToCss(
    stop0.l,
    stop0.c,
    stop0.h,
    (0.32 + bass * 0.18) * settings.opacity
  );
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius - 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.rotate(timeSec * 0.18);

  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const bin = (i % 36) * 4 + 2;
    const mag = Math.min(
      1,
      ((freqData[bin] ?? 0) / 255) * settings.sensitivity
    );
    const r1 = baseRadius;
    const r2 = baseRadius + 8 + mag * minDim * 0.16;

    ctx.strokeStyle = sampleVisualizerLoop(
      vp,
      i / points,
      mag * 0.12,
      (0.55 + mag * 0.4) * settings.opacity
    );
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
    ctx.lineTo(Math.cos(angle) * r2, Math.sin(angle) * r2);
    ctx.stroke();

    if (mag > 0.35) {
      ctx.fillStyle = oklchToCss(
        vp.highlight.l,
        vp.highlight.c,
        vp.highlight.h,
        Math.min(0.92, (mag - 0.15) * settings.opacity)
      );
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r2, Math.sin(angle) * r2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
