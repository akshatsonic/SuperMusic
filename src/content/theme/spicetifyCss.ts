import { oklchToCss } from '../../lib/color/oklch';
import type {
  ExtractedPalette,
  SpicetifySkinId,
  SuperMusicSettings,
} from '../../shared/types';

export const SPICETIFY_SKIN_META: Record<
  SpicetifySkinId,
  { name: string; desc: string; badge: string }
> = {
  bloom: {
    name: 'Bloom Glass',
    desc: 'Fluent frosted cards, pill tabs & glowing playlist boxes',
    badge: 'Spicetify',
  },
  comfy: {
    name: 'Comfy Rounded',
    desc: 'Cozy airy cards, soft rounded corners & floating panels',
    badge: 'Cozy',
  },
  sleek: {
    name: 'Sleek Studio',
    desc: 'Minimalist hairline boxes, crisp tabs & sharp accents',
    badge: 'Minimal',
  },
  catppuccin: {
    name: 'Catppuccin Velvet',
    desc: 'Velvet tinted playlist panels, soft borders & warm pills',
    badge: 'Pastel',
  },
  native: {
    name: 'Native Clean',
    desc: 'Keep stock YouTube Music box & card geometry',
    badge: 'Default',
  },
};

/**
 * Lightweight CSS custom property tokens for Spicetify skins — safe to update
 * independently without re-parsing the full structural stylesheet.
 */
export function buildSpicetifyVarsCss(
  settings: SuperMusicSettings,
  palette: ExtractedPalette,
  isLight: boolean
): string {
  const skin = settings.theme.spicetifySkin;
  if (skin === 'native' || settings.theme.active === 'off') {
    return '';
  }

  const vib = Math.max(0.25, Math.min(1.6, settings.theme.vibrancy));
  const isMono = palette.vibrant.c < 0.03;
  const domC = isMono ? 0.012 : Math.min(0.22, palette.dominant.c * vib);
  const domHue = palette.dominant.h;

  let cardRadius = '16px';
  let artRadius = '12px';
  let rowRadius = '12px';
  let tabRadius = '999px';
  let cardPadding = '10px';
  let cardBg = isLight
    ? oklchToCss(0.98, domC * 0.16, domHue, 0.58)
    : oklchToCss(0.2, domC * 0.28, domHue, 0.34);
  let cardBgHover = isLight
    ? oklchToCss(0.99, domC * 0.2, domHue, 0.8)
    : oklchToCss(0.26, domC * 0.36, domHue, 0.54);
  let panelBg = isLight
    ? oklchToCss(0.98, domC * 0.14, domHue, 0.56)
    : oklchToCss(0.16, domC * 0.24, domHue, 0.32);
  let cardBorder = isLight ? 'rgb(15 23 42 / 0.09)' : 'rgb(255 255 255 / 0.09)';

  if (skin === 'comfy') {
    cardRadius = '22px';
    artRadius = '18px';
    rowRadius = '16px';
    tabRadius = '16px';
    cardPadding = '12px';
    cardBg = isLight
      ? oklchToCss(0.97, domC * 0.2, domHue, 0.68)
      : oklchToCss(0.22, domC * 0.32, domHue, 0.4);
    cardBgHover = isLight
      ? oklchToCss(0.99, domC * 0.24, domHue, 0.84)
      : oklchToCss(0.28, domC * 0.4, domHue, 0.58);
  } else if (skin === 'sleek') {
    cardRadius = '10px';
    artRadius = '8px';
    rowRadius = '8px';
    tabRadius = '8px';
    cardPadding = '8px';
    cardBg = isLight ? 'rgb(255 255 255 / 0.58)' : 'rgb(14 14 20 / 0.36)';
    cardBgHover = isLight ? 'rgb(255 255 255 / 0.82)' : 'rgb(24 24 34 / 0.56)';
    panelBg = isLight ? 'rgb(255 255 255 / 0.52)' : 'rgb(10 10 16 / 0.34)';
    cardBorder = isLight ? 'rgb(15 23 42 / 0.12)' : 'rgb(255 255 255 / 0.1)';
  } else if (skin === 'catppuccin') {
    cardRadius = '18px';
    artRadius = '14px';
    rowRadius = '14px';
    tabRadius = '14px';
    cardPadding = '11px';
    cardBg = isLight
      ? oklchToCss(0.96, Math.min(0.05, domC * 0.35), domHue, 0.68)
      : oklchToCss(0.24, Math.min(0.09, domC * 0.55), domHue, 0.46);
    cardBgHover = isLight
      ? oklchToCss(0.98, Math.min(0.06, domC * 0.4), domHue, 0.86)
      : oklchToCss(0.3, Math.min(0.11, domC * 0.62), domHue, 0.62);
    panelBg = isLight
      ? oklchToCss(0.95, Math.min(0.05, domC * 0.3), domHue, 0.58)
      : oklchToCss(0.2, Math.min(0.08, domC * 0.48), domHue, 0.42);
    cardBorder = 'var(--sm-accent-border)';
  }

  return /* css */ `
    :root {
      --sm-sp-accent: var(--sm-accent);
      --sm-sp-accent-soft: var(--sm-accent-soft);
      --sm-sp-accent-border: var(--sm-accent-border);
      --sm-sp-accent-glow: var(--sm-accent-glow);
      --sm-sp-card-radius: ${cardRadius};
      --sm-sp-art-radius: ${artRadius};
      --sm-sp-row-radius: ${rowRadius};
      --sm-sp-tab-radius: ${tabRadius};
      --sm-sp-card-pad: ${cardPadding};
      --sm-sp-card-bg: ${cardBg};
      --sm-sp-card-bg-hover: ${cardBgHover};
      --sm-sp-panel-bg: ${panelBg};
      --sm-sp-card-border: ${cardBorder};
    }
  `;
}

