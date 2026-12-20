import { create } from 'zustand';
import {
  DEFAULT_NOW_PLAYING,
  DEFAULT_PALETTE,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  EQ_PRESETS,
  PERFORMANCE_PROFILES,
  VIBE_PRESETS,
  mergeSettings,
} from './defaults';
import type {
  AudioSettings,
  DeepPartial,
  EqPresetId,
  ExtractedPalette,
  KeyCombo,
  KeybindActionId,
  KeybindSettings,
  ListeningStats,
  LyricsData,
  NowPlayingState,
  PerformanceProfileId,
  PlayerUiState,
  PlaylistFolder,
  PolishSettings,
  RuntimeMessage,
  SleepTimerState,
  StageSettings,
  SuperMusicSettings,
  TenBandArray,
  ThemeSettings,
  UtilitiesSettings,
  VibeModeId,
  VisualizerSettings,
} from './types';

export const STORAGE_KEYS = {
  SETTINGS: 'sm_settings',
  PALETTE: 'sm_palette',
  NOW_PLAYING: 'sm_now_playing',
  ISLAND_ACTIVE: 'sm_island_active',
  UPDATE_INFO: 'sm_update_info',
  STATS: 'sm_stats',
  PLAYLIST_FOLDERS: 'sm_playlist_folders',
  LYRICS_CACHE: 'sm_lyrics_cache_v2',
} as const;

interface SuperMusicStoreState {
  settings: SuperMusicSettings;
  palette: ExtractedPalette;
  nowPlaying: NowPlayingState;
  playerUiState: PlayerUiState;
  hydrated: boolean;

  // v2 in-page / live session UI states
  drawerOpen: boolean;
  drawerTab: 'theme' | 'audio' | 'polish' | 'stats' | 'tools';
  statsPageOpen: boolean;
  settingsPageOpen: boolean;
  stageOpen: boolean;
  commandPaletteOpen: boolean;
  pipOpen: boolean;
  tourOpen: boolean;
  tourStep: number;
  recordingKeybind: boolean;
  shareCardOpen: boolean;
  shareCardLines: string[];
  lyrics: LyricsData | null;
  lyricsLoading: boolean;
  lyricsRetryNonce: number;
  stats: ListeningStats;
  playlistFolders: PlaylistFolder[];
  normalizerGainDb: number;

  updateTheme: (patch: Partial<ThemeSettings>) => void;
  applyPerformanceProfile: (profile: PerformanceProfileId) => void;
  updateVisualizer: (patch: Partial<VisualizerSettings>) => void;
  updateAudio: (patch: Partial<AudioSettings>) => void;
  applyEqPreset: (preset: Exclude<EqPresetId, 'custom'>) => void;
  setEqBand: (index: number, db: number) => void;
  applyVibeMode: (mode: VibeModeId) => void;
  updatePolish: (patch: Partial<PolishSettings>) => void;
  updateStage: (patch: Partial<StageSettings>) => void;
  updateUtilities: (patch: Partial<UtilitiesSettings>) => void;
  updateKeybinds: (patch: Partial<KeybindSettings>) => void;
  setKeybindShortcut: (action: KeybindActionId, combo: KeyCombo | null) => void;
  resetKeybinds: () => void;
  setSleepTimer: (patch: Partial<SleepTimerState>) => void;
  setPalette: (palette: ExtractedPalette, persist?: boolean) => void;
  setNowPlaying: (patch: Partial<NowPlayingState>, persist?: boolean) => void;
  setPlayerUiState: (state: PlayerUiState) => void;
  setDrawerOpen: (open: boolean) => void;
  setDrawerTab: (tab: 'theme' | 'audio' | 'polish' | 'stats' | 'tools') => void;
  setStatsPageOpen: (open: boolean) => void;
  setSettingsPageOpen: (open: boolean) => void;
  setStageOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setPipOpen: (open: boolean) => void;
  setTourOpen: (open: boolean, step?: number) => void;
  setTourStep: (step: number) => void;
  setRecordingKeybind: (recording: boolean) => void;
  openShareCard: (lines: string[]) => void;
  closeShareCard: () => void;
  setLyrics: (lyrics: LyricsData | null) => void;
  setLyricsLoading: (loading: boolean) => void;
  requestLyricsRetry: () => void;
  setStats: (stats: ListeningStats, persist?: boolean) => void;
  resetStats: () => void;
  setPlaylistFolders: (folders: PlaylistFolder[], persist?: boolean) => void;
  setNormalizerGainDb: (db: number) => void;
  resetSettings: () => void;

