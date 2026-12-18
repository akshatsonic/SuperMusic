import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const OUT_DIR = join(process.cwd(), 'src', 'public', 'icon');

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function roundedRectSdf(px, py, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(px - cx) - halfW + r;
  const qy = Math.abs(py - cy) - halfH + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

function capsuleSdf(px, py, x0, y0, x1, y1, r) {
  const pax = px - x0;
  const pay = py - y0;
  const bax = x1 - x0;
  const bay = y1 - y0;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const half = size * 0.45;
  const corner = size * 0.24;
  const center = size / 2;

  // Equalizer / music wave capsule bars
  const bars = [
    { x: -0.22, h: 0.14 },
    { x: -0.075, h: 0.25 },
    { x: 0.075, h: 0.19 },
    { x: 0.22, h: 0.11 },
  ];
  const barRadius = size * 0.048;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const u = px / size;
      const v = py / size;

      const bgDist = roundedRectSdf(px, py, center, center, half, half, corner);
      const bgAlpha = 1 - smoothstep(-0.75, 0.75, bgDist);

      // Vibrant gradient: deep obsidian-indigo -> electric violet -> neon rose
      const t = u * 0.65 + v * 0.35;
      let r = 20 + t * 125 + Math.pow(Math.max(0, u - 0.3), 1.5) * 95;
      let g = 18 + (1 - Math.abs(t - 0.5) * 2) * 58 + (1 - v) * 25;
      let b = 58 + (1 - t) * 185 + v * 40;

      // Subtle inner specular rim
      const rim = Math.exp(-Math.pow(bgDist + size * 0.03, 2) / (size * size * 0.002));
      r += rim * 38;
      g += rim * 38;
      b += rim * 55;

      // Draw crisp white wave bars
      let barCov = 0;
      for (const bar of bars) {
        const bx = center + bar.x * size;
        const bh = bar.h * size;
        const d = capsuleSdf(px, py, bx, center - bh, bx, center + bh, barRadius);
        barCov = Math.max(barCov, 1 - smoothstep(-0.7, 0.7, d));
      }

      const finalR = Math.round(Math.min(255, r * (1 - barCov) + 255 * barCov));
      const finalG = Math.round(Math.min(255, g * (1 - barCov) + 252 * barCov));
      const finalB = Math.round(Math.min(255, b * (1 - barCov) + 255 * barCov));
      const finalA = Math.round(bgAlpha * 255);

      const idx = (y * size + x) * 4;
      buf[idx] = finalR;
      buf[idx + 1] = finalG;
      buf[idx + 2] = finalB;
      buf[idx + 3] = finalA;
    }
  }

  return encodePng(size, size, buf);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  writeFileSync(join(OUT_DIR, `${size}.png`), png);
  console.log(`Generated ${size}x${size} icon (${png.length} bytes)`);
}