/**
 * Neutralizes native YTM Search Top Result dark gradient/scrim/underglow layers
 * and applies a single uniform frosted card surface so Light/Frosted ink stays legible.
 */
export function buildCardShelfGlassCss(
  bgExpr: string,
  borderExpr: string,
  radiusExpr: string
): string {
  return /* css */ `
    ytmusic-card-shelf-renderer {
      --yt-spec-base-background: transparent !important;
      --yt-spec-raised-background: transparent !important;
      --yt-spec-static-overlay-background-solid: transparent !important;
      --yt-spec-static-overlay-background-heavy: transparent !important;
      --yt-spec-static-overlay-background-medium: transparent !important;
      --yt-spec-static-overlay-background-medium-light: transparent !important;
      --yt-spec-static-overlay-background-light: transparent !important;
      --yt-spec-static-overlay-text-primary: var(--sm-ink-1) !important;
      --yt-spec-static-overlay-text-secondary: var(--sm-ink-2) !important;
      --yt-spec-text-primary: var(--sm-ink-1) !important;
      --yt-spec-text-secondary: var(--sm-ink-2) !important;
      --ytmusic-text-primary: var(--sm-ink-1) !important;
      --ytmusic-overlay-text-secondary: var(--sm-ink-2) !important;
    }

    ytmusic-card-shelf-renderer ytmusic-thumbnail-overlay-renderer {
      --yt-spec-static-overlay-text-primary: #ffffff !important;
      --yt-spec-static-overlay-text-secondary: rgb(255 255 255 / 0.82) !important;
    }

    ytmusic-card-shelf-renderer .main-card-container,
    ytmusic-card-shelf-renderer .main-card-content-container,
    ytmusic-card-shelf-renderer .additional-card-content-container,
    ytmusic-card-shelf-renderer .details-container,
    ytmusic-card-shelf-renderer #contents,
    ytmusic-card-shelf-renderer .background-image-container,
    ytmusic-card-shelf-renderer .background-image,
    ytmusic-card-shelf-renderer .background-gradient,
    ytmusic-card-shelf-renderer .background-scrim,
    ytmusic-card-shelf-renderer .background-overlay,
    ytmusic-card-shelf-renderer .gradient-container,
    ytmusic-card-shelf-renderer .gradient-overlay,
    ytmusic-card-shelf-renderer .gradient,
    ytmusic-card-shelf-renderer .underglow-container,
    ytmusic-card-shelf-renderer .underglow,
    ytmusic-card-shelf-renderer .thumbnail-background,
    ytmusic-card-shelf-renderer .scrim,
    ytmusic-card-shelf-renderer [class*="gradient"],
    ytmusic-card-shelf-renderer [class*="scrim"],
    ytmusic-card-shelf-renderer [class*="underglow"],
    ytmusic-card-shelf-renderer .background-image-container *,
    ytmusic-card-shelf-renderer .gradient-container *,
    ytmusic-card-shelf-renderer .underglow-container * {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
      border: none !important;
      box-shadow: none !important;
      mask-image: none !important;
      -webkit-mask-image: none !important;
    }

    ytmusic-card-shelf-renderer .background-image-container img,
    ytmusic-card-shelf-renderer .background-image-container yt-img-shadow,
    ytmusic-card-shelf-renderer .background-image-container ytmusic-fullbleed-thumbnail-renderer,
    ytmusic-card-shelf-renderer .underglow-container img,
    ytmusic-card-shelf-renderer .underglow-container canvas,
    ytmusic-card-shelf-renderer .underglow-container .underglow,
    ytmusic-card-shelf-renderer .scrim,
    ytmusic-card-shelf-renderer .background-scrim,
    ytmusic-card-shelf-renderer .background-overlay,
    ytmusic-card-shelf-renderer .gradient-overlay,
    ytmusic-card-shelf-renderer ytmusic-fullbleed-thumbnail-renderer,
    ytmusic-card-shelf-renderer #gradient,
    ytmusic-card-shelf-renderer #scrim,
    ytmusic-card-shelf-renderer #background-image,
    ytmusic-card-shelf-renderer::before,
    ytmusic-card-shelf-renderer::after,
    ytmusic-card-shelf-renderer .card-container::before,
    ytmusic-card-shelf-renderer .card-container::after,
    ytmusic-card-shelf-renderer .card-content-container::before,
    ytmusic-card-shelf-renderer .card-content-container::after,
    ytmusic-card-shelf-renderer .main-card-container::before,
    ytmusic-card-shelf-renderer .main-card-container::after,
    ytmusic-card-shelf-renderer .additional-card-content-container::before,
    ytmusic-card-shelf-renderer .additional-card-content-container::after,
    ytmusic-card-shelf-renderer .background-image-container::before,
    ytmusic-card-shelf-renderer .background-image-container::after,
    ytmusic-card-shelf-renderer .gradient-container::before,
    ytmusic-card-shelf-renderer .gradient-container::after,
    ytmusic-card-shelf-renderer .underglow-container::before,
    ytmusic-card-shelf-renderer .underglow-container::after {
      display: none !important;
      opacity: 0 !important;
      background: transparent !important;
      background-image: none !important;
      pointer-events: none !important;
    }

    /* Unified Search Top Result Card (single clean surface — never split left/right boxes) */
    ytmusic-card-shelf-renderer .card-content-container,
    ytmusic-card-shelf-renderer .card-container {
      position: relative !important;
      border-radius: ${radiusExpr} !important;
      background: ${bgExpr} !important;
      backdrop-filter: blur(var(--sm-blur, 20px)) saturate(160%) !important;
      -webkit-backdrop-filter: blur(var(--sm-blur, 20px)) saturate(160%) !important;
      border: 1px solid ${borderExpr} !important;
      box-shadow: none !important;
      overflow: hidden !important;
    }

    /* Keep nested .card-content-container transparent and elevated above residual backdrop nodes */
    ytmusic-card-shelf-renderer .card-container .card-content-container {
      z-index: 2 !important;
      background: transparent !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
    }
  `;
}

