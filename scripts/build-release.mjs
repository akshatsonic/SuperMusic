import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = process.cwd();
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;

const RELEASE_DIR = join(ROOT, 'release');
const OUTPUT_DIR = join(ROOT, '.output');
const ISLAND_RELEASE_DIR = join(ROOT, 'desktop-island', 'target', 'release');
const ISLAND_VENDOR_DLL = join(ROOT, 'desktop-island', 'vendor', 'WebView2Loader.dll');
const ISLAND_DIST_DIR = join(ROOT, 'desktop-island', 'dist');

function run(cmd, cwd = ROOT) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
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

function renderIconBmpDib(size) {
  const pixelBytes = size * size * 4;
  const maskRowBytes = Math.ceil(size / 32) * 4;
  const maskBytes = maskRowBytes * size;
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0); // biSize
  header.writeInt32LE(size, 4); // biWidth
  header.writeInt32LE(size * 2, 8); // biHeight (color + AND mask)
  header.writeUInt16LE(1, 12); // biPlanes
  header.writeUInt16LE(32, 14); // biBitCount (BGRA)
  header.writeUInt32LE(0, 16); // BI_RGB
  header.writeUInt32LE(pixelBytes + maskBytes, 20);

  const pixels = Buffer.alloc(pixelBytes);
  const half = size * 0.45;
  const corner = size * 0.24;
  const center = size / 2;
  const bars = [
    { x: -0.22, h: 0.14 },
    { x: -0.075, h: 0.25 },
    { x: 0.075, h: 0.19 },
    { x: 0.22, h: 0.11 },
  ];
  const barRadius = size * 0.048;

  for (let y = 0; y < size; y++) {
    // BMP DIB pixels are stored bottom-up
    const srcY = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = srcY + 0.5;
      const u = px / size;
      const v = py / size;

      const bgDist = roundedRectSdf(px, py, center, center, half, half, corner);
      const bgAlpha = 1 - smoothstep(-0.75, 0.75, bgDist);

      const t = u * 0.65 + v * 0.35;
      let r = 20 + t * 125 + Math.pow(Math.max(0, u - 0.3), 1.5) * 95;
      let g = 18 + (1 - Math.abs(t - 0.5) * 2) * 58 + (1 - v) * 25;
      let b = 58 + (1 - t) * 185 + v * 40;

      const rim = Math.exp(-Math.pow(bgDist + size * 0.03, 2) / (size * size * 0.002));
      r += rim * 38;
      g += rim * 38;
      b += rim * 55;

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
      pixels[idx] = finalB;
      pixels[idx + 1] = finalG;
      pixels[idx + 2] = finalR;
      pixels[idx + 3] = finalA;
    }
  }

  const mask = Buffer.alloc(maskBytes, 0);
  return Buffer.concat([header, pixels, mask]);
}

