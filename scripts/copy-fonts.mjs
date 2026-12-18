import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const FONTS = [
  { pkg: 'plus-jakarta-sans', out: 'plus-jakarta-sans.woff2' },
  { pkg: 'space-grotesk', out: 'space-grotesk.woff2' },
  { pkg: 'playfair-display', out: 'playfair-display.woff2' },
  { pkg: 'jetbrains-mono', out: 'jetbrains-mono.woff2' },
];

const OUT_DIR = join(process.cwd(), 'public', 'fonts');
mkdirSync(OUT_DIR, { recursive: true });

for (const font of FONTS) {
  const filesDir = join(
    process.cwd(),
    'node_modules',
    '@fontsource-variable',
    font.pkg,
    'files'
  );
  if (!existsSync(filesDir)) {
    throw new Error(`Missing font directory: ${filesDir}`);
  }
  const files = readdirSync(filesDir);
  const preferred =
    files.find((f) => f.endsWith('-latin-wght-normal.woff2')) ??
    files.find((f) => f.includes('latin') && f.endsWith('.woff2')) ??
    files.find((f) => f.endsWith('.woff2'));

  if (!preferred) {
    throw new Error(`No .woff2 file found in ${filesDir}`);
  }

  const src = join(filesDir, preferred);
  const dest = join(OUT_DIR, font.out);
  copyFileSync(src, dest);
  console.log(`Copied ${preferred} -> src/public/fonts/${font.out}`);
}
