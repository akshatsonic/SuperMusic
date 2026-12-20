import type {
  DeepPartial,
  EqPresetId,
  ExtractedPalette,
  KeybindSettings,
  ListeningStats,
  NowPlayingState,
  PerformanceProfileId,
  PolishSettings,
  StageSettings,
  SuperMusicSettings,
  TenBandArray,
  ThemeSettings,
  VibeModeId,
  VisualizerSettings,
} from './types';

export const DEFAULT_KEYBINDS: KeybindSettings = {
  enabled: true,
  shortcuts: {
    toggleDrawer: { code: 'KeyM', shift: true },
    toggleStage: { code: 'KeyF', shift: true },
    toggleCinema: { code: 'KeyC', shift: true },
    toggleVisualizer: { code: 'KeyV', shift: true },
    togglePip: { code: 'KeyI', shift: true },
    toggleCommandPalette: { code: 'KeyK', shift: true },
    toggleHelp: { code: 'KeyH', shift: true },
  },
};

export const EQ_BAND_FREQUENCIES = [
  32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000,
] as const;

export const EQ_BAND_LABELS = [
  '32',
  '64',
  '125',
  '250',
  '500',
  '1k',
  '2k',
  '4k',
  '8k',
  '16k',
] as const;

export const EQ_PRESETS: Record<Exclude<EqPresetId, 'custom'>, TenBandArray> = {
  flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'bass-boost': [6.5, 5.5, 4, 2, 0, 0, 0.5, 1.5, 2, 2.5],
  vocal: [-2.5, -2, -1, 0, 2.5, 4, 4.5, 3.5, 2, 1],
  'late-night': [3.5, 2.5, 1.5, 0.5, -1, -1, 1, 2, 3, 2.5],
  electronic: [5.5, 4.5, 2.5, 0, -1.5, 0, 2, 3.5, 4.5, 5],
  acoustic: [3, 2, 1.5, 0.5, 0.5, 1, 2, 2.5, 3, 2.5],
};

export const VIBE_PRESETS: Record<
  VibeModeId,
  {
    label: string;
    desc: string;
    playbackRate: number;
    preservesPitch: boolean;
    pitchSemitones: number;
    reverbMix: number;
    stereoWidth: number;
  }
> = {
  normal: {
    label: 'Normal',
    desc: 'Pure studio output',
    playbackRate: 1.0,
    preservesPitch: true,
    pitchSemitones: 0,
    reverbMix: 0,
    stereoWidth: 1.0,
  },
  'slowed-reverb': {
    label: 'Slowed + Reverb',
    desc: '0.85x pitch-dropped lush hall',
    playbackRate: 0.85,
    preservesPitch: false,
    pitchSemitones: 0,
    reverbMix: 0.42,
    stereoWidth: 1.35,
  },
  nightcore: {
    label: 'Nightcore',
    desc: '1.22x high-energy pitch shift',
    playbackRate: 1.22,
    preservesPitch: false,
    pitchSemitones: 0,
    reverbMix: 0.08,
    stereoWidth: 1.15,
  },
  'concert-hall': {
    label: 'Concert Hall',
    desc: 'Wide arena acoustics',
    playbackRate: 1.0,
    preservesPitch: true,
    pitchSemitones: 0,
    reverbMix: 0.36,
    stereoWidth: 1.5,
  },
  studio: {
    label: 'Studio Wide',
    desc: 'Crisp stereo separation',
    playbackRate: 1.0,
    preservesPitch: true,
    pitchSemitones: 0,
    reverbMix: 0.04,
    stereoWidth: 1.15,
  },
};