  _applyExternalSettings: (settings: SuperMusicSettings) => void;
  _applyExternalPalette: (palette: ExtractedPalette) => void;
  _applyExternalNowPlaying: (nowPlaying: NowPlayingState) => void;
  _applyExternalStats: (stats: ListeningStats) => void;
  _applyExternalFolders: (folders: PlaylistFolder[]) => void;
  _setHydrated: () => void;
}

const localWriteTimestamps = new Map<string, number>();

function writeStorage(key: string, value: unknown): void {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  try {
    localWriteTimestamps.set(key, Date.now());
    void chrome.storage.local.set({ [key]: value });
  } catch {
    // Ignore storage errors during extension teardown/reload
  }
}

function isRecentLocalEcho(key: string): boolean {
  const ts = localWriteTimestamps.get(key);
  return ts !== undefined && Date.now() - ts < 400;
}

export const useSuperMusicStore = create<SuperMusicStoreState>((set, get) => ({
  settings: structuredClone(DEFAULT_SETTINGS),
  palette: structuredClone(DEFAULT_PALETTE),
  nowPlaying: structuredClone(DEFAULT_NOW_PLAYING),
  playerUiState: 'INACTIVE',
  hydrated: false,

  drawerOpen: false,
  drawerTab: 'theme',
  statsPageOpen: false,
  settingsPageOpen: false,
  stageOpen: false,
  commandPaletteOpen: false,
  pipOpen: false,
  tourOpen: false,
  tourStep: 0,
  recordingKeybind: false,
  shareCardOpen: false,
  shareCardLines: [],
  lyrics: null,
  lyricsLoading: false,
  lyricsRetryNonce: 0,
  stats: structuredClone(DEFAULT_STATS),
  playlistFolders: [],
  normalizerGainDb: 0,

  updateTheme: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      theme: { ...get().settings.theme, ...patch },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  applyPerformanceProfile: (profile) => {
    const spec = PERFORMANCE_PROFILES[profile];
    const current = get().settings;
    const next: SuperMusicSettings = {
      ...current,
      theme: { ...current.theme, ...spec.theme },
      visualizer: { ...current.visualizer, ...spec.visualizer },
      polish: { ...current.polish, ...spec.polish },
      stage: { ...current.stage, ...spec.stage },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  updateVisualizer: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      visualizer: { ...get().settings.visualizer, ...patch },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  updateAudio: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      audio: { ...get().settings.audio, ...patch },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  applyEqPreset: (preset) => {
    const bands = [...EQ_PRESETS[preset]] as TenBandArray;
    const next: SuperMusicSettings = {
      ...get().settings,
      audio: {
        ...get().settings.audio,
        eqEnabled: preset !== 'flat' ? true : get().settings.audio.eqEnabled,
        preset,
        bands,
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  setEqBand: (index, db) => {
    if (index < 0 || index > 9) return;
    const clamped = Math.max(-12, Math.min(12, Math.round(db * 2) / 2));
    const bands = [...get().settings.audio.bands] as TenBandArray;
    bands[index] = clamped;
    const next: SuperMusicSettings = {
      ...get().settings,
      audio: {
        ...get().settings.audio,
        eqEnabled: true,
        preset: 'custom',
        bands,
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  applyVibeMode: (mode) => {
    const preset = VIBE_PRESETS[mode];
    const next: SuperMusicSettings = {
      ...get().settings,
      audio: {
        ...get().settings.audio,
        vibeMode: mode,
        playbackRate: preset.playbackRate,
        preservesPitch: preset.preservesPitch,
        pitchSemitones: preset.pitchSemitones,
        reverbMix: preset.reverbMix,
        stereoWidth: preset.stereoWidth,
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  updatePolish: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      polish: { ...get().settings.polish, ...patch },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  updateStage: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      stage: { ...get().settings.stage, ...patch },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  updateUtilities: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      utilities: { ...get().settings.utilities, ...patch },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  updateKeybinds: (patch) => {
    const cur = get().settings.utilities.keybinds;
    const next: SuperMusicSettings = {
      ...get().settings,
      utilities: {
        ...get().settings.utilities,
        keybinds: {
          ...cur,
          ...patch,
          shortcuts: {
            ...cur.shortcuts,
            ...(patch.shortcuts ?? {}),
          },
        },
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  setKeybindShortcut: (action, combo) => {
    const cur = get().settings.utilities.keybinds;
    const next: SuperMusicSettings = {
      ...get().settings,
      utilities: {
        ...get().settings.utilities,
        keybinds: {
          ...cur,
          shortcuts: {
            ...cur.shortcuts,
            [action]: combo,
          },
        },
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  resetKeybinds: () => {
    const next: SuperMusicSettings = {
      ...get().settings,
      utilities: {
        ...get().settings.utilities,
        keybinds: structuredClone(DEFAULT_SETTINGS.utilities.keybinds),
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  setSleepTimer: (patch) => {
    const next: SuperMusicSettings = {
      ...get().settings,
      utilities: {
        ...get().settings.utilities,
        sleepTimer: {
          ...get().settings.utilities.sleepTimer,
          ...patch,
        },
      },
    };
    set({ settings: next });
    writeStorage(STORAGE_KEYS.SETTINGS, next);
  },

  setPalette: (palette, persist = true) => {
    set({ palette });
    if (persist) {
      writeStorage(STORAGE_KEYS.PALETTE, palette);
    }
  },

  setNowPlaying: (patch, persist = true) => {
    const next = { ...get().nowPlaying, ...patch, updatedAt: Date.now() };
    set({ nowPlaying: next });
    if (persist) {
      writeStorage(STORAGE_KEYS.NOW_PLAYING, next);
    }
  },

  setPlayerUiState: (playerUiState) => {
    if (get().playerUiState !== playerUiState) {
      set({ playerUiState });
    }
  },

  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setDrawerTab: (drawerTab) => set({ drawerTab }),
  setStatsPageOpen: (statsPageOpen) =>
    set((s) => ({
      statsPageOpen,
      settingsPageOpen: statsPageOpen ? false : s.settingsPageOpen,
      drawerOpen: statsPageOpen ? false : s.drawerOpen,
    })),
  setSettingsPageOpen: (settingsPageOpen) =>
    set((s) => ({
      settingsPageOpen,
      statsPageOpen: settingsPageOpen ? false : s.statsPageOpen,
      drawerOpen: false,
    })),
  setStageOpen: (stageOpen) => set({ stageOpen }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setPipOpen: (pipOpen) => set({ pipOpen }),
  setTourOpen: (tourOpen, step) =>
    set((state) => ({
      tourOpen,
      tourStep: typeof step === 'number' ? step : tourOpen ? 0 : state.tourStep,
    })),
  setTourStep: (tourStep) => set({ tourStep }),
  setRecordingKeybind: (recordingKeybind) => set({ recordingKeybind }),
  openShareCard: (lines) =>
    set({ shareCardOpen: true, shareCardLines: lines.slice(0, 4) }),
  closeShareCard: () => set({ shareCardOpen: false }),
  setLyrics: (lyrics) => set({ lyrics }),
  setLyricsLoading: (lyricsLoading) => set({ lyricsLoading }),
  requestLyricsRetry: () =>
    set((state) => ({ lyricsRetryNonce: state.lyricsRetryNonce + 1 })),

  setStats: (stats, persist = true) => {
    set({ stats });
    if (persist) {
      writeStorage(STORAGE_KEYS.STATS, stats);
    }
  },

  resetStats: () => {
    const fresh = structuredClone(DEFAULT_STATS);
    set({ stats: fresh });
    writeStorage(STORAGE_KEYS.STATS, fresh);
  },

  setPlaylistFolders: (playlistFolders, persist = true) => {
    set({ playlistFolders });
    if (persist) {
      writeStorage(STORAGE_KEYS.PLAYLIST_FOLDERS, playlistFolders);
    }
  },

  setNormalizerGainDb: (normalizerGainDb) => set({ normalizerGainDb }),

  resetSettings: () => {
    const fresh = structuredClone(DEFAULT_SETTINGS);
    set({ settings: fresh });
    writeStorage(STORAGE_KEYS.SETTINGS, fresh);
  },

  _applyExternalSettings: (settings) => set({ settings }),
  _applyExternalPalette: (palette) =>
    set({
      palette: {
        ...DEFAULT_PALETTE,
        ...(palette ?? {}),
        swatches:
          Array.isArray(palette?.swatches) && palette.swatches.length > 0
            ? palette.swatches
            : DEFAULT_PALETTE.swatches,
      },
    }),
  _applyExternalNowPlaying: (nowPlaying) =>
    set({
      nowPlaying: {
        ...DEFAULT_NOW_PLAYING,
        ...(nowPlaying ?? {}),
      },
    }),
  _applyExternalStats: (stats) =>
    set({
      stats: {
        ...DEFAULT_STATS,
        ...(stats ?? {}),
        tracks: stats?.tracks ?? {},
        artists: stats?.artists ?? {},
        dailySeconds: stats?.dailySeconds ?? {},
        history: Array.isArray(stats?.history) ? stats.history : [],
      },
    }),
  _applyExternalFolders: (folders) =>
    set({
      playlistFolders: Array.isArray(folders) ? folders : [],
    }),
  _setHydrated: () => set({ hydrated: true }),
}));

/**
 * Hydrates Zustand store from chrome.storage.local and subscribes to cross-context
 * changes (content script <-> popup <-> welcome page). Returns a cleanup callback.
 */
export function initStoreSync(): () => void {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    useSuperMusicStore.getState()._setHydrated();
    return () => {};
  }

  chrome.storage.local.get(
    [
      STORAGE_KEYS.SETTINGS,
      STORAGE_KEYS.PALETTE,
      STORAGE_KEYS.NOW_PLAYING,
      STORAGE_KEYS.STATS,
      STORAGE_KEYS.PLAYLIST_FOLDERS,
    ],
    (result) => {
      const store = useSuperMusicStore.getState();
      if (result[STORAGE_KEYS.SETTINGS]) {
        store._applyExternalSettings(
          mergeSettings(
            DEFAULT_SETTINGS,
            result[STORAGE_KEYS.SETTINGS] as DeepPartial<SuperMusicSettings>
          )
        );
      }
      if (result[STORAGE_KEYS.PALETTE]) {
        store._applyExternalPalette(
          result[STORAGE_KEYS.PALETTE] as ExtractedPalette
        );
      }
      if (
        result[STORAGE_KEYS.NOW_PLAYING] &&
        useSuperMusicStore.getState().nowPlaying.updatedAt === 0
      ) {
        store._applyExternalNowPlaying(
          result[STORAGE_KEYS.NOW_PLAYING] as NowPlayingState
        );
      }
      if (result[STORAGE_KEYS.STATS]) {
        store._applyExternalStats(
          result[STORAGE_KEYS.STATS] as ListeningStats
        );
      }
      if (result[STORAGE_KEYS.PLAYLIST_FOLDERS]) {
        store._applyExternalFolders(
          result[STORAGE_KEYS.PLAYLIST_FOLDERS] as PlaylistFolder[]
        );
      }
      store._setHydrated();
    }
  );

  const onChanged = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string
  ) => {
    if (areaName !== 'local') return;
    const store = useSuperMusicStore.getState();

    const settingsChange = changes[STORAGE_KEYS.SETTINGS];
    if (settingsChange?.newValue && !isRecentLocalEcho(STORAGE_KEYS.SETTINGS)) {
      store._applyExternalSettings(
        mergeSettings(
          DEFAULT_SETTINGS,
          settingsChange.newValue as DeepPartial<SuperMusicSettings>
        )
      );
    }

    const paletteChange = changes[STORAGE_KEYS.PALETTE];
    if (paletteChange?.newValue && !isRecentLocalEcho(STORAGE_KEYS.PALETTE)) {
      store._applyExternalPalette(
        paletteChange.newValue as ExtractedPalette
      );
    }

    const nowPlayingChange = changes[STORAGE_KEYS.NOW_PLAYING];
    if (
      nowPlayingChange?.newValue &&
      !isRecentLocalEcho(STORAGE_KEYS.NOW_PLAYING)
    ) {
      store._applyExternalNowPlaying(
        nowPlayingChange.newValue as NowPlayingState
      );
    }

    const statsChange = changes[STORAGE_KEYS.STATS];
    if (statsChange?.newValue && !isRecentLocalEcho(STORAGE_KEYS.STATS)) {
      store._applyExternalStats(statsChange.newValue as ListeningStats);
    }

    const foldersChange = changes[STORAGE_KEYS.PLAYLIST_FOLDERS];
    if (
      foldersChange?.newValue &&
      !isRecentLocalEcho(STORAGE_KEYS.PLAYLIST_FOLDERS)
    ) {
      store._applyExternalFolders(
        foldersChange.newValue as PlaylistFolder[]
      );
    }
  };

  chrome.storage.onChanged.addListener(onChanged);
  return () => chrome.storage.onChanged.removeListener(onChanged);
}

export function sendRuntimeMessage<T = unknown>(
  message: RuntimeMessage,
  timeoutMs = 9000
): Promise<T | undefined> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: T | undefined) => {
      if (settled) return;
      settled = true;
      clearTimeout(timerId);
      resolve(value);
    };

    const timerId = setTimeout(() => finish(undefined), timeoutMs);

    try {
      chrome.runtime.sendMessage(message, (response: T) => {
        if (chrome.runtime.lastError) {
          finish(undefined);
          return;
        }
        finish(response);
      });
    } catch {
      finish(undefined);
    }
  });
}
