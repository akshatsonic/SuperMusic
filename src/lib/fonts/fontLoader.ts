import type { LyricFontId } from '../../shared/types';
import { PLUS_JAKARTA_EMBEDDED_B64 } from './plusJakartaEmbedded';

export const LYRIC_FONT_META: Record<
  LyricFontId,
  { label: string; preview: string; cssFamily: string }
> = {
  jakarta: {
    label: 'Plus Jakarta',
    preview: 'Modern geometric',
    cssFamily:
      "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  grotesk: {
    label: 'Space Grotesk',
    preview: 'Editorial tech',
    cssFamily:
      "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  playfair: {
    label: 'Playfair',
    preview: 'Luxury serif',
    cssFamily: "'Playfair Display', Georgia, 'Times New Roman', serif",
  },
  mono: {
    label: 'JetBrains Mono',
    preview: 'Minimal studio',
    cssFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  },
  system: {
    label: 'System Clean',
    preview: 'Native OS UI',
    cssFamily:
      "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif",
  },
};

export const UI_FONT_FAMILY =
  "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

interface FontFaceDef {
  family: string;
  path: string;
  weight: string;
  unicodeRange?: string;
}

const PLUS_JAKARTA_FACES: readonly FontFaceDef[] = [
  {
    family: 'Plus Jakarta Sans',
    path: 'fonts/plus-jakarta-sans-cyrillic-ext.woff2',
    weight: '200 800',
    unicodeRange:
      'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
  },
  {
    family: 'Plus Jakarta Sans',
    path: 'fonts/plus-jakarta-sans-vietnamese.woff2',
    weight: '200 800',
    unicodeRange:
      'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
  },
  {
    family: 'Plus Jakarta Sans',
    path: 'fonts/plus-jakarta-sans-latin-ext.woff2',
    weight: '200 800',
    unicodeRange:
      'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  },
  {
    family: 'Plus Jakarta Sans',
    path: 'fonts/plus-jakarta-sans.woff2',
    weight: '200 800',
    unicodeRange:
      'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  },
];

const EXTRA_LYRIC_FACES: readonly FontFaceDef[] = [
  {
    family: 'Space Grotesk',
    path: 'fonts/space-grotesk.woff2',
    weight: '300 700',
  },
  {
    family: 'Playfair Display',
    path: 'fonts/playfair-display.woff2',
    weight: '400 900',
  },
  {
    family: 'JetBrains Mono',
    path: 'fonts/jetbrains-mono.woff2',
    weight: '100 800',
  },
];

function renderFontFaceRule(
  def: FontFaceDef,
  resolveUrl: (path: string) => string
): string {
  const rangeLine = def.unicodeRange
    ? `\n      unicode-range: ${def.unicodeRange};`
    : '';
  return /* css */ `
    @font-face {
      font-family: '${def.family}';
      src: url('${resolveUrl(def.path)}') format('woff2');
      font-weight: ${def.weight};
      font-style: normal;
      font-display: swap;${rangeLine}
    }`;
}

export function buildPlusJakartaFontFaceCss(
  resolveUrl: (path: string) => string
): string {
  return PLUS_JAKARTA_FACES.map((def) =>
    renderFontFaceRule(def, resolveUrl)
  ).join('\n');
}

export function buildFontFaceCss(resolveUrl: (path: string) => string): string {
  return [...PLUS_JAKARTA_FACES, ...EXTRA_LYRIC_FACES]
    .map((def) => renderFontFaceRule(def, resolveUrl))
    .join('\n');
}

const decodedBytesCache = new Map<string, Uint8Array>();

function getEmbeddedFontBytes(path: string): Uint8Array | null {
  const cached = decodedBytesCache.get(path);
  if (cached) return cached;
  const b64 = PLUS_JAKARTA_EMBEDDED_B64[path];
  if (!b64 || typeof atob !== 'function') return null;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  decodedBytesCache.set(path, bytes);
  return bytes;
}

const registeredExtraDocs = new WeakSet<Document>();
const fontBufferCache = new Map<string, Promise<ArrayBuffer | null>>();

function loadFontBuffer(url: string): Promise<ArrayBuffer | null> {
  const existing = fontBufferCache.get(url);
  if (existing) return existing;
  const promise = fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .catch(() => null);
  fontBufferCache.set(url, promise);
  return promise;
}

function hasLoadedPlusJakarta(targetDoc: Document): boolean {
  if (!targetDoc.fonts) return false;
  let count = 0;
  for (const face of targetDoc.fonts) {
    if (
      face.family.replace(/['"]/g, '') === 'Plus Jakarta Sans' &&
      face.status === 'loaded'
    ) {
      count += 1;
    }
  }
  return count >= PLUS_JAKARTA_FACES.length;
}

function registerPlusJakartaSync(targetDoc: Document): boolean {
  if (typeof FontFace === 'undefined' || !targetDoc.fonts) return false;
  if (hasLoadedPlusJakarta(targetDoc)) return true;

  let added = 0;
  for (const def of PLUS_JAKARTA_FACES) {
    try {
      const bytes = getEmbeddedFontBytes(def.path);
      if (!bytes) continue;
      const face = new FontFace(def.family, bytes.slice(), {
        weight: def.weight,
        style: 'normal',
        display: 'block',
        ...(def.unicodeRange ? { unicodeRange: def.unicodeRange } : {}),
      });
      targetDoc.fonts.add(face);
      void face.load().catch(() => {});
      added += 1;
    } catch {
      // Ignore FontFace registration errors in restricted contexts
    }
  }
  return added > 0;
}

async function registerExtraFaceInDocument(
  targetDoc: Document,
  def: FontFaceDef
): Promise<void> {
  if (
    typeof chrome === 'undefined' ||
    !chrome.runtime?.getURL ||
    typeof FontFace === 'undefined' ||
    !targetDoc.fonts
  ) {
    return;
  }

  try {
    const url = chrome.runtime.getURL(def.path);
    const buf = await loadFontBuffer(url);
    const source: string | ArrayBuffer = buf ?? `url('${url}') format('woff2')`;
    const face = new FontFace(def.family, source, {
      weight: def.weight,
      style: 'normal',
      display: 'swap',
      ...(def.unicodeRange ? { unicodeRange: def.unicodeRange } : {}),
    });
    targetDoc.fonts.add(face);
  } catch {
    // Ignore FontFace registration errors in restricted contexts
  }
}

export function injectDocumentFonts(
  targetDoc: Document = document,
  onlyPlusJakarta = false
): void {
  const jakartaReady = registerPlusJakartaSync(targetDoc);

  if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
    const head = targetDoc.head ?? targetDoc.documentElement;
    if (head && !targetDoc.getElementById('sm-fonts')) {
      const resolveUrl = (p: string) => chrome.runtime.getURL(p);
      // Avoid emitting url('chrome-extension://...') @font-face rules for Plus Jakarta Sans
      // when synchronous binary FontFace registration succeeded (prevents CSP shadow overrides)
      const fallbackCss = jakartaReady
        ? onlyPlusJakarta
          ? ''
          : EXTRA_LYRIC_FACES.map((d) => renderFontFaceRule(d, resolveUrl)).join('\n')
        : onlyPlusJakarta
          ? buildPlusJakartaFontFaceCss(resolveUrl)
          : buildFontFaceCss(resolveUrl);

      if (fallbackCss) {
        try {
          const style = targetDoc.createElement('style');
          style.id = 'sm-fonts';
          style.textContent = fallbackCss;
          head.appendChild(style);
        } catch {
          // Ignore style injection errors under strict CSP or Trusted Types
        }
      }
    }

    if (!onlyPlusJakarta && !registeredExtraDocs.has(targetDoc)) {
      registeredExtraDocs.add(targetDoc);
      for (const def of EXTRA_LYRIC_FACES) {
        void registerExtraFaceInDocument(targetDoc, def);
      }
    }
  }

  try {
    void targetDoc.fonts?.load('400 14px "Plus Jakarta Sans"').catch(() => {});
    void targetDoc.fonts?.load('500 14px "Plus Jakarta Sans"').catch(() => {});
    void targetDoc.fonts?.load('600 14px "Plus Jakarta Sans"').catch(() => {});
    void targetDoc.fonts?.load('700 14px "Plus Jakarta Sans"').catch(() => {});
    void targetDoc.fonts?.load('800 14px "Plus Jakarta Sans"').catch(() => {});
  } catch {
    // Ignore FontFaceSet load errors in restricted contexts
  }
}

/**
 * Registers Plus Jakarta Sans synchronously on `targetDoc.fonts` and returns
 * fallback `@font-face` CSS only when the FontFace API is unavailable.
 */
export function ensureShadowPlusJakartaCss(
  targetDoc: Document = document
): string {
  const ready = registerPlusJakartaSync(targetDoc);
  if (ready) return '';
  if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
    return buildPlusJakartaFontFaceCss((p) => chrome.runtime.getURL(p));
  }
  return '';
}
