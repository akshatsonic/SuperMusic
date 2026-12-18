import { sendRuntimeMessage } from '../../shared/store';
import type { ExtractedPalette, FetchImageResponse } from '../../shared/types';
import { oklchToCss } from '../color/oklch';

export type ShareCardStyle = 'vibrant' | 'noir' | 'glass';

export interface ShareCardOptions {
  title: string;
  artist: string;
  artworkUrl: string;
  lines: string[];
  palette: ExtractedPalette;
  style: ShareCardStyle;
}

function loadImg(src: string, withCors: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (withCors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

async function resolveArtworkImage(
  url: string
): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    return await loadImg(url, true);
  } catch {
    const res = await sendRuntimeMessage<FetchImageResponse>({
      type: 'FETCH_IMAGE_DATA_URL',
      url,
    });
    if (res?.ok && res.dataUrl) {
      try {
        return await loadImg(res.dataUrl, false);
      } catch {
        return null;
      }
    }
    return null;
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) out.push(line);
      line = word;
    }
  }
  if (line) out.push(line);
  return out;
}

export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  options: ShareCardOptions
): Promise<void> {
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { palette, style } = options;

  // 1. Background Base
  if (style === 'noir') {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#09090d');
    bg.addColorStop(1, '#040406');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.25, H * 0.2, 40, W * 0.25, H * 0.2, 650);
    glow.addColorStop(0, oklchToCss(0.55, palette.vibrant.c, palette.vibrant.h, 0.35));
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else if (style === 'glass') {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, oklchToCss(0.32, palette.dominant.c * 0.8, palette.dominant.h));
    bg.addColorStop(1, oklchToCss(0.2, palette.glow2.c * 0.8, palette.glow2.h));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, oklchToCss(0.5, palette.vibrant.c, palette.vibrant.h));
    bg.addColorStop(0.55, oklchToCss(0.38, palette.dominant.c, palette.dominant.h));
    bg.addColorStop(1, oklchToCss(0.24, palette.glow2.c, palette.glow2.h));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // Soft ambient highlights
  const orb1 = ctx.createRadialGradient(W * 0.82, H * 0.15, 20, W * 0.82, H * 0.15, 520);
  orb1.addColorStop(0, oklchToCss(0.7, palette.accent.c, palette.accent.h, 0.38));
  orb1.addColorStop(1, 'transparent');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);

  // 2. Card Container
  const pad = 76;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 44);
  ctx.fillStyle =
    style === 'glass'
      ? 'rgba(255, 255, 255, 0.12)'
      : style === 'noir'
        ? 'rgba(18, 18, 24, 0.88)'
        : 'rgba(10, 10, 18, 0.42)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.stroke();
  ctx.restore();

  // 3. Header: Cover Art + Title + Artist
  const innerPad = 64;
  const artSize = 156;
  const artX = cardX + innerPad;
  const artY = cardY + innerPad;

  const img = await resolveArtworkImage(options.artworkUrl);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(artX, artY, artSize, artSize, 26);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, artX, artY, artSize, artSize);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(artX, artY, artSize, artSize);
  }
  ctx.restore();

  const metaX = artX + artSize + 34;
  const metaMaxW = cardX + cardW - innerPad - metaX;

  ctx.fillStyle = '#ffffff';
  ctx.font = "700 40px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const titleLines = wrapTextLines(ctx, options.title || 'Untitled Track', metaMaxW).slice(0, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, metaX, artY + 62 + idx * 48);
  });

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = "500 30px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const artistLines = wrapTextLines(ctx, options.artist || 'YouTube Music', metaMaxW).slice(0, 1);
  ctx.fillText(artistLines[0] ?? '', metaX, artY + 62 + titleLines.length * 48 + 10);

  // 4. Lyric Quote Lines
  const quoteMaxW = cardW - innerPad * 2;
  const lyricBlocks = options.lines.filter((l) => l.trim().length > 0).slice(0, 4);
  const quoteFontSize = lyricBlocks.length <= 2 ? 58 : 48;
  const lineHeight = Math.round(quoteFontSize * 1.32);

  ctx.font = `700 ${quoteFontSize}px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
  const wrappedQuoteLines: string[] = [];
  for (const block of lyricBlocks) {
    wrappedQuoteLines.push(...wrapTextLines(ctx, block, quoteMaxW));
  }

  const maxVisibleLines = 11;
  const visibleLines = wrappedQuoteLines.slice(0, maxVisibleLines);
  const quoteStartY = artY + artSize + 130;

  ctx.fillStyle = '#ffffff';
  visibleLines.forEach((line, i) => {
    ctx.fillText(line, cardX + innerPad, quoteStartY + i * lineHeight);
  });

  // 5. Footer Badge
  const footerY = cardY + cardH - 60;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = "600 24px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText('SuperMusic', cardX + innerPad, footerY);

  // Accent dot
  ctx.beginPath();
  ctx.arc(cardX + cardW - innerPad - 12, footerY - 8, 10, 0, Math.PI * 2);
  ctx.fillStyle = palette.vibrant.hex;
  ctx.fill();
}

export async function copyCanvasToClipboard(
  canvas: HTMLCanvasElement
): Promise<boolean> {
  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob || !navigator.clipboard?.write) return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export function downloadCanvasPng(
  canvas: HTMLCanvasElement,
  filename: string
): void {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}
