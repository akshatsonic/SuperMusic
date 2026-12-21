export type ThemeId = 'ambient' | 'oled' | 'dynamic' | 'frosted' | 'off';

export type SpicetifySkinId =
  | 'bloom'
  | 'comfy'
  | 'sleek'
  | 'catppuccin'
  | 'native';

export type AppearanceMode = 'dark' | 'light' | 'system';

export type PerformanceProfileId = 'low' | 'medium' | 'high';

export type VisualizerId =
  | 'ambient-pulse'
  | 'spectrum-bars'
  | 'silk-wave'
  | 'orbital-rings';

export type EqPresetId =
  | 'flat'
  | 'bass-boost'
  | 'vocal'
  | 'late-night'
  | 'electronic'
  | 'acoustic'
  | 'custom';

export type VibeModeId =
  | 'normal'
  | 'slowed-reverb'
  | 'nightcore'
  | 'concert-hall'
  | 'studio';

export type TenBandArray = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export type PlayerUiState =
  | 'INACTIVE'
  | 'PLAYER_BAR_ONLY'
  | 'MINIPLAYER'
  | 'PLAYER_PAGE_OPEN'
  | 'FULLSCREEN';

export interface OklchColor {
  /** Perceptual lightness in [0, 1] */
  l: number;
  /** Chroma in [0, 0.4] */
  c: number;
  /** Hue in degrees [0, 360) */
  h: number;
  /** Hex representation for compatibility */
  hex: string;
}

export interface ExtractedPalette {
  dominant: OklchColor;
  vibrant: OklchColor;
  accent: OklchColor;
  deep: OklchColor;
  glow1: OklchColor;
  glow2: OklchColor;
  swatches: OklchColor[];
  sourceUrl: string;
}

export interface NowPlayingState {
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  hiResArtworkUrl: string;
  isPlaying: boolean;
  isLiked: boolean;
  currentTime: number;
  duration: number;
  videoId: string | null;
  updatedAt: number;
}

export interface SleepTimerState {
  active: boolean;
  mode: 'minutes' | 'end-of-track';
  endsAt: number | null;
  fadeOut: boolean;
}

export interface ThemeSettings {
  active: ThemeId;
  spicetifySkin: SpicetifySkinId;
  appearance: AppearanceMode;
  vibrancy: number;
  brightness: number;
  glassBlur: number;
  ambientMotion: boolean;
  liveVideoColors: boolean;
  beatReactive: boolean;
  beatIntensity: number;
  targetFps: number;
  customCssEnabled: boolean;
  customCss: string;
}

export interface VisualizerSettings {
  enabled: boolean;
  active: VisualizerId;
  sensitivity: number;
  opacity: number;
  reactToBeat: boolean;
}

export interface AudioSettings {
  eqEnabled: boolean;
  preset: EqPresetId;
  bands: TenBandArray;
  normalize: boolean;
  vibeMode: VibeModeId;
  playbackRate: number;
  preservesPitch: boolean;
  pitchSemitones: number;
  reverbMix: number;
  stereoWidth: number;
  fadeEnabled: boolean;
  fadeDurationSec: number;
  mashupCrossfade: boolean;
}

export interface PolishSettings {
  modernFont: boolean;
  hiResArtwork: boolean;
  floatingPlayerBar: boolean;
  hyperIsland: boolean;
  glassPlaylistBoxes: boolean;
  hoverCardLift: boolean;
  compactTrackRows: boolean;
  adBlocker: boolean;
  enhancedLyrics: boolean;
  lyricsFontSize: number;
  hideCast: boolean;
  hideDislike: boolean;
  hideLike: boolean;
  hideUpgradePrompts: boolean;
  cinemaMode: boolean;
  cinemaMediaView: 'video' | 'cover';
  cinemaArtistCollapsed: boolean;
  playlistTools: boolean;
  playlistFolders: boolean;
  trueShuffle: boolean;
}

export type StageBackgroundMode =
  | 'beat-heat'
  | 'aurora-pulse'
  | 'vinyl-ember'
  | 'album-blur'
  | 'oled-void';

export type LyricFontId =
  | 'jakarta'
  | 'grotesk'
  | 'playfair'
  | 'mono'
  | 'system';

export type StageLayoutMode = 'split' | 'flipped' | 'centered';

export type StageArtworkStyle = 'glass' | 'vinyl' | 'minimal';

export interface StageSettings {
  mediaView: 'cover' | 'video';
  backgroundMode: StageBackgroundMode;
  beatReactivity: number;
  heatSensitivity: number;
  backgroundDim: number;
  lyricFont: LyricFontId;
  lyricFontSize: number;
  lyricAlign: 'left' | 'center';
  lyricSpacing: 'compact' | 'normal' | 'airy';
  lyricOffsetSec: number;
  lyricGlow: boolean;
  blurInactiveLyrics: boolean;
  layout: StageLayoutMode;
  artworkStyle: StageArtworkStyle;
  artworkBeatBounce: boolean;
  showVisualizerInStage: boolean;
  showBeatRings: boolean;
  showParticles: boolean;
  autoCenterWithoutLyrics: boolean;
  autoHideControls: boolean;
}