export const DEFAULT_SETTINGS: SuperMusicSettings = {
  theme: {
    active: 'ambient',
    spicetifySkin: 'bloom',
    appearance: 'dark',
    vibrancy: 1.0,
    brightness: 1.0,
    glassBlur: 24,
    ambientMotion: true,
    liveVideoColors: false,
    beatReactive: true,
    beatIntensity: 1.2,
    targetFps: 30,
    customCssEnabled: false,
    customCss: '',
  },
  visualizer: {
    enabled: false,
    active: 'ambient-pulse',
    sensitivity: 1.15,
    opacity: 0.72,
    reactToBeat: true,
  },
  audio: {
    eqEnabled: false,
    preset: 'flat',
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    normalize: false,
    vibeMode: 'normal',
    playbackRate: 1.0,
    preservesPitch: true,
    pitchSemitones: 0,
    reverbMix: 0,
    stereoWidth: 1.0,
    fadeEnabled: true,
    fadeDurationSec: 3.5,
    mashupCrossfade: true,
  },
  polish: {
    modernFont: true,
    hiResArtwork: true,
    floatingPlayerBar: true,
    hyperIsland: true,
    glassPlaylistBoxes: true,
    hoverCardLift: true,
    compactTrackRows: false,
    adBlocker: true,
    enhancedLyrics: true,
    lyricsFontSize: 22,
    hideCast: false,
    hideDislike: false,
    hideLike: false,
    hideUpgradePrompts: true,
    cinemaMode: false,
    cinemaMediaView: 'video',
    cinemaArtistCollapsed: false,
    playlistTools: true,
    playlistFolders: true,
    trueShuffle: false,
  },
  stage: {
    mediaView: 'cover',
    backgroundMode: 'beat-heat',
    beatReactivity: 1.25,
    heatSensitivity: 1.2,
    backgroundDim: 0.36,
    lyricFont: 'jakarta',
    lyricFontSize: 32,
    lyricAlign: 'left',
    lyricSpacing: 'normal',
    lyricOffsetSec: 0,
    lyricGlow: true,
    blurInactiveLyrics: true,
    layout: 'split',
    artworkStyle: 'glass',
    artworkBeatBounce: true,
    showVisualizerInStage: true,
    showBeatRings: true,
    showParticles: true,
    autoCenterWithoutLyrics: true,
    autoHideControls: true,
  },
  utilities: {
    desktopNotifications: false,
    onboardingCompleted: false,
    language: 'auto',
    reviewPrompt: {
      dismissedOrRated: false,
      snoozeUntil: null,
      installedAt: 0,
    },
    sleepTimer: {
      active: false,
      mode: 'minutes',
      endsAt: null,
      fadeOut: true,
    },
    keybinds: structuredClone(DEFAULT_KEYBINDS),
  },
};

export const DEFAULT_PALETTE: ExtractedPalette = {
  dominant: { l: 0.28, c: 0.01, h: 260, hex: '#27272a' },
  vibrant: { l: 0.84, c: 0.01, h: 260, hex: '#e4e4e7' },
  accent: { l: 0.78, c: 0.012, h: 260, hex: '#d4d4d8' },
  deep: { l: 0.16, c: 0.008, h: 260, hex: '#141418' },
  glow1: { l: 0.42, c: 0.012, h: 260, hex: '#52525b' },
  glow2: { l: 0.34, c: 0.01, h: 260, hex: '#3f3f46' },
  swatches: [
    { l: 0.84, c: 0.01, h: 260, hex: '#e4e4e7' },
    { l: 0.72, c: 0.01, h: 260, hex: '#a1a1aa' },
    { l: 0.56, c: 0.012, h: 260, hex: '#71717a' },
    { l: 0.42, c: 0.012, h: 260, hex: '#52525b' },
    { l: 0.28, c: 0.01, h: 260, hex: '#27272a' },
    { l: 0.16, c: 0.008, h: 260, hex: '#141418' },
  ],
  sourceUrl: '',
};

export const DEFAULT_NOW_PLAYING: NowPlayingState = {
  title: 'Ready for Music',
  artist: 'Open YouTube Music to start',
  album: '',
  artworkUrl: '',
  hiResArtworkUrl: '',
  isPlaying: false,
  isLiked: false,
  currentTime: 0,
  duration: 0,
  videoId: null,
  updatedAt: 0,
};

export interface PerformanceProfileSpec {
  id: PerformanceProfileId;
  label: string;
  desc: string;
  summary: string;
  theme: Partial<ThemeSettings>;
  visualizer: Partial<VisualizerSettings>;
  polish: Partial<PolishSettings>;
  stage: Partial<StageSettings>;
}

export const PERFORMANCE_PROFILES: Record<
  PerformanceProfileId,
  PerformanceProfileSpec
