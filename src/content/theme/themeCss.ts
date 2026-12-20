import { oklchToCss } from '../../lib/color/oklch';
import type {
  ExtractedPalette,
  PlayerUiState,
  SuperMusicSettings,
} from '../../shared/types';
import {
  buildCardShelfGlassCss,
  buildSpicetifyStructuralCss,
  buildSpicetifyVarsCss,
} from './spicetifyCss';

function resolveIsLight(settings: SuperMusicSettings): boolean {
  if (settings.theme.active === 'oled') return false;
  if (settings.theme.active === 'frosted') return true;
  if (settings.theme.appearance === 'light') return true;
  if (settings.theme.appearance === 'dark') return false;
  return !window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Generates ONLY the lightweight CSS custom properties that change with the
 * active track / video-frame palette, avoiding full stylesheet re-parsing.
 */
export function buildPaletteVarsCss(
  settings: SuperMusicSettings,
  palette: ExtractedPalette
): string {
  const { theme } = settings;
  if (theme.active === 'off') {
    return /* css */ `
      :root {
        --sm-dominant: #e2e8f0;
        --sm-vibrant: #e2e8f0;
        --sm-accent: #e2e8f0;
        --sm-accent-ink: #09090d;
        --sm-accent-soft: rgb(226 232 240 / 0.16);
        --sm-accent-border: rgb(226 232 240 / 0.36);
        --sm-accent-glow: rgb(226 232 240 / 0.24);
        --sm-ink-1: #f8fafc;
        --sm-ink-2: rgb(241 245 249 / 0.78);
        --sm-ink-3: rgb(226 232 240 / 0.58);
        --sm-ink-inverse: #09090d;
        --sm-icon-1: #f8fafc;
        --sm-icon-2: rgb(248 250 252 / 0.84);
        --sm-pill-bg: rgb(255 255 255 / 0.1);
        --sm-pill-hover: rgb(255 255 255 / 0.2);
        --sm-pill-selected-bg: #ffffff;
        --sm-pill-selected-ink: #09090d;
        --sm-hover-bg: rgb(255 255 255 / 0.08);
        --sm-border-subtle: rgb(255 255 255 / 0.12);
        --sm-divider: rgb(255 255 255 / 0.1);
        --sm-surface-1: #18181b;
        --sm-surface-2: #242429;
      }
    `;
  }
  const isLight = resolveIsLight(settings);

  const vib = Math.max(0.2, Math.min(1.6, theme.vibrancy));
  const bri = Math.max(0.6, Math.min(1.4, theme.brightness));
  const blurPx = Math.max(0, Math.min(18, theme.glassBlur));
  const isMono = palette.vibrant.c < 0.03;

  const domC = isMono ? 0.012 : Math.min(0.26, palette.dominant.c * vib);
  const accC = isMono ? 0.015 : Math.min(0.28, palette.vibrant.c * vib);
  const glow1C = isMono ? 0.015 : Math.min(0.28, palette.glow1.c * vib);
  const glow2C = isMono ? 0.014 : Math.min(0.26, palette.glow2.c * vib);
  const hue = palette.vibrant.h;

  const domCss = oklchToCss(
    Math.min(0.75, palette.dominant.l * bri),
    domC,
    palette.dominant.h
  );
  // Single canonical accent token for the entire UI (YTM chrome, overlays, Stage, Cinema, Stats, Settings)
  const accCss = oklchToCss(isLight ? 0.5 : 0.74, accC, hue);
  const accInk = isLight ? '#ffffff' : '#09090d';
  const accSoft = oklchToCss(
    isLight ? 0.86 : 0.34,
    accC * 0.68,
    hue,
    isLight ? 0.36 : 0.28
  );
  const accBorder = oklchToCss(
    isLight ? 0.56 : 0.76,
    accC * 0.82,
    hue,
    isLight ? 0.36 : 0.42
  );
  const accGlow = oklchToCss(
    isLight ? 0.6 : 0.66,
    accC,
    hue,
    isLight ? 0.22 : 0.32
  );
  const glow1Css = oklchToCss(0.56, glow1C, palette.glow1.h, 0.5);
  const glow2Css = oklchToCss(0.54, glow2C, palette.glow2.h, 0.42);
  const playerGlow1 = oklchToCss(
    0.6,
    Math.min(0.3, glow1C * 1.1),
    palette.glow1.h,
    0.34
  );
  const playerGlow2 = oklchToCss(
    0.54,
    Math.min(0.26, domC * 1.05),
    palette.dominant.h,
    0.22
  );
  const queueSelectedBg = accSoft;

  const polarityTokens = isLight
    ? /* css */ `
      --sm-ink-1: #0f172a;
      --sm-ink-2: #334155;
      --sm-ink-3: #64748b;
      --sm-ink-inverse: #ffffff;
      --sm-icon-1: #0f172a;
      --sm-icon-2: #334155;
      --sm-pill-bg: rgb(15 23 42 / 0.08);
      --sm-pill-hover: rgb(15 23 42 / 0.16);
      --sm-pill-selected-bg: #0f172a;
      --sm-pill-selected-ink: #ffffff;
      --sm-hover-bg: rgb(15 23 42 / 0.07);
      --sm-border-subtle: rgb(15 23 42 / 0.12);
      --sm-divider: rgb(15 23 42 / 0.1);
      --sm-progress-track: rgb(15 23 42 / 0.12);
      --sm-progress-buf: rgb(15 23 42 / 0.22);
      --sm-progress-active: ${accCss};
    `
    : /* css */ `
      --sm-ink-1: #f8fafc;
      --sm-ink-2: rgb(241 245 249 / 0.78);
      --sm-ink-3: rgb(226 232 240 / 0.58);
      --sm-ink-inverse: #09090d;
      --sm-icon-1: #f8fafc;
      --sm-icon-2: rgb(248 250 252 / 0.84);
      --sm-pill-bg: rgb(255 255 255 / 0.1);
      --sm-pill-hover: rgb(255 255 255 / 0.2);
      --sm-pill-selected-bg: #ffffff;
      --sm-pill-selected-ink: #09090d;
      --sm-hover-bg: rgb(255 255 255 / 0.08);
      --sm-border-subtle: rgb(255 255 255 / 0.12);
      --sm-divider: rgb(255 255 255 / 0.1);
      --sm-progress-track: rgb(255 255 255 / 0.12);
      --sm-progress-buf: rgb(255 255 255 / 0.24);
      --sm-progress-active: ${accCss};
    `;

  let surfaceVars = '';
  if (theme.active === 'oled') {
    surfaceVars = /* css */ `
      --sm-bg-body: #000000;
      --sm-bg-nav: rgb(0 0 0 / 0.62);
      --sm-bg-sidebar: rgb(0 0 0 / 0.68);
      --sm-bg-playerpage: transparent;
      --sm-bg-playerbar: rgb(8 8 12 / 0.78);
      --sm-surface-1: #0e0e12;
      --sm-surface-2: #16161c;
    `;
  } else if (theme.active === 'frosted' || isLight) {
    const tintL = 0.94;
    const tintC = Math.min(0.055, domC * 0.28);
    surfaceVars = /* css */ `
      --sm-bg-body: ${oklchToCss(tintL, tintC, palette.dominant.h)};
      --sm-bg-nav: ${oklchToCss(0.96, tintC * 0.8, palette.dominant.h, 0.66)};
      --sm-bg-sidebar: ${oklchToCss(0.95, tintC * 0.75, palette.dominant.h, 0.7)};
      --sm-bg-playerpage: transparent;
      --sm-bg-playerbar: ${oklchToCss(0.97, tintC * 0.75, palette.dominant.h, 0.74)};
      --sm-surface-1: #ffffff;
      --sm-surface-2: ${oklchToCss(0.92, tintC * 0.6, palette.dominant.h)};
    `;
  } else if (theme.active === 'dynamic') {
    const baseL = Math.min(0.26, Math.max(0.11, 0.155 * bri));
    const navL = Math.min(0.3, baseL + 0.03);
    const barL = Math.min(0.32, baseL + 0.045);
    surfaceVars = /* css */ `
      --sm-bg-body: ${oklchToCss(baseL, domC * 0.55, palette.dominant.h)};
      --sm-bg-nav: ${oklchToCss(navL, domC * 0.6, palette.dominant.h, 0.66)};
      --sm-bg-sidebar: ${oklchToCss(baseL + 0.015, domC * 0.55, palette.dominant.h, 0.7)};
      --sm-bg-playerpage: transparent;
      --sm-bg-playerbar: ${oklchToCss(barL, domC * 0.62, palette.dominant.h, 0.74)};
      --sm-surface-1: ${oklchToCss(barL + 0.04, domC * 0.52, palette.dominant.h)};
      --sm-surface-2: ${oklchToCss(barL + 0.08, domC * 0.48, palette.dominant.h)};
    `;
  } else {
    const bodyL = Math.min(0.2, Math.max(0.09, 0.12 * bri));
    surfaceVars = /* css */ `
      --sm-bg-body: ${oklchToCss(bodyL, domC * 0.35, palette.dominant.h)};
      --sm-bg-nav: ${oklchToCss(bodyL + 0.02, domC * 0.35, palette.dominant.h, 0.62)};
      --sm-bg-sidebar: ${oklchToCss(bodyL + 0.01, domC * 0.32, palette.dominant.h, 0.68)};
      --sm-bg-playerpage: transparent;
      --sm-bg-playerbar: ${oklchToCss(bodyL + 0.05, domC * 0.45, palette.dominant.h, 0.72)};
      --sm-surface-1: ${oklchToCss(bodyL + 0.08, domC * 0.42, palette.dominant.h)};
      --sm-surface-2: ${oklchToCss(bodyL + 0.13, domC * 0.38, palette.dominant.h)};
    `;
  }

  return /* css */ `
    :root {
      ${surfaceVars}
      ${polarityTokens}
      --sm-dominant: ${domCss};
      --sm-accent: ${accCss};
      --sm-vibrant: ${accCss};
      --sm-accent-ink: ${accInk};
      --sm-accent-soft: ${accSoft};
      --sm-accent-border: ${accBorder};
      --sm-accent-glow: ${accGlow};
      --sm-glow-1: ${glow1Css};
      --sm-glow-2: ${glow2Css};
      --sm-player-glow-1: ${playerGlow1};
      --sm-player-glow-2: ${playerGlow2};
      --sm-queue-selected-bg: ${queueSelectedBg};
      --sm-blur: ${blurPx}px;
    }
    ${buildSpicetifyVarsCss(settings, palette, isLight)}
  `;
}

/**
 * Generates structural theme, Spicetify, layout, font, and cosmetic rules.
 * Independent of `palette` so live track/video color updates never trigger a
 * full stylesheet re-parse.
 */
export function buildStructuralThemeCss(
  settings: SuperMusicSettings,
  playerUiState: PlayerUiState
): string {
  const { theme, polish } = settings;
  const isOff = theme.active === 'off';
  const isLight = resolveIsLight(settings);
  const hasAnimatedBackdrop = !isOff;

  const lightLogoCss =
    !isOff && (theme.active === 'frosted' || isLight)
      ? /* css */ `
        ytmusic-nav-bar .yt-simple-endpoint picture,
        ytmusic-nav-bar img.ytmusic-logo,
        ytmusic-nav-bar img.logo {
          filter: invert(1) hue-rotate(180deg) contrast(1.1);
        }
      `
      : '';

  const coreThemeRules = isOff
    ? ''
    : /* css */ `
    :root {
      --sm-transition: background 320ms cubic-bezier(0.22, 1, 0.36, 1),
                       background-color 320ms cubic-bezier(0.22, 1, 0.36, 1),
                       border-color 320ms cubic-bezier(0.22, 1, 0.36, 1),
                       color 320ms cubic-bezier(0.22, 1, 0.36, 1),
                       box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1);

      --yt-spec-base-background: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --ytmusic-color-black4: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --ytmusic-brand-background-solid: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --ytmusic-general-background-a: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --ytmusic-general-background-b: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --ytmusic-general-background-c: var(--sm-surface-1) !important;
      --ytmusic-search-background: var(--sm-surface-1) !important;
      --ytmusic-search-border: var(--sm-border-subtle) !important;
      --ytmusic-divider: var(--sm-divider) !important;
      --yt-spec-10-percent-layer: var(--sm-divider) !important;
      --yt-spec-menu-background: var(--sm-surface-1) !important;
      --yt-spec-raised-background: var(--sm-surface-1) !important;
      --yt-spec-brand-background-solid: var(--sm-surface-1) !important;
      --yt-spec-brand-background-primary: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-ink-inverse)'} !important;
      --yt-spec-general-background-a: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --yt-spec-general-background-b: ${hasAnimatedBackdrop ? 'transparent' : 'var(--sm-bg-body)'} !important;
      --ytmusic-player-bar-background: var(--sm-bg-playerbar) !important;
      --ytmusic-text-primary: var(--sm-ink-1) !important;
      --ytmusic-overlay-text-secondary: var(--sm-ink-2) !important;
      --yt-spec-text-primary: var(--sm-ink-1) !important;
      --yt-spec-text-secondary: var(--sm-ink-2) !important;
      --yt-spec-text-primary-inverse: var(--sm-ink-inverse) !important;
      --yt-spec-static-overlay-text-primary: var(--sm-ink-1) !important;
      --yt-spec-static-overlay-text-secondary: var(--sm-ink-2) !important;
      --ytmusic-menu-item-hover-background-color: var(--sm-hover-bg) !important;
      --yt-spec-mono-filled-hover: var(--sm-icon-1) !important;
      --yt-spec-mono-tonal-hover: var(--sm-pill-hover) !important;
      --yt-spec-icon-inactive: var(--sm-icon-2) !important;
      --yt-spec-icon-active-other: var(--sm-icon-1) !important;
      --ytmusic-guide-entry-background-color: var(--sm-hover-bg) !important;
      --iron-icon-fill-color: var(--sm-icon-2);
    }

    ${
      hasAnimatedBackdrop
        ? `
      html {
        background: var(--sm-bg-body) !important;
      }
      #sm-ambient-backdrop {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        z-index: -1 !important;
        pointer-events: none !important;
        display: block !important;
        opacity: 1 !important;
      }
      ytmusic-popup-container {
        z-index: 2200;
      }
      ytmusic-browse-response > .immersive-background ytmusic-fullbleed-thumbnail-renderer,
      ytmusic-browse-response > .immersive-background ytmusic-fullbleed-thumbnail-renderer img {
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      ytmusic-browse-response::before,
      ytmusic-browse-response::after,
      ytmusic-section-list-renderer::before,
      ytmusic-section-list-renderer::after {
        background: transparent !important;
        background-image: none !important;
      }
      body,
      ytmusic-app,
      ytmusic-app-layout,
      ytmusic-app-layout > #background,
      #background.ytmusic-browse-response,
      ytmusic-browse-response .immersive-background,
      ytmusic-browse-response[has-background] > .immersive-background,
      ytmusic-browse-response .background-gradient,
      .background-gradient.ytmusic-browse-response,
      #layout,
      #content.ytmusic-app,
      #content,
      #page-manager,
      ytmusic-browse-response,
      #browse-page,
      #contents.ytmusic-browse-response,
      #header.ytmusic-browse-response,
      ytmusic-two-column-browse-results-renderer,
      #primary.ytmusic-two-column-browse-results-renderer,
      #secondary.ytmusic-two-column-browse-results-renderer,
      ytmusic-single-column-browse-results-renderer,
      ytmusic-tabbed-search-results-renderer,
      ytmusic-section-list-renderer,
      #contents.ytmusic-section-list-renderer,
      #header.ytmusic-section-list-renderer,
      ytmusic-item-section-renderer,
      ytmusic-item-section-renderer.stuck #header.ytmusic-item-section-renderer,
      ytmusic-grid-carousel-shelf,
      .ytmusicGridCarouselShelfHost,
      .ytmusicGridCarouselShelfHeader,
      .ytmusicGridCarouselShelfContents,
      .ytmusicGridCarouselShelfPage,
      yt-section-header-view-model,
      yt-shelf-header-layout,
      yt-container-layout,
      yt-grid-layout,
      .ytGridLayoutContainer,
      .ytGridLayoutRow,
      ytmusic-carousel-shelf-renderer,
      .ytmusic-shelf.ytmusic-carousel-shelf-renderer,
      #header-group.ytmusic-carousel-shelf-renderer,
      ytmusic-carousel,
      ul#items.ytmusic-carousel,
      ytmusic-carousel-shelf-basic-header-renderer,
      ytmusic-immersive-carousel-shelf-renderer,
      ytmusic-music-shelf-renderer,
      ytmusic-playlist-shelf-renderer,
      ytmusic-grid-renderer,
      ytmusic-shelf-renderer,
      ytmusic-card-shelf-renderer,
      ytmusic-tastebuilder-shelf-renderer,
      ytmusic-chip-cloud-renderer,
      ytmusic-header-renderer,
      ytmusic-responsive-header-renderer,
      ytmusic-detail-header-renderer,
      ytmusic-editable-playlist-detail-header-renderer,
      ytmusic-player-page,
      #player-page,
      #main-panel.ytmusic-player-page,
      #side-panel.ytmusic-player-page {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        color: var(--sm-ink-1) !important;
      }
    `
        : `
      html, body {
        background: var(--sm-bg-body) !important;
        color: var(--sm-ink-1) !important;
        transition: var(--sm-transition) !important;
      }
    `
    }

    /* Navigation & Sidebar — keep backdrop-filter ONLY on background slabs so Polymer drawers never clip */
    #nav-bar-background {
      background: var(--sm-bg-nav) !important;
      backdrop-filter: blur(var(--sm-blur)) saturate(170%) !important;
      -webkit-backdrop-filter: blur(var(--sm-blur)) saturate(170%) !important;
      border-bottom: 1px solid var(--sm-border-subtle) !important;
      transition: var(--sm-transition) !important;
    }

    #guide-wrapper,
    #mini-guide-background {
      background: var(--sm-bg-sidebar) !important;
      border-right: 1px solid var(--sm-border-subtle) !important;
      transition: var(--sm-transition) !important;
    }

    #mini-guide-background {
      backdrop-filter: blur(var(--sm-blur)) saturate(165%) !important;
      -webkit-backdrop-filter: blur(var(--sm-blur)) saturate(165%) !important;
    }

    #player-page {
      background: var(--sm-bg-playerpage) !important;
      transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1), var(--sm-transition) !important;
    }

    #player-bar-background {
      background: var(--sm-bg-playerbar) !important;
      backdrop-filter: blur(var(--sm-blur)) saturate(175%) !important;
      -webkit-backdrop-filter: blur(var(--sm-blur)) saturate(175%) !important;
      border-top: 1px solid var(--sm-border-subtle) !important;
      transition: var(--sm-transition) !important;
    }

    ytmusic-player-bar {
      background: var(--sm-bg-playerbar) !important;
      transition: var(--sm-transition) !important;
    }

    /* Menus, Search, & Dialogs */
    tp-yt-paper-listbox,
    tp-yt-paper-dialog,
    ytmusic-playlist-form,
    tp-yt-paper-toast,
    ytmusic-search-suggestions-section,
    #suggestion-list,
    ytd-multi-page-menu-renderer {
      background: var(--sm-surface-1) !important;
      color: var(--sm-ink-1) !important;
      border: 1px solid var(--sm-border-subtle) !important;
      border-radius: 14px !important;
    }

    ytmusic-search-box[is-bauhaus-sidenav-enabled]:not([opened]):not([has-query]) .search-box.ytmusic-search-box {
      background: var(--sm-pill-bg) !important;
      border: 1px solid var(--sm-border-subtle) !important;
    }

    ytmusic-search-box input.ytmusic-search-box,
    ytmusic-search-box input.ytmusic-search-box::placeholder {
      color: var(--sm-ink-1) !important;
    }

    ytmusic-tabs.stuck {
      background: var(--sm-bg-nav) !important;
      backdrop-filter: blur(var(--sm-blur)) !important;
      border-bottom: 1px solid var(--sm-divider) !important;
    }

    /* Complete Text & Link Polarity */
    .title,
    .song-title,
    .text,
    .description,
    ytmusic-card-shelf-renderer .title *,
    ytmusic-card-shelf-renderer yt-formatted-string.title,
    ytmusic-card-shelf-renderer yt-formatted-string.title a,
    ytmusic-card-shelf-renderer ytmusic-responsive-list-item-renderer .title,
    ytmusic-card-shelf-renderer ytmusic-responsive-list-item-renderer .title yt-formatted-string,
    ytmusic-responsive-list-item-renderer .title yt-formatted-string,
    ytmusic-responsive-list-item-renderer .title a,
    yt-lockup-metadata-view-model .yt-lockup-metadata-view-model__title,
    yt-lockup-metadata-view-model .yt-lockup-metadata-view-model__title *,
    ytmusic-pivot-bar-item-renderer.iron-selected yt-formatted-string,
    ytmusic-pivot-bar-item-renderer yt-formatted-string:hover,
    tp-yt-paper-tab.iron-selected.ytmusic-player-page,
    ytmusic-tabs.iron-selected .tab.ytmusic-tabs,
    .tab.selected.ytmusic-tabs,
    button.ytmusic-sort-filter-button-renderer {
      color: var(--sm-ink-1) !important;
      --yt-endpoint-color: var(--sm-ink-1) !important;
      --yt-endpoint-hover-color: var(--sm-ink-1) !important;
      --yt-endpoint-visited-color: var(--sm-ink-1) !important;
    }

    .subtitle,
    .byline,
    .duration,
    .strapline,
    .time-info.ytmusic-player-bar,
    ytmusic-card-shelf-renderer .subtitle *,
    ytmusic-card-shelf-renderer .secondary-flex-columns yt-formatted-string,
    ytmusic-card-shelf-renderer .secondary-flex-columns a,
    ytmusic-card-shelf-renderer .secondary-flex-columns span,
    ytmusic-responsive-list-item-renderer .secondary-flex-columns yt-formatted-string,
    ytmusic-responsive-list-item-renderer .fixed-column,
    yt-lockup-metadata-view-model .yt-content-metadata-view-model__metadata-text,
    yt-lockup-metadata-view-model .yt-content-metadata-view-model__metadata-text *,
    ytmusic-pivot-bar-item-renderer yt-formatted-string,
    tp-yt-paper-tab.ytmusic-player-page,
    .tab.ytmusic-tabs {
      color: var(--sm-ink-2) !important;
      --yt-endpoint-color: var(--sm-ink-2) !important;
      --yt-endpoint-hover-color: var(--sm-ink-1) !important;
      --yt-endpoint-visited-color: var(--sm-ink-2) !important;
    }

    /* Keep static dark thumbnail overlays (duration pills & hover play icons) white */
    ytmusic-thumbnail-overlay-renderer,
    yt-thumbnail-overlay-badge-view-model,
    .ytThumbnailOverlayBadgeViewModelHost {
      --yt-spec-static-overlay-text-primary: #ffffff !important;
      --yt-spec-static-overlay-text-secondary: rgb(255 255 255 / 0.82) !important;
      color: #ffffff !important;
    }

    /* Complete Icon, Button, Pill & Chip Polarity */
    ytmusic-nav-bar yt-icon,
    #menu-button.ytmusic-nav-bar,
    .search-icon #icon,
    #mini-guide yt-icon,
    tp-yt-app-drawer yt-icon,
    tp-yt-app-drawer .yt-icon-container.yt-icon,
    .left-controls-buttons tp-yt-iron-icon,
    .middle-controls-buttons tp-yt-iron-icon,
    .right-controls-buttons tp-yt-iron-icon,
    .toggle-player-page-button #icon,
    tp-yt-paper-listbox .icon,
    yt-icon.ytd-compact-link-renderer,
    yt-icon.ytmusic-navigation-button-renderer,
    ytmusic-player-bar yt-icon-button,
    ytmusic-player-bar ytmusic-like-button-renderer button,
    ytmusic-player-bar ytmusic-menu-renderer button,
    ytmusic-player-bar yt-icon,
    ytmusic-player-bar yt-icon svg,
    button.yt-icon-button {
      color: var(--sm-icon-1) !important;
      fill: var(--sm-icon-2) !important;
      --iron-icon-fill-color: var(--sm-icon-2) !important;
    }

    ytmusic-chip-cloud-chip-renderer[enable-bauhaus-style] a.ytmusic-chip-cloud-chip-renderer,
    ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer,
    tp-yt-paper-icon-button.ytmusic-carousel-shelf-renderer,
    button.ytmusic-sort-filter-button-renderer,
    button.ytmusic-navigation-button-renderer,
    .yt-spec-button-shape-next--mono.yt-spec-button-shape-next--tonal,
    .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextTonal,
    ytmusic-guide-renderer .ytSpecButtonShapeNextTonal,
    ytmusic-guide-renderer .yt-spec-button-shape-next--tonal {
      background-color: var(--sm-pill-bg) !important;
      border: 1px solid var(--sm-border-subtle) !important;
      color: var(--sm-ink-1) !important;
    }

    ytmusic-chip-cloud-chip-renderer[enable-bauhaus-style] a.ytmusic-chip-cloud-chip-renderer:hover,
    ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer:hover,
    tp-yt-paper-icon-button.ytmusic-carousel-shelf-renderer:hover,
    button.ytmusic-sort-filter-button-renderer:hover,
    button.ytmusic-navigation-button-renderer:hover,
    .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextTonal:hover {
      background-color: var(--sm-pill-hover) !important;
    }

    ytmusic-chip-cloud-chip-renderer[is-selected] a.ytmusic-chip-cloud-chip-renderer,
    .yt-spec-button-shape-next--mono.yt-spec-button-shape-next--filled,
    .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextFilled {
      background-color: var(--sm-pill-selected-bg) !important;
      color: var(--sm-pill-selected-ink) !important;
    }

    ytmusic-chip-cloud-chip-renderer[is-selected] a.ytmusic-chip-cloud-chip-renderer .text,
    .yt-spec-button-shape-next--filled,
    .ytSpecButtonShapeNextFilled,
    .yt-spec-button-shape-next--filled .yt-spec-button-shape-next__button-text-content,
    .yt-spec-button-shape-next--filled yt-icon,
    .yt-spec-button-shape-next--filled .yt-spec-button-shape-next__icon,
    .yt-spec-button-shape-next--filled svg,
    .yt-spec-button-shape-next--filled path,
    .ytSpecButtonShapeNextFilled .ytSpecButtonShapeNextButtonTextContent,
    .ytSpecButtonShapeNextFilled .ytSpecButtonShapeNextIcon,
    .ytSpecButtonShapeNextFilled .ytSpecIconShapeHost,
    .ytSpecButtonShapeNextFilled svg,
    .ytSpecButtonShapeNextFilled path {
      color: var(--sm-pill-selected-ink) !important;
      fill: var(--sm-pill-selected-ink) !important;
      --iron-icon-fill-color: var(--sm-pill-selected-ink) !important;
      --ytmusic-play-button-icon-color: var(--sm-pill-selected-ink) !important;
    }

    /* Thumbnail hover overlays always sit on dark scrims -> keep play icon crisp white */
    ytmusic-item-thumbnail-overlay-renderer ytmusic-play-button-renderer,
    ytmusic-item-thumbnail-overlay-renderer ytmusic-play-button-renderer *,
    ytmusic-item-thumbnail-overlay-renderer ytmusic-play-button-renderer svg,
    ytmusic-item-thumbnail-overlay-renderer ytmusic-play-button-renderer path,
    ytmusic-thumbnail-overlay-renderer ytmusic-play-button-renderer,
    ytmusic-thumbnail-overlay-renderer ytmusic-play-button-renderer *,
    ytmusic-thumbnail-overlay-renderer ytmusic-play-button-renderer svg,
    ytmusic-thumbnail-overlay-renderer ytmusic-play-button-renderer path,
    ytmusic-two-row-item-renderer ytmusic-play-button-renderer,
    ytmusic-two-row-item-renderer ytmusic-play-button-renderer *,
    ytmusic-two-row-item-renderer ytmusic-play-button-renderer svg,
    ytmusic-two-row-item-renderer ytmusic-play-button-renderer path,
    ytmusic-responsive-list-item-renderer ytmusic-play-button-renderer,
    ytmusic-responsive-list-item-renderer ytmusic-play-button-renderer *,
    ytmusic-responsive-list-item-renderer ytmusic-play-button-renderer svg,
    ytmusic-responsive-list-item-renderer ytmusic-play-button-renderer path,
    ytmusic-player-queue-item ytmusic-play-button-renderer,
    ytmusic-player-queue-item ytmusic-play-button-renderer *,
    ytmusic-player-queue-item ytmusic-play-button-renderer svg,
    ytmusic-player-queue-item ytmusic-play-button-renderer path,
    yt-thumbnail-view-model ytmusic-play-button-renderer,
    yt-thumbnail-view-model ytmusic-play-button-renderer *,
    yt-thumbnail-view-model ytmusic-play-button-renderer svg,
    yt-thumbnail-view-model ytmusic-play-button-renderer path,
    thumbnail-hover-overlay-view-model,
    thumbnail-hover-overlay-view-model *,
    thumbnail-hover-overlay-view-model svg,
    thumbnail-hover-overlay-view-model path {
      color: #ffffff !important;
      fill: #ffffff !important;
      --iron-icon-fill-color: #ffffff !important;
      --ytmusic-play-button-icon-color: #ffffff !important;
    }

    /* Prevent horizontal scrollbars inside YTM left guide sidebar */
    ytmusic-guide-renderer,
    ytmusic-guide-renderer #sections,
    ytmusic-guide-section-renderer,
    ytmusic-guide-section-renderer #items {
      overflow-x: hidden !important;
      scrollbar-width: none !important;
    }

    .yt-spec-button-shape-next--mono.yt-spec-button-shape-next--outline,
    .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextOutline {
      color: var(--sm-ink-1) !important;
      border-color: var(--sm-border-subtle) !important;
    }

    .yt-spec-button-shape-next--mono.yt-spec-button-shape-next--text,
    .ytSpecButtonShapeNextMono.ytSpecButtonShapeNextText {
      color: var(--sm-ink-1) !important;
    }

    /* AV Toggle (Song / Video switch) */
    .av-toggle.ytmusic-av-toggle,
    .song-button.ytmusic-av-toggle,
    .video-button.ytmusic-av-toggle {
      background-color: var(--sm-surface-1) !important;
      color: var(--sm-ink-1) !important;
    }
    ytmusic-av-toggle[playback-mode="ATV_PREFERRED"] .song-button.ytmusic-av-toggle,
    ytmusic-av-toggle[playback-mode="OMV_PREFERRED"] .video-button.ytmusic-av-toggle {
      background: var(--sm-surface-2) !important;
    }

    /* Sidebar entries & dividers */
    #divider.ytmusic-guide-section-renderer,
    ytmusic-player-queue-item {
      border-color: var(--sm-divider) !important;
    }

    tp-yt-paper-item.ytmusic-guide-entry-renderer:hover,
    ytmusic-guide-entry-renderer[active] tp-yt-paper-item.ytmusic-guide-entry-renderer,
    ytmusic-responsive-list-item-renderer:hover {
      background-color: var(--sm-hover-bg) !important;
      border-radius: 10px !important;
    }

    /* Elevated rounded artwork & GPU-friendly Ambilight player stage (clip-path keeps video corners crisp on beat) */
    ytmusic-player {
      border-radius: 18px !important;
      overflow: hidden !important;
      clip-path: inset(0 round 18px) !important;
      ${theme.beatReactive ? 'scale: var(--sm-page-art-scale, 1);' : ''}
      box-shadow:
        0 20px 52px rgb(0 0 0 / 0.42),
        0 0 var(--sm-page-art-glow-spread, 56px) var(--sm-player-glow-1, var(--sm-glow-1)),
        0 0 calc(var(--sm-page-art-glow-spread, 56px) * 1.55) var(--sm-player-glow-2, var(--sm-glow-2)) !important;
      transition:
        border-radius 300ms ease,
        box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    ytmusic-player[player-ui-state="FULLSCREEN"] {
      border-radius: 0 !important;
      clip-path: none !important;
      scale: 1 !important;
    }

    #song-image,
    #song-image img,
    #song-video,
    #song-video .html5-video-player {
      border-radius: 18px !important;
      overflow: hidden !important;
    }

    #song-image img {
      object-fit: contain !important;
      max-width: 100% !important;
      max-height: 100% !important;
    }

    /* Progress & volume sliders */
    #progress-bar.ytmusic-player-bar,
    #progress-bar.ytmusic-player-controls {
      --paper-slider-active-color: var(--sm-progress-active) !important;
      --paper-slider-knob-color: var(--sm-progress-active) !important;
      --paper-slider-knob-start-color: var(--sm-progress-active) !important;
      --paper-slider-knob-start-border-color: var(--sm-progress-active) !important;
      --paper-slider-secondary-color: var(--sm-progress-buf) !important;
      --paper-slider-container-color: var(--sm-progress-track) !important;
    }

    .volume-slider.ytmusic-player-bar,
    .expand-volume-slider.ytmusic-player-bar {
      --paper-slider-active-color: var(--sm-icon-1) !important;
      --paper-slider-knob-color: var(--sm-icon-1) !important;
      --paper-slider-knob-start-color: var(--sm-icon-1) !important;
      --paper-slider-knob-start-border-color: var(--sm-icon-1) !important;
    }

    /* Hide ugly horizontal scrollbar under mood/search filter chip rows */
    ytmusic-chip-cloud-renderer #chips,
    ytmusic-chip-cloud-renderer .scroller {
      scrollbar-width: none !important;
    }
    ytmusic-chip-cloud-renderer #chips::-webkit-scrollbar,
    ytmusic-chip-cloud-renderer .scroller::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    /* Prevent dark-scrim contrast collisions on Search Top Result cards in Light/Frosted themes */
    ${buildCardShelfGlassCss(
      'var(--sm-bg-playerbar)',
      'var(--sm-border-subtle)',
      '18px'
    )}

    /* Subtle scrollbars */
    ::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    ::-webkit-scrollbar-thumb {
      background-color: var(--sm-pill-hover) !important;
      border-radius: 999px;
    }
    ::-webkit-scrollbar-track {
      background: transparent !important;
    }

    ytmusic-two-row-item-renderer .image-wrapper,
    ytmusic-two-row-item-renderer img.image,
    ytmusic-responsive-list-item-renderer ytmusic-thumbnail-renderer {
      border-radius: 10px !important;
      overflow: hidden;
    }

    ytmusic-responsive-list-item-renderer {
      border-radius: 10px !important;
      transition: background-color 180ms ease;
    }

    ytmusic-player-queue-item[selected] {
      background: var(--sm-queue-selected-bg, var(--sm-hover-bg)) !important;
      border-radius: 10px !important;
    }
  `;

  const floatingBarCss =
    !isOff && polish.floatingPlayerBar && playerUiState !== 'FULLSCREEN'
      ? /* css */ `
    @media (min-width: 720px) {
      ytmusic-app-layout:not([player-fullscreened_]) > [slot="player-bar"] {
        left: 14px !important;
        right: 14px !important;
        bottom: 12px !important;
        width: calc(100% - 28px) !important;
        border-radius: 18px !important;
        border: 1px solid var(--sm-border-subtle) !important;
        box-shadow: 0 18px 42px rgb(0 0 0 / 0.38) !important;
        overflow: visible !important;
      }

      ytmusic-app-layout:not([player-fullscreened_]) #player-bar-background {
        left: 14px !important;
        right: 14px !important;
        bottom: 12px !important;
        width: calc(100% - 28px) !important;
        border-radius: 18px !important;
      }

      ytmusic-app-layout:not([player-fullscreened_]) ytmusic-player-bar {
        border-radius: 18px !important;
      }

      ytmusic-app-layout:not([player-fullscreened_]) ytmusic-player-bar #progress-bar.ytmusic-player-bar {
        left: 22px !important;
        right: 22px !important;
        width: auto !important;
        max-width: calc(100% - 44px) !important;
        margin: 0 !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }

      ytmusic-app-layout:not([player-fullscreened_]) ytmusic-player-bar #progress-bar.ytmusic-player-bar #progressContainer.tp-yt-paper-slider,
      ytmusic-app-layout:not([player-fullscreened_]) ytmusic-player-bar #progress-bar.ytmusic-player-bar #sliderContainer.tp-yt-paper-slider,
      ytmusic-app-layout:not([player-fullscreened_]) ytmusic-player-bar #progress-bar.ytmusic-player-bar #sliderBar.tp-yt-paper-slider {
        margin: 0 !important;
        border-radius: 999px !important;
      }

      ${
        !polish.cinemaMode && playerUiState === 'PLAYER_PAGE_OPEN'
          ? `
      ytmusic-app-layout:not([player-fullscreened_]) #player-page {
        padding-bottom: 16px !important;
        box-sizing: border-box !important;
      }
      `
          : ''
      }
    }
  `
      : '';

  const lyricsCss = polish.enhancedLyrics
    ? /* css */ `
    .description.ytmusic-description-shelf-renderer {
      font-size: ${polish.lyricsFontSize}px !important;
      line-height: 1.65 !important;
      font-weight: 600 !important;
      letter-spacing: -0.01em !important;
      max-width: 62ch;
    }

    ytmusic-lyrics-renderer .lyrics-line,
    ytmusic-synced-lyrics-renderer .lyrics-line {
      font-size: ${polish.lyricsFontSize + 2}px !important;
      line-height: 1.55 !important;
      font-weight: 600 !important;
      transition: transform 220ms ease, opacity 220ms ease, color 220ms ease !important;
    }
  `
    : '';

  const declutterCss = /* css */ `
    ${polish.hideCast ? 'ytmusic-cast-button { display: none !important; }' : ''}
    ${polish.hideDislike ? '#button-shape-dislike { display: none !important; }' : ''}
    ${polish.hideLike ? '#button-shape-like { display: none !important; }' : ''}
    ${
      polish.adBlocker
        ? `
      ytd-ad-slot-renderer,
      ytmusic-ad-slot-renderer,
      ytmusic-promoted-video-renderer,
      ytd-promoted-sparkles-web-renderer,
      ytmusic-statement-banner-renderer,
      .ytp-ad-overlay-container,
      .ytp-ad-image-overlay,
      .ytp-ad-text-overlay,
      .ytp-ad-player-overlay-flyout-cta,
      .ytp-featured-product,
      .ytp-suggested-action {
        display: none !important;
      }
    `
        : ''
    }
    ${
      polish.hideUpgradePrompts || polish.adBlocker
        ? `
      ytmusic-mealbar-promo-renderer,
      ytmusic-pivot-bar-item-renderer[tab-id="SPunlimited"] {
        display: none !important;
      }
    `
        : ''
    }
  `;

  const cinemaCss =
    polish.cinemaMode && playerUiState === 'PLAYER_PAGE_OPEN'
      ? /* css */ `
    ytmusic-app-layout {
      --ytmusic-guide-width: 0px !important;
      --ytmusic-nav-bar-height: 0px !important;
    }

    #nav-bar-background,
    ytmusic-nav-bar,
    #guide-wrapper,
    #mini-guide-background,
    ytmusic-guide-renderer,
    tp-yt-app-drawer#guide {
      display: none !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    ytmusic-player-page,
    #player-page {
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      margin-left: 0 !important;
      padding: 0 !important;
      box-sizing: border-box !important;
      width: 100vw !important;
      max-width: 100vw !important;
      height: calc(100vh - ${polish.floatingPlayerBar ? 'var(--ytmusic-player-bar-height, 72px) - 28px' : 'var(--ytmusic-player-bar-height, 72px) - 8px'}) !important;
    }

    ytmusic-player-page .content.ytmusic-player-page {
      padding: 16px 18px 18px !important;
      gap: 16px !important;
      max-width: 100% !important;
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      box-sizing: border-box !important;
      align-items: stretch !important;
      justify-content: space-between !important;
    }

    /* Left 3/4 Studio Split: Full-edge Video/Cover + Foldable Artist Page with identical 24px corners and zero black shadow */
    #main-panel.ytmusic-player-page {
      position: relative !important;
      flex: 1 1 74% !important;
      width: 74% !important;
      max-width: none !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: stretch !important;
      justify-content: center !important;
      gap: 0 !important;
      overflow: hidden !important;
    }

    #main-panel.ytmusic-player-page .av.ytmusic-player-page,
    #main-panel.ytmusic-player-page ytmusic-av-toggle {
      display: none !important;
    }

    #player.ytmusic-player-page,
    ytmusic-player#player.ytmusic-player-page {
      position: relative !important;
      flex: 1 1 0 !important;
      min-height: 0 !important;
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: 100% !important;
      max-height: none !important;
      height: auto !important;
      margin: 0 !important;
      border-radius: 24px !important;
      overflow: hidden !important;
      clip-path: inset(0 round 24px) !important;
      border: 1px solid var(--sm-border-subtle) !important;
      background: rgb(8 8 14 / 0.72) !important;
      box-shadow: none !important;
      transform: none !important;
      will-change: auto !important;
    }

    #player.ytmusic-player-page #song-video,
    #player.ytmusic-player-page #song-image,
    #player.ytmusic-player-page #player-api,
    #player.ytmusic-player-page .html5-video-player,
    #player.ytmusic-player-page .html5-video-container {
      width: 100% !important;
      height: 100% !important;
      max-width: 100% !important;
      max-height: 100% !important;
      border-radius: 24px !important;
      overflow: hidden !important;
      clip-path: inset(0 round 24px) !important;
    }

    #player.ytmusic-player-page video.video-stream {
      width: 100% !important;
      height: 100% !important;
      left: 0 !important;
      top: 0 !important;
      object-fit: contain !important;
      object-position: center center !important;
      border-radius: 24px !important;
      clip-path: inset(0 round 24px) !important;
    }

    #player.ytmusic-player-page #song-image img {
      width: 100% !important;
      height: 100% !important;
      object-fit: contain !important;
      border-radius: 24px !important;
    }

    #sm-cinema-artist-host {
      position: relative !important;
      z-index: 30 !important;
      flex: 0 0 auto !important;
      box-sizing: border-box !important;
      height: calc(50% + 8px) !important;
      min-height: 0 !important;
      width: 100% !important;
      padding-top: 16px !important;
      border-radius: 24px !important;
      overflow: visible !important;
      display: block !important;
      box-shadow: none !important;
      transition:
        height 420ms cubic-bezier(0.22, 1, 0.36, 1),
        padding-top 420ms cubic-bezier(0.22, 1, 0.36, 1) !important;
    }

    #sm-cinema-artist-host[data-collapsed="true"] {
      height: calc(0% + 0px) !important;
      padding-top: 0px !important;
      pointer-events: none !important;
    }

    /* Keep right-side Up Next / Lyrics menu intact (~1/4 of screen) */
    #side-panel.ytmusic-player-page {
      flex: 0 0 26% !important;
      width: 26% !important;
      min-width: 310px !important;
      max-width: 440px !important;
      height: 100% !important;
      margin: 0 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      border-radius: 24px !important;
    }
  `
      : '';

  const modernFontCss = polish.modernFont
    ? /* css */ `
    :root {
      --yt-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      --yt-font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      --ytmusic-font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      --ytd-font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      --yt-spec-font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      --paper-font-common-base_-_font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
      --paper-font-display4_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-display3_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-display2_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-display1_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-headline_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-title_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-subhead_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-body2_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-body1_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-caption_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
      --paper-font-button_-_font-family: 'Plus Jakarta Sans', sans-serif !important;
    }

    html,
    body,
    ytmusic-app,
    ytmusic-app *,
    ytmusic-popup-container,
    ytmusic-popup-container *,
    tp-yt-paper-dialog,
    tp-yt-paper-dialog *,
    tp-yt-paper-toast,
    tp-yt-paper-toast *,
    tp-yt-iron-dropdown,
    tp-yt-iron-dropdown *,
    yt-formatted-string,
    .yt-core-attributed-string,
    .yt-spec-button-shape-next,
    .yt-spec-button-shape-next__button-text-content,
    .ytSpecButtonShapeNextButtonTextContent,
    .title,
    .subtitle,
    .byline,
    .strapline,
    .description,
    .song-title,
    .text,
    .time-info,
    .duration,
    tp-yt-paper-tab,
    tp-yt-paper-item,
    ytmusic-player-bar,
    ytmusic-nav-bar,
    #mini-guide,
    #mini-guide *,
    ytmusic-guide-renderer,
    ytmusic-guide-entry-renderer,
    ytmusic-guide-entry-renderer *,
    ytmusic-chip-cloud-chip-renderer,
    ytmusic-search-box,
    input.ytmusic-search-box,
    ytmusic-browse-response button,
    ytmusic-browse-response a,
    ytmusic-player-page {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      -webkit-font-smoothing: antialiased;
      text-rendering: optimizeLegibility;
    }

    .title.ytmusic-carousel-shelf-basic-header-renderer,
    .title.ytmusic-header-renderer,
    .title.ytmusic-immersive-header-renderer,
    .title.ytmusic-responsive-header-renderer,
    .song-title.ytmusic-player-page {
      letter-spacing: -0.02em !important;
    }
  `
    : '';

  const spicetifyCss = buildSpicetifyStructuralCss(settings, isLight);

  return [
    lightLogoCss,
    coreThemeRules,
    spicetifyCss,
    floatingBarCss,
    lyricsCss,
    declutterCss,
    cinemaCss,
    modernFontCss,
  ].join('\n');
}

export function buildThemeCss(
  settings: SuperMusicSettings,
  palette: ExtractedPalette,
  playerUiState: PlayerUiState
): string {
  return [
    buildPaletteVarsCss(settings, palette),
    buildStructuralThemeCss(settings, playerUiState),
  ]
    .filter(Boolean)
    .join('\n');
}