function writeMultiResIco(outPath) {
  const sizes = [16, 32, 48, 64];
  const frames = sizes.map((s) => ({ size: s, data: renderIconBmpDib(s) }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: ICO
  header.writeUInt16LE(frames.length, 4);

  const dirEntries = [];
  let offset = 6 + frames.length * 16;
  for (const f of frames) {
    const entry = Buffer.alloc(16);
    entry[0] = f.size >= 256 ? 0 : f.size;
    entry[1] = f.size >= 256 ? 0 : f.size;
    entry[2] = 0; // colors
    entry[3] = 0;
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(f.data.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += f.data.length;
  }

  writeFileSync(
    outPath,
    Buffer.concat([header, ...dirEntries, ...frames.map((f) => f.data)])
  );
  console.log(`Generated ${outPath}`);
}

mkdirSync(RELEASE_DIR, { recursive: true });

// Clean up any stale zips in .output before building
if (existsSync(OUTPUT_DIR)) {
  for (const name of readdirSync(OUTPUT_DIR)) {
    if (name.endsWith('.zip')) {
      rmSync(join(OUTPUT_DIR, name), { force: true });
    }
  }
}

// 1. Build fresh extension bundles & desktop island release binary
run('npm run build');
run('npx wxt build -b firefox --mv3');
run('cargo build --release', join(ROOT, 'desktop-island'));

// Resolve WebView2Loader.dll: prefer build output if present, otherwise use vendored copy
const releaseWebviewDll = join(ISLAND_RELEASE_DIR, 'WebView2Loader.dll');
const webviewDllSrc = existsSync(releaseWebviewDll) ? releaseWebviewDll : ISLAND_VENDOR_DLL;

// Sync desktop-island/dist
mkdirSync(ISLAND_DIST_DIR, { recursive: true });
copyFileSync(
  join(ISLAND_RELEASE_DIR, 'SuperMusicIsland.exe'),
  join(ISLAND_DIST_DIR, 'SuperMusicIsland.exe')
);
copyFileSync(
  webviewDllSrc,
  join(ISLAND_DIST_DIR, 'WebView2Loader.dll')
);

// 2. Generate .ico for Windows Installer & Start Menu shortcuts
const icoPath = join(RELEASE_DIR, 'supermusic.ico');
writeMultiResIco(icoPath);

// 3. Build crisp release ZIPs
const chromeZipOut = join(
  RELEASE_DIR,
  `SuperMusic-${VERSION}-Chrome-Brave-Edge-Opera.zip`
);
const firefoxZipOut = join(RELEASE_DIR, `SuperMusic-${VERSION}-Firefox.zip`);
const islandZipOut = join(
  RELEASE_DIR,
  `SuperMusic-Desktop-Island-${VERSION}-win64-portable.zip`
);

const wxtChromeZip = join(OUTPUT_DIR, `supermusic-${VERSION}-chrome.zip`);
const wxtFirefoxZip = join(OUTPUT_DIR, `supermusic-${VERSION}-firefox.zip`);

if (existsSync(wxtChromeZip)) {
  copyFileSync(wxtChromeZip, chromeZipOut);
} else {
  run(
    `powershell -NoProfile -Command "Compress-Archive -Path '${join(OUTPUT_DIR, 'chrome-mv3', '*')}' -DestinationPath '${chromeZipOut}' -Force"`
  );
}

if (existsSync(wxtFirefoxZip)) {
  copyFileSync(wxtFirefoxZip, firefoxZipOut);
} else {
  run(
    `powershell -NoProfile -Command "Compress-Archive -Path '${join(OUTPUT_DIR, 'firefox-mv3', '*')}' -DestinationPath '${firefoxZipOut}' -Force"`
  );
}

// Portable Windows Desktop Island zip (both .exe + WebView2Loader.dll side by side inside folder)
const portableStage = join(RELEASE_DIR, '_portable_stage', 'SuperMusicDesktopIsland');
rmSync(join(RELEASE_DIR, '_portable_stage'), { recursive: true, force: true });
mkdirSync(portableStage, { recursive: true });
copyFileSync(
  join(ISLAND_RELEASE_DIR, 'SuperMusicIsland.exe'),
  join(portableStage, 'SuperMusicIsland.exe')
);
copyFileSync(
  webviewDllSrc,
  join(portableStage, 'WebView2Loader.dll')
);
run(
  `powershell -NoProfile -Command "Compress-Archive -Path '${portableStage}' -DestinationPath '${islandZipOut}' -Force"`
);
rmSync(join(RELEASE_DIR, '_portable_stage'), { recursive: true, force: true });

// 4. Copy install.sh into release dir
copyFileSync(join(ROOT, 'scripts', 'install.sh'), join(RELEASE_DIR, 'install.sh'));

// 5. Build 1-click Windows Setup Installer (.exe) via NSIS
const setupExeOut = join(RELEASE_DIR, `SuperMusic-Setup-${VERSION}.exe`);
run(
  `makensis -DVERSION=${VERSION} "-DOUT_FILE=${setupExeOut}" "-DICON_FILE=${icoPath}" "-DWEBVIEW_DLL=${webviewDllSrc}" "${join(ROOT, 'scripts', 'installer.nsi')}"`
);

// Remove intermediate .ico from release upload dir so release folder only holds uploadable assets
rmSync(icoPath, { force: true });

// 6. Generate SHA256SUMS.txt for reproducible verification
const files = readdirSync(RELEASE_DIR)
  .filter((f) => f !== 'SHA256SUMS.txt')
  .sort();
const checksumLines = files.map((file) => {
  const digest = createHash('sha256')
    .update(readFileSync(join(RELEASE_DIR, file)))
    .digest('hex');
  return `${digest}  ${file}`;
});
writeFileSync(
  join(RELEASE_DIR, 'SHA256SUMS.txt'),
  `${checksumLines.join('\n')}\n`,
  'utf8'
);

console.log('\nRelease assets ready in release/:');
for (const f of readdirSync(RELEASE_DIR)) {
  console.log(' -', f);
}