/**
 * Structural Spicetify skin rules (rebuilt only when skin or polish settings change).
 */
export function buildSpicetifyStructuralCss(
  settings: SuperMusicSettings,
  isLight: boolean
): string {
  const skin = settings.theme.spicetifySkin;
  if (skin === 'native' || settings.theme.active === 'off') {
    return '';
  }

  const { polish } = settings;
  let extraSkinCss = '';

  if (skin === 'comfy') {
    extraSkinCss = /* css */ `
      #guide-wrapper {
        border-radius: 0 22px 22px 0 !important;
      }
      ytmusic-search-box[is-bauhaus-sidenav-enabled] .search-box.ytmusic-search-box {
        border-radius: 999px !important;
      }
    `;
  } else if (skin === 'sleek') {
    extraSkinCss = /* css */ `
      ytmusic-tabs .tab.selected.ytmusic-tabs,
      tp-yt-paper-tab.iron-selected.ytmusic-player-page {
        box-shadow: inset 0 0 0 1.5px var(--sm-sp-accent) !important;
      }
    `;
  }

  const glassBoxesCss = polish.glassPlaylistBoxes
    ? /* css */ `
      /* Spicetify Glass Cards & Boxes (lightweight borders at rest for 60fps scrolling) */
      ytmusic-two-row-item-renderer {
        padding: var(--sm-sp-card-pad) !important;
        border-radius: var(--sm-sp-card-radius) !important;
        background: var(--sm-sp-card-bg) !important;
        border: 1px solid var(--sm-sp-card-border) !important;
        transition:
          transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
          background-color 320ms cubic-bezier(0.22, 1, 0.36, 1),
          border-color 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      }

      yt-lockup-view-model .ytLockupViewModelHost {
        border-radius: var(--sm-sp-card-radius) !important;
        overflow: hidden;
        border: 1px solid var(--sm-sp-card-border) !important;
        transition:
          transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
          border-color 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
      }

      /* Playlist & Album Hero Header Boxes */
      ytmusic-responsive-header-renderer,
      ytmusic-detail-header-renderer,
      ytmusic-editable-playlist-detail-header-renderer {
        padding: 20px 24px !important;
        border-radius: calc(var(--sm-sp-card-radius) + 4px) !important;
        background: var(--sm-sp-panel-bg) !important;
        border: 1px solid var(--sm-sp-card-border) !important;
        transition: var(--sm-transition) !important;
      }

      ${buildCardShelfGlassCss(
        isLight ? 'var(--sm-bg-playerbar)' : 'var(--sm-sp-panel-bg)',
        'var(--sm-sp-card-border)',
        'calc(var(--sm-sp-card-radius) + 4px)'
      )}

      /* Playlist Tracklist Container Box */
      ytmusic-playlist-shelf-renderer > #contents,
      ytmusic-music-shelf-renderer > #contents {
        padding: 10px 12px !important;
        border-radius: calc(var(--sm-sp-card-radius) + 2px) !important;
        background: var(--sm-sp-panel-bg) !important;
        border: 1px solid var(--sm-sp-card-border) !important;
        transition: var(--sm-transition) !important;
      }

      /* Side Panel Queue & Lyrics Container Box */
      #side-panel.ytmusic-player-page {
        padding: 12px 14px !important;
        border-radius: calc(var(--sm-sp-card-radius) + 4px) !important;
        background: var(--sm-sp-panel-bg) !important;
        border: 1px solid var(--sm-sp-card-border) !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
        transition: var(--sm-transition) !important;
      }
    `
    : '';

  const hoverLiftCss = polish.hoverCardLift
    ? /* css */ `
      ytmusic-two-row-item-renderer:hover {
        background: var(--sm-sp-card-bg-hover) !important;
        border-color: var(--sm-sp-accent-border) !important;
        transform: translateY(-3px) !important;
        box-shadow: 0 12px 28px rgb(0 0 0 / ${isLight ? '0.1' : '0.32'}) !important;
      }

      yt-lockup-view-model .ytLockupViewModelHost:hover {
        border-color: var(--sm-sp-accent-border) !important;
        transform: translateY(-2px) !important;
      }
    `
    : '';

  const compactRowsCss = polish.compactTrackRows
    ? /* css */ `
      ytmusic-responsive-list-item-renderer {
        --ytmusic-responsive-list-item-height: 48px !important;
        min-height: 46px !important;
        padding-top: 3px !important;
        padding-bottom: 3px !important;
      }
      ytmusic-player-queue-item {
        padding-top: 4px !important;
        padding-bottom: 4px !important;
      }
    `
    : '';

  return /* css */ `
    /* Spicetify Rounded Artwork & Thumbnails */
    ytmusic-two-row-item-renderer .image-wrapper,
    ytmusic-two-row-item-renderer img.image,
    yt-thumbnail-view-model,
    yt-thumbnail-view-model .ytThumbnailViewModelImage,
    ytmusic-responsive-list-item-renderer ytmusic-thumbnail-renderer,
    ytmusic-player-queue-item ytmusic-thumbnail-renderer {
      border-radius: var(--sm-sp-art-radius) !important;
      overflow: hidden !important;
    }

    /* Spicetify Section Headings & Typography */
    .title.ytmusic-carousel-shelf-basic-header-renderer,
    .ytShelfHeaderLayoutTitle,
    .title.ytmusic-header-renderer,
    .title.ytmusic-responsive-header-renderer,
    .title.ytmusic-detail-header-renderer,
    .title.ytmusic-editable-playlist-detail-header-renderer {
      font-weight: 800 !important;
      letter-spacing: -0.025em !important;
    }

    /* Spicetify Segmented Tabs (clean pill indicator — generous padding & no overflowing bar) */
    tp-yt-paper-tabs.ytmusic-player-page {
      padding: 4px !important;
      border-radius: var(--sm-sp-tab-radius) !important;
      background: var(--sm-sp-card-bg) !important;
      border: 1px solid var(--sm-sp-card-border) !important;
      overflow: hidden !important;
    }

    ytmusic-tabs .tabs.ytmusic-tabs {
      display: inline-flex !important;
      align-items: center !important;
      gap: 6px !important;
      padding: 4px !important;
      border-radius: var(--sm-sp-tab-radius) !important;
      background: var(--sm-sp-card-bg) !important;
      border: 1px solid var(--sm-sp-card-border) !important;
      width: fit-content !important;
      border-bottom: 1px solid var(--sm-sp-card-border) !important;
    }

    ytmusic-tabs #tabsContainer {
      border-bottom: none !important;
    }

    tp-yt-paper-tab.ytmusic-player-page {
      border-radius: var(--sm-sp-tab-radius) !important;
      border-bottom: none !important;
      overflow: hidden !important;
      font-weight: 700 !important;
      letter-spacing: 0.01em !important;
      transition: background-color 320ms cubic-bezier(0.22, 1, 0.36, 1), color 320ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    ytmusic-tabs .tab.ytmusic-tabs {
      padding: 8px 18px !important;
      margin: 0 !important;
      height: auto !important;
      min-height: 34px !important;
      line-height: 1.2 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      border-radius: var(--sm-sp-tab-radius) !important;
      border-bottom: none !important;
      overflow: hidden !important;
      font-weight: 700 !important;
      letter-spacing: 0.02em !important;
      transition: background-color 320ms cubic-bezier(0.22, 1, 0.36, 1), color 320ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    tp-yt-paper-tab.iron-selected.ytmusic-player-page,
    ytmusic-tabs .tab.selected.ytmusic-tabs {
      background: var(--sm-sp-accent-soft) !important;
      color: var(--sm-ink-1) !important;
      border-bottom: none !important;
      box-shadow: inset 0 0 0 1px var(--sm-sp-accent-border) !important;
    }

    tp-yt-paper-tabs #selectionBar,
    tp-yt-paper-tabs .selection-bar,
    #selectionBar.tp-yt-paper-tabs {
      display: none !important;
      opacity: 0 !important;
      height: 0 !important;
      border: none !important;
    }

    /* Spicetify Sidebar Navigation & Playlist Pills */
    ytmusic-guide-entry-renderer tp-yt-paper-item.ytmusic-guide-entry-renderer {
      position: relative;
      border-radius: var(--sm-sp-row-radius) !important;
      margin: 2px 6px !important;
      transition: background-color 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    ytmusic-guide-entry-renderer[active] tp-yt-paper-item.ytmusic-guide-entry-renderer {
      background: var(--sm-sp-accent-soft) !important;
      box-shadow: inset 0 0 0 1px var(--sm-sp-accent-border) !important;
    }

    ytmusic-guide-entry-renderer[active] tp-yt-paper-item.ytmusic-guide-entry-renderer::before {
      content: '';
      position: absolute;
      left: 0;
      top: 20%;
      bottom: 20%;
      width: 3.5px;
      border-radius: 999px;
      background: var(--sm-sp-accent);
    }

    /* Spicetify Track & Queue Rows */
    ytmusic-responsive-list-item-renderer,
    ytmusic-player-queue-item {
      border-radius: var(--sm-sp-row-radius) !important;
      border-bottom-color: transparent !important;
      margin: 2px 0 !important;
      padding-left: 10px !important;
      padding-right: 10px !important;
      transition: background-color 320ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    ytmusic-responsive-list-item-renderer:hover,
    ytmusic-player-queue-item:hover {
      background: var(--sm-sp-card-bg-hover) !important;
    }

    ytmusic-player-queue-item[selected],
    ytmusic-responsive-list-item-renderer[play-button-state="playing"],
    ytmusic-responsive-list-item-renderer[play-button-state="paused"] {
      background: var(--sm-sp-accent-soft) !important;
      box-shadow:
        inset 3px 0 0 var(--sm-sp-accent),
        inset 0 0 0 1px var(--sm-sp-accent-border) !important;
    }

    ytmusic-responsive-list-item-renderer .fixed-column,
    ytmusic-player-queue-item .duration {
      font-variant-numeric: tabular-nums !important;
    }

    /* Spicetify Search Box & Mood Filter Chips */
    ytmusic-search-box[is-bauhaus-sidenav-enabled] .search-box.ytmusic-search-box {
      border-radius: var(--sm-sp-tab-radius) !important;
      background: var(--sm-sp-card-bg) !important;
      border: 1px solid var(--sm-sp-card-border) !important;
      transition: border-color 160ms ease, background-color 160ms ease !important;
    }

    ytmusic-search-box[is-bauhaus-sidenav-enabled][opened] .search-box.ytmusic-search-box,
    ytmusic-search-box[is-bauhaus-sidenav-enabled]:focus-within .search-box.ytmusic-search-box {
      border-color: var(--sm-sp-accent-border) !important;
      box-shadow: 0 0 0 3px var(--sm-sp-accent-soft) !important;
    }

    ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer {
      border-radius: var(--sm-sp-tab-radius) !important;
      font-weight: 600 !important;
      transition: background-color 150ms ease, border-color 150ms ease !important;
    }

    ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer:hover {
      border-color: var(--sm-sp-accent-border) !important;
    }

    ytmusic-play-button-renderer #play-button,
    ytmusic-play-button-renderer .content-wrapper {
      border-radius: 999px !important;
    }

    ${glassBoxesCss}
    ${hoverLiftCss}
    ${compactRowsCss}
    ${extraSkinCss}
  `;
}

export function buildSpicetifyCss(
  settings: SuperMusicSettings,
  palette: ExtractedPalette,
  isLight: boolean
): string {
  return [
    buildSpicetifyVarsCss(settings, palette, isLight),
    buildSpicetifyStructuralCss(settings, isLight),
  ]
    .filter(Boolean)
    .join('\n');
}