> = {
  low: {
    id: 'low',
    label: 'Low',
    desc: 'Low-End PC / Battery',
    summary: 'No blur, static backdrop, minimal effects',
    theme: {
      ambientMotion: false,
      glassBlur: 0,
      liveVideoColors: false,
      beatReactive: false,
      beatIntensity: 0.7,
      targetFps: 15,
      spicetifySkin: 'native',
    },
    visualizer: {
      enabled: false,
    },
    polish: {
      glassPlaylistBoxes: false,
      hoverCardLift: false,
      hiResArtwork: false,
    },
    stage: {
      backgroundMode: 'oled-void',
      artworkBeatBounce: false,
      showBeatRings: false,
      showParticles: false,
      showVisualizerInStage: false,
      lyricGlow: false,
      blurInactiveLyrics: false,
    },
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    desc: 'Balanced / Everyday',
    summary: 'Smooth glass, cover-locked colors, light FX',
    theme: {
      ambientMotion: true,
      glassBlur: 12,
      liveVideoColors: false,
      beatReactive: true,
      beatIntensity: 1.0,
      targetFps: 30,
      spicetifySkin: 'bloom',
    },
    visualizer: {
      enabled: false,
    },
    polish: {
      glassPlaylistBoxes: true,
      hoverCardLift: true,
      hiResArtwork: true,
    },
    stage: {
      backgroundMode: 'album-blur',
      artworkBeatBounce: true,
      showBeatRings: false,
      showParticles: true,
      showVisualizerInStage: true,
      lyricGlow: true,
      blurInactiveLyrics: true,
    },
  },
  high: {
    id: 'high',
    label: 'High',
    desc: 'High-End PC / Max',
    summary: 'Max blur, live video colors, full beat & FX',
    theme: {
      ambientMotion: true,
      glassBlur: 24,
      liveVideoColors: true,
      beatReactive: true,
      beatIntensity: 1.35,
      targetFps: 60,
      spicetifySkin: 'bloom',
    },
    visualizer: {
      enabled: true,
    },
    polish: {
      glassPlaylistBoxes: true,
      hoverCardLift: true,
      hiResArtwork: true,
    },
    stage: {
      backgroundMode: 'beat-heat',
      beatReactivity: 1.4,
      heatSensitivity: 1.35,
      artworkBeatBounce: true,
      showBeatRings: true,
      showParticles: true,
      showVisualizerInStage: true,
      lyricGlow: true,
      blurInactiveLyrics: true,
    },
  },
};

export function detectPerformanceProfile(
  settings: SuperMusicSettings
): PerformanceProfileId | 'custom' {
  for (const id of ['low', 'medium', 'high'] as const) {
    const p = PERFORMANCE_PROFILES[id];
    const themeMatch =
      settings.theme.ambientMotion === p.theme.ambientMotion &&
      settings.theme.glassBlur === p.theme.glassBlur &&
      settings.theme.liveVideoColors === p.theme.liveVideoColors &&
      settings.theme.beatReactive === p.theme.beatReactive &&
      settings.theme.targetFps === p.theme.targetFps &&
      settings.theme.spicetifySkin === p.theme.spicetifySkin;
    const polishMatch =
      settings.polish.glassPlaylistBoxes === p.polish.glassPlaylistBoxes &&
      settings.polish.hoverCardLift === p.polish.hoverCardLift &&
      settings.polish.hiResArtwork === p.polish.hiResArtwork;
    const vizMatch = settings.visualizer.enabled === p.visualizer.enabled;
    const stageMatch =
      settings.stage.backgroundMode === p.stage.backgroundMode &&
      settings.stage.showBeatRings === p.stage.showBeatRings &&
      settings.stage.showParticles === p.stage.showParticles &&
      settings.stage.artworkBeatBounce === p.stage.artworkBeatBounce;
    if (themeMatch && polishMatch && vizMatch && stageMatch) return id;
  }
  return 'custom';
}

export const DEFAULT_STATS: ListeningStats = {
  totalSeconds: 0,
  totalPlays: 0,
  tracks: {},
  artists: {},
  dailySeconds: {},
  history: [],
};

/**
 * Safely deep-merges partial persisted settings onto DEFAULT_SETTINGS,
 * migrating legacy 5-band EQ arrays cleanly to 10-band arrays.
 */
export function mergeSettings(
  base: SuperMusicSettings,
  partial: DeepPartial<SuperMusicSettings> | undefined | null
): SuperMusicSettings {
  if (!partial) return structuredClone(base);

  const rawBands = partial.audio?.bands;
  const validBands: TenBandArray =
    Array.isArray(rawBands) && rawBands.length === 10
      ? (rawBands.map((v) => Number(v) || 0) as TenBandArray)
      : [...base.audio.bands];

  return {
    theme: {
      ...base.theme,
      ...(partial.theme ?? {}),
    },
    visualizer: {
      ...base.visualizer,
      ...(partial.visualizer ?? {}),
    },
    audio: {
      ...base.audio,
      ...(partial.audio ?? {}),
      bands: validBands,
    },
    polish: {
      ...base.polish,
      ...(partial.polish ?? {}),
    },
    stage: {
      ...base.stage,
      ...(partial.stage ?? {}),
    },
    utilities: {
      ...base.utilities,
      ...(partial.utilities ?? {}),
      reviewPrompt: {
        ...base.utilities.reviewPrompt,
        ...(partial.utilities?.reviewPrompt ?? {}),
      },
      sleepTimer: {
        ...base.utilities.sleepTimer,
        ...(partial.utilities?.sleepTimer ?? {}),
      },
      keybinds: {
        enabled:
          partial.utilities?.keybinds?.enabled ?? base.utilities.keybinds.enabled,
        shortcuts: {
          ...base.utilities.keybinds.shortcuts,
          ...((partial.utilities?.keybinds?.shortcuts as KeybindSettings['shortcuts']) ??
            {}),
        },
      },
    },
  };
}