export type KeybindActionId =
  | 'toggleDrawer'
  | 'toggleStage'
  | 'toggleCinema'
  | 'toggleVisualizer'
  | 'togglePip'
  | 'toggleCommandPalette'
  | 'toggleHelp';

export interface KeyCombo {
  code: string;
  shift?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
}

export interface KeybindSettings {
  enabled: boolean;
  shortcuts: Record<KeybindActionId, KeyCombo | null>;
}

export type LanguageSetting =
  | 'auto'
  | 'en'
  | 'ar'
  | 'tr'
  | 'es'
  | 'fr'
  | 'de'
  | 'pt_BR'
  | 'ru'
  | 'ja'
  | 'ko'
  | 'zh_CN'
  | 'zh_TW'
  | 'hi'
  | 'id'
  | 'it'
  | 'pl'
  | 'vi'
  | 'uk'
  | 'nl'
  | 'th'
  | 'fa'
  | 'he';

export interface ReviewPromptState {
  dismissedOrRated: boolean;
  snoozeUntil: number | null;
  installedAt: number;
}

export interface PlaylistFolder {
  id: string;
  name: string;
  color: string;
  collapsed: boolean;
  playlistIds: string[];
}

export interface UtilitiesSettings {
  desktopNotifications: boolean;
  sleepTimer: SleepTimerState;
  onboardingCompleted: boolean;
  language: LanguageSetting;
  reviewPrompt: ReviewPromptState;
  keybinds: KeybindSettings;
}

export interface SuperMusicSettings {
  theme: ThemeSettings;
  visualizer: VisualizerSettings;
  audio: AudioSettings;
  polish: PolishSettings;
  stage: StageSettings;
  utilities: UtilitiesSettings;
}

export interface LyricsWord {
  timeSec: number;
  endSec: number;
  text: string;
  /** True when this syllable connects directly to the next token without a space */
  joinNext?: boolean;
}

export interface LyricsLine {
  timeSec: number | null;
  endSec?: number | null;
  text: string;
  words?: LyricsWord[];
}

export interface LyricsData {
  trackKey: string;
  synced: boolean;
  lines: LyricsLine[];
  source: 'lrcred' | 'lrclib' | 'ytm' | 'none';
  fetchedAt: number;
}

export interface QueueItem {
  index: number;
  title: string;
  artist: string;
  duration: string;
  artworkUrl: string;
  isPlaying: boolean;
}

export interface TrackStat {
  title: string;
  artist: string;
  artworkUrl: string;
  videoId?: string | null;
  plays: number;
  seconds: number;
  lastPlayedAt: number;
}

export interface ArtistStat {
  artist: string;
  plays: number;
  seconds: number;
}

export interface HistoryEntry {
  title: string;
  artist: string;
  artworkUrl: string;
  videoId: string | null;
  playedAt: number;
  seconds: number;
}

export interface ListeningStats {
  totalSeconds: number;
  totalPlays: number;
  tracks: Record<string, TrackStat>;
  artists: Record<string, ArtistStat>;
  dailySeconds: Record<string, number>;
  history?: HistoryEntry[];
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Array<infer _U>
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

export type PlayerCommand =
  | 'playpause'
  | 'next'
  | 'previous'
  | 'rewind'
  | 'forward'
  | 'like'
  | 'seek'
  | 'volume'
  | 'shuffle'
  | 'repeat';

export type RuntimeMessage =
  | { type: 'OPEN_STAGE' }
  | { type: 'OPEN_SETTINGS_PAGE' }
  | { type: 'OPEN_STATS_PAGE' }
  | { type: 'OPEN_WELCOME_PAGE' }
  | { type: 'START_TOUR' }
  | { type: 'FOCUS_YTM_TAB' }
  | { type: 'SYNC_ISLAND_META'; nowPlaying: NowPlayingState }
  | { type: 'CHECK_ISLAND_SESSION' }
  | { type: 'FETCH_IMAGE_DATA_URL'; url: string }
  | {
      type: 'FETCH_LYRICS';
      title: string;
      artist: string;
      album: string;
      duration: number;
    }
  | {
      type: 'NOTIFY_TRACK';
      title: string;
      artist: string;
      artworkUrl: string;
    }
  | { type: 'SEARCH_LYRICS'; query: string }
  | { type: 'OPEN_IN_YOUTUBE'; videoId: string }
  | {
      type: 'PLAY_YTM_ENDPOINT';
      videoId?: string | null;
      playlistId?: string | null;
      browseId?: string | null;
    }
  | { type: 'PLAYER_COMMAND'; command: PlayerCommand; value?: number }
  | { type: 'CHECK_FOR_UPDATE'; force?: boolean }
  | { type: 'RESET_SETTINGS' };

export interface UpdateInfo {
  latestVersion: string;
  currentVersion: string;
  url: string;
  checkedAt: number;
}

export type FetchImageResponse =
  | { ok: true; dataUrl: string }
  | { ok: false; error: string };

export interface LrcRedFetchPayload {
  wordSynced: boolean;
  lines: LyricsLine[];
}

export type FetchLyricsResponse =
  | {
      ok: true;
      syncedLyrics: string | null;
      plainLyrics: string | null;
      lrcRed?: LrcRedFetchPayload | null;
    }
  | { ok: false; error: string };
