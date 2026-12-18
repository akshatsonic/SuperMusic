import type { LyricFontId } from '../../shared/types';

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

export function buildFontFaceCss(resolveUrl: (path: string) => string): string {
  return /* css */ `
    @font-face {
      font-family: 'Plus Jakarta Sans';
      src: url('${resolveUrl('fonts/plus-jakarta-sans.woff2')}') format('woff2');
      font-weight: 200 800;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Space Grotesk';
      src: url('${resolveUrl('fonts/space-grotesk.woff2')}') format('woff2');
      font-weight: 300 700;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Playfair Display';
      src: url('${resolveUrl('fonts/playfair-display.woff2')}') format('woff2');
      font-weight: 400 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'JetBrains Mono';
      src: url('${resolveUrl('fonts/jetbrains-mono.woff2')}') format('woff2');
      font-weight: 100 800;
      font-style: normal;
      font-display: swap;
    }
  `;
}

const FONT_FACES_TO_LOAD = [
  { family: 'Plus Jakarta Sans', path: 'fonts/plus-jakarta-sans.woff2', weight: '200 800' },
  { family: 'Space Grotesk', path: 'fonts/space-grotesk.woff2', weight: '300 700' },
  { family: 'Playfair Display', path: 'fonts/playfair-display.woff2', weight: '400 900' },
  { family: 'JetBrains Mono', path: 'fonts/jetbrains-mono.woff2', weight: '100 800' },
] as const;

let fontFacesRegistered = false;

export function injectDocumentFonts(): void {
  if (typeof chrome === 'undefined' || !chrome.runtime?.getURL) return;
  if (!document.getElementById('sm-fonts')) {
    const style = document.createElement('style');
    style.id = 'sm-fonts';
    style.textContent = buildFontFaceCss((p) => chrome.runtime.getURL(p));
    document.head.appendChild(style);
  }

  // Register via FontFace API so Shadow DOM roots immediately receive the full variable weight range
  if (!fontFacesRegistered && typeof FontFace !== 'undefined' && document.fonts) {
    fontFacesRegistered = true;
    for (const def of FONT_FACES_TO_LOAD) {
      try {
        const face = new FontFace(
          def.family,
          `url('${chrome.runtime.getURL(def.path)}') format('woff2')`,
          { weight: def.weight, style: 'normal', display: 'swap' }
        );
        document.fonts.add(face);
        if (def.family === 'Plus Jakarta Sans') {
          void face.load().catch(() => {});
        }
      } catch {
        // Ignore FontFace registration errors in restricted contexts
      }
    }
  }

  try {
    void document.fonts?.load('400 14px "Plus Jakarta Sans"').catch(() => {});
    void document.fonts?.load('600 14px "Plus Jakarta Sans"').catch(() => {});
    void document.fonts?.load('700 14px "Plus Jakarta Sans"').catch(() => {});
  } catch {
    // Ignore FontFaceSet load errors in restricted contexts
  }
}
