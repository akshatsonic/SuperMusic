import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, EQ_PRESETS, mergeSettings } from '../defaults';

describe('mergeSettings', () => {
  it('merges partial theme, polish, and stage updates without clobbering sibling keys', () => {
    const merged = mergeSettings(DEFAULT_SETTINGS, {
      theme: { active: 'oled', glassBlur: 32 },
      polish: { cinemaMode: true },
      stage: { lyricFontSize: 34 },
    });

    expect(merged.theme.active).toBe('oled');
    expect(merged.theme.glassBlur).toBe(32);
    expect(merged.theme.ambientMotion).toBe(DEFAULT_SETTINGS.theme.ambientMotion);
    expect(merged.theme.beatReactive).toBe(true);
    expect(merged.theme.beatIntensity).toBe(1.2);
    expect(merged.polish.cinemaMode).toBe(true);
    expect(merged.polish.cinemaArtistCollapsed).toBe(false);
    expect(merged.polish.hiResArtwork).toBe(DEFAULT_SETTINGS.polish.hiResArtwork);
    expect(merged.stage.lyricFontSize).toBe(34);
    expect(merged.stage.mediaView).toBe('cover');
    expect(merged.stage.backgroundMode).toBe('beat-heat');
    expect(merged.stage.lyricFont).toBe('jakarta');
    expect(merged.stage.lyricOffsetSec).toBe(0);
    expect(merged.stage.autoHideControls).toBe(DEFAULT_SETTINGS.stage.autoHideControls);
    expect(merged.utilities.onboardingCompleted).toBe(false);
    expect(merged.utilities.keybinds.enabled).toBe(true);
    expect(merged.utilities.keybinds.shortcuts.toggleDrawer).toEqual({
      code: 'KeyM',
      shift: true,
    });
  });

  it('migrates legacy 5-band EQ arrays cleanly to 10-band default arrays', () => {
    const merged = mergeSettings(DEFAULT_SETTINGS, {
      audio: {
        eqEnabled: true,
        // @ts-expect-error testing legacy 5-band array migration
        bands: [1, 2, 3, 4, 5],
      },
    });

    expect(merged.audio.eqEnabled).toBe(true);
    expect(merged.audio.bands).toHaveLength(10);
    expect(merged.audio.bands).toEqual(DEFAULT_SETTINGS.audio.bands);
    expect(EQ_PRESETS['bass-boost']).toHaveLength(10);
  });
});
