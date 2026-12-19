import type {
  DeepPartial,
  EqPresetId,
  ExtractedPalette,
  KeybindSettings,
  ListeningStats,
  NowPlayingState,
  SuperMusicSettings,
  TenBandArray,
  VibeModeId,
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
    reverbMix: number;
    stereoWidth: number;
  }
> = {
  normal: {
    label: 'Normal',
    desc: 'Pure studio output',
    playbackRate: 1.0,
    preservesPitch: true,
    reverbMix: 0,
    stereoWidth: 1.0,
  },
  'slowed-reverb': {
    label: 'Slowed + Reverb',
    desc: '0.85x pitch-dropped lush hall',
    playbackRate: 0.85,
    preservesPitch: false,
    reverbMix: 0.42,
    stereoWidth: 1.35,
  },
  nightcore: {
    label: 'Nightcore',
    desc: '1.22x high-energy pitch shift',
    playbackRate: 1.22,
    preservesPitch: false,
    reverbMix: 0.08,
    stereoWidth: 1.15,
  },
  'concert-hall': {
    label: 'Concert Hall',
    desc: 'Wide arena acoustics',
    playbackRate: 1.0,
    preservesPitch: true,
    reverbMix: 0.36,
    stereoWidth: 1.5,
  },
  studio: {
    label: 'Studio Wide',
    desc: 'Crisp stereo separation',
    playbackRate: 1.0,
    preservesPitch: true,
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
    liveVideoColors: true,
    beatReactive: true,
    beatIntensity: 1.2,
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
    lastfm: {
      enabled: false,
      apiKey: '',
      apiSecret: '',
      sessionKey: '',
      username: '',
    },
  },
};

export const DEFAULT_PALETTE: ExtractedPalette = {
  dominant: { l: 0.48, c: 0.16, h: 272, hex: '#5b4ce6' },
  vibrant: { l: 0.62, c: 0.22, h: 295, hex: '#a855f7' },
  accent: { l: 0.68, c: 0.2, h: 340, hex: '#ec4899' },
  deep: { l: 0.22, c: 0.08, h: 268, hex: '#191432' },
  glow1: { l: 0.56, c: 0.2, h: 265, hex: '#6366f1' },
  glow2: { l: 0.6, c: 0.21, h: 328, hex: '#db2777' },
  swatches: [
    { l: 0.48, c: 0.16, h: 272, hex: '#5b4ce6' },
    { l: 0.62, c: 0.22, h: 295, hex: '#a855f7' },
    { l: 0.68, c: 0.2, h: 340, hex: '#ec4899' },
    { l: 0.56, c: 0.2, h: 265, hex: '#6366f1' },
    { l: 0.36, c: 0.12, h: 255, hex: '#2e2b6b' },
    { l: 0.22, c: 0.08, h: 268, hex: '#191432' },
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
      lastfm: {
        ...base.utilities.lastfm,
        ...(partial.utilities?.lastfm ?? {}),
      },
    },
  };
}
