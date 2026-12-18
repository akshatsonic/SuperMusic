import { describe, expect, it } from 'vitest';
import { DEFAULT_PALETTE, DEFAULT_SETTINGS } from '../../../shared/defaults';
import type { ThemeId } from '../../../shared/types';
import {
  buildPaletteVarsCss,
  buildStructuralThemeCss,
  buildThemeCss,
} from '../themeCss';

describe('buildThemeCss', () => {
  const activeThemes: Exclude<ThemeId, 'off'>[] = [
    'ambient',
    'oled',
    'dynamic',
    'frosted',
  ];

  it('uses a single continuous behind-content backdrop (z-index: -1) for all active themes without hiding Home content', () => {
    for (const active of activeThemes) {
      const settings = structuredClone(DEFAULT_SETTINGS);
      settings.theme.active = active;
      settings.theme.appearance = active === 'frosted' ? 'light' : 'dark';

      const css = buildThemeCss(settings, DEFAULT_PALETTE, 'PLAYER_BAR_ONLY');

      expect(css).toContain('z-index: -1 !important;');
      expect(css).not.toContain('z-index: 0 !important;');
      expect(css).toContain('--sm-bg-playerpage: transparent;');
      expect(css).toContain('ytmusic-section-list-renderer');
      expect(css).toContain('ytmusic-grid-carousel-shelf');
      expect(css).toContain('.background-gradient.ytmusic-browse-response');
      expect(css).not.toContain('background-image: linear-gradient(');
      // Never hide page wrapper containers with display:none
      expect(css).not.toMatch(
        /\.background-gradient\.ytmusic-browse-response[\s\S]{0,120}display:\s*none/
      );
    }
  });

  it('does not override YTM page backgrounds when theme is off', () => {
    const settings = structuredClone(DEFAULT_SETTINGS);
    settings.theme.active = 'off';
    const css = buildThemeCss(settings, DEFAULT_PALETTE, 'PLAYER_BAR_ONLY');
    expect(css).not.toContain('#sm-ambient-backdrop');
    expect(css).not.toContain('.immersive-background');
  });

  it('generates Spicetify skin rules for tabs, boxes, and playlists and respects native/adBlocker toggles', () => {
    const bloom = structuredClone(DEFAULT_SETTINGS);
    bloom.theme.spicetifySkin = 'bloom';
    bloom.polish.glassPlaylistBoxes = true;
    bloom.polish.adBlocker = true;
    const bloomCss = buildThemeCss(bloom, DEFAULT_PALETTE, 'PLAYER_BAR_ONLY');
    expect(bloomCss).toContain('--sm-sp-card-radius: 16px;');
    expect(bloomCss).toContain('ytmusic-playlist-shelf-renderer > #contents');
    expect(bloomCss).toContain('tp-yt-paper-tabs.ytmusic-player-page');
    expect(bloomCss).toContain('.ytp-ad-overlay-container');

    const sleek = structuredClone(DEFAULT_SETTINGS);
    sleek.theme.spicetifySkin = 'sleek';
    sleek.polish.compactTrackRows = true;
    sleek.polish.adBlocker = false;
    const sleekCss = buildThemeCss(sleek, DEFAULT_PALETTE, 'PLAYER_BAR_ONLY');
    expect(sleekCss).toContain('--sm-sp-card-radius: 10px;');
    expect(sleekCss).toContain('--ytmusic-responsive-list-item-height: 48px');
    expect(sleekCss).not.toContain('.ytp-ad-overlay-container');

    const native = structuredClone(DEFAULT_SETTINGS);
    native.theme.spicetifySkin = 'native';
    const nativeCss = buildThemeCss(native, DEFAULT_PALETTE, 'PLAYER_BAR_ONLY');
    expect(nativeCss).not.toContain('--sm-sp-card-radius:');
  });

  it('splits palette variables from structural CSS and avoids heavy drop-shadow / :has() bottlenecks', () => {
    const settings = structuredClone(DEFAULT_SETTINGS);
    settings.theme.active = 'ambient';
    settings.theme.spicetifySkin = 'bloom';

    const varsCss = buildPaletteVarsCss(settings, DEFAULT_PALETTE);
    const structCss = buildStructuralThemeCss(settings, 'PLAYER_PAGE_OPEN');

    expect(varsCss).toContain('--sm-player-glow-1:');
    expect(varsCss).toContain('--sm-sp-accent:');
    expect(varsCss.length).toBeLessThan(2500);

    expect(structCss).not.toContain('filter: drop-shadow(');
    expect(structCss).not.toContain(':has(');
    expect(structCss).toContain('#selectionBar.tp-yt-paper-tabs');
    expect(structCss).toMatch(/#selectionBar[\s\S]{0,120}display:\s*none\s*!important/);
    expect(structCss).toContain('ytmusic-card-shelf-renderer .card-content-container');
    expect(structCss).toContain('padding: 8px 18px !important;');
    expect(structCss).toContain('ytmusic-chip-cloud-renderer #chips::-webkit-scrollbar');
    expect(structCss).toContain('--yt-font-family:');
    expect(structCss).toContain('ytmusic-app *');
  });

  it('builds equal-height curved Video/Cover + foldable Artist Profile split and clean right menu spacing in Cinema Mode', () => {
    const settings = structuredClone(DEFAULT_SETTINGS);
    settings.polish.cinemaMode = true;
    const css = buildStructuralThemeCss(settings, 'PLAYER_PAGE_OPEN');
    expect(css).toContain('#main-panel.ytmusic-player-page');
    expect(css).toContain('#sm-cinema-artist-host');
    expect(css).toContain('#sm-cinema-artist-host[data-collapsed="true"]');
    expect(css).toContain('object-position: center center !important;');
    expect(css).toContain('border-radius: 24px !important;');
    expect(css).toContain('flex: 1 1 0 !important;');
    expect(css).toMatch(
      /#side-panel\.ytmusic-player-page[\s\S]*?box-sizing:\s*border-box\s*!important;/
    );
    expect(css).toContain('var(--ytmusic-player-bar-height, 72px) - 28px');
  });

  it('neutralizes all card-shelf dark scrims and preserves Light/Frosted card text contrast', () => {
    const settings = structuredClone(DEFAULT_SETTINGS);
    settings.theme.active = 'frosted';
    settings.theme.appearance = 'light';
    settings.theme.spicetifySkin = 'bloom';
    settings.polish.glassPlaylistBoxes = true;

    const css = buildStructuralThemeCss(settings, 'PLAYER_BAR_ONLY');

    expect(css).toContain('--yt-spec-static-overlay-background-heavy: transparent !important;');
    expect(css).toContain('ytmusic-card-shelf-renderer [class*="gradient"]');
    expect(css).toContain('ytmusic-card-shelf-renderer [class*="scrim"]');
    expect(css).toContain('ytmusic-card-shelf-renderer [class*="underglow"]');
    expect(css).toContain('ytmusic-card-shelf-renderer .card-container .card-content-container');
    expect(css).toContain('z-index: 2 !important;');
    expect(css).toContain('ytmusic-card-shelf-renderer .secondary-flex-columns yt-formatted-string');
    expect(css).toContain('ytmusic-thumbnail-overlay-renderer');
  });
});
