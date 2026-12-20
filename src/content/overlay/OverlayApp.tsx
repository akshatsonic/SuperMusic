import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpCircle,
  BookOpen,
  Bug,
  Command,
  ExternalLink,
  Handshake,
  HelpCircle,
  Maximize2,
  Minimize2,
  Monitor,
  Palette,
  PictureInPicture2,
  Search,
  Sparkles,
  Star,
  Timer,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { KeybindControls } from '../../components/KeybindControls';
import { LanguageSelector } from '../../components/LanguageSelector';
import { ReviewPromptBanner } from '../../components/ReviewPromptBanner';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import { SupportLinksCard } from '../../components/SupportLinksCard';
import { formatSemitones } from '../../lib/audio/pitchShifter';
import { useUpdateInfo } from '../../lib/update/useUpdateInfo';
import {
  EQ_BAND_LABELS,
  VIBE_PRESETS,
} from '../../shared/defaults';
import { useI18n } from '../../shared/i18n';
import {
  formatKeyCombo,
  getShortcutHint,
  isTypingTarget,
  resolveKeybindAction,
} from '../../shared/keybinds';
import {
  DEVELOPER_EMAIL,
  getChromeWebStoreReviewUrl,
  getMailtoUrl,
} from '../../shared/links';
import { detectHostOs, supportsDocumentPip } from '../../shared/platform';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type {
  EqPresetId,
  SpicetifySkinId,
  ThemeId,
  VibeModeId,
  VisualizerId,
} from '../../shared/types';
import { SPICETIFY_SKIN_META } from '../theme/spicetifyCss';
import { DocumentPipPortal } from '../pip/DocumentPipPortal';
import { MaximizedStage } from '../stage/MaximizedStage';
import { ShareCardModal } from '../stage/ShareCardModal';
import { useAudioEngine } from './AudioEngineContext';
import { CommandPalette } from './CommandPalette';
import { OnboardingTour } from './OnboardingTour';

type DrawerTab = 'theme' | 'audio' | 'polish' | 'stats' | 'tools';

const SPICETIFY_SKIN_LIST: SpicetifySkinId[] = [
  'bloom',
  'comfy',
  'sleek',
  'catppuccin',
  'native',
];

const THEME_OPTIONS: Array<{ id: ThemeId; name: string; desc: string }> = [
  { id: 'ambient', name: 'Ambient', desc: 'Fluid OKLCH mesh' },
  { id: 'oled', name: 'OLED Noir', desc: 'True black contrast' },
  { id: 'dynamic', name: 'Dynamic', desc: 'Full cover tinting' },
  { id: 'frosted', name: 'Frosted', desc: 'Adaptive daylight' },
  { id: 'off', name: 'Off', desc: 'Default YTM look' },
];

const VISUALIZER_OPTIONS: Array<{ id: VisualizerId; name: string; desc: string }> = [
  { id: 'ambient-pulse', name: 'Ambient Pulse', desc: 'Bass-reactive aura' },
  { id: 'spectrum-bars', name: 'Spectrum Bars', desc: 'Mirrored EQ bars' },
  { id: 'silk-wave', name: 'Silk Wave', desc: 'Harmonic ribbons' },
  { id: 'orbital-rings', name: 'Orbital Rings', desc: 'Radial spectrum' },
];

const EQ_PRESET_OPTIONS: Array<{
  id: Exclude<EqPresetId, 'custom'>;
  label: string;
}> = [
  { id: 'flat', label: 'Flat' },
  { id: 'bass-boost', label: 'Bass+' },
  { id: 'vocal', label: 'Vocal' },
  { id: 'late-night', label: 'Night' },
  { id: 'electronic', label: 'Electro' },
  { id: 'acoustic', label: 'Acoustic' },
];

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`sm-toggle ${checked ? 'sm-toggle--on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="sm-toggle-knob" />
    </button>
  );
}

export function OverlayApp() {
  const { t, dir } = useI18n();
  const isWindows = detectHostOs() === 'windows';
  const hasDocPip = supportsDocumentPip();
  const audioEngine = useAudioEngine();
  const tab = useSuperMusicStore((s) => s.drawerTab);
  const setTab = useSuperMusicStore((s) => s.setDrawerTab);
  const updateInfo = useUpdateInfo();
  const [nowMs, setNowMs] = useState(Date.now());
  const [discordAppId, setDiscordAppId] = useState('');
  const [discordLinked, setDiscordLinked] = useState(false);
  const [shortcutToast, setShortcutToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const suppressedCodeRef = useRef<{ code: string; until: number } | null>(null);
  const [nativeNavMounted, setNativeNavMounted] = useState(() =>
    Boolean(document.getElementById('sm-nav-embed'))
  );

  const hydrated = useSuperMusicStore((s) => s.hydrated);
  const settings = useSuperMusicStore((s) => s.settings);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const open = useSuperMusicStore((s) => s.drawerOpen);
  const normalizerGainDb = useSuperMusicStore((s) => s.normalizerGainDb);
  const stageOpen = useSuperMusicStore((s) => s.stageOpen);
  const commandPaletteOpen = useSuperMusicStore((s) => s.commandPaletteOpen);
  const shareCardOpen = useSuperMusicStore((s) => s.shareCardOpen);
  const pipOpen = useSuperMusicStore((s) => s.pipOpen);

  const setOpen = useSuperMusicStore((s) => s.setDrawerOpen);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);
  const setCommandPaletteOpen = useSuperMusicStore(
    (s) => s.setCommandPaletteOpen
  );
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);
  const setTourOpen = useSuperMusicStore((s) => s.setTourOpen);
  const closeShareCard = useSuperMusicStore((s) => s.closeShareCard);

  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const updateAudio = useSuperMusicStore((s) => s.updateAudio);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const setEqBand = useSuperMusicStore((s) => s.setEqBand);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);
  const setSleepTimer = useSuperMusicStore((s) => s.setSleepTimer);

  useEffect(() => {
    const check = () => {
      setNativeNavMounted(Boolean(document.getElementById('sm-nav-embed')));
    };
    check();
    const id = window.setInterval(check, 1500);
    return () => window.clearInterval(id);
  }, []);

  // Auto-open the friendly 4-step tour once on a user's first visit to YouTube Music
  useEffect(() => {
    if (!hydrated) return;
    if (!settings.utilities.onboardingCompleted) {
      setTourOpen(true, 0);
    }
  }, [hydrated, settings.utilities.onboardingCompleted, setTourOpen]);

  useEffect(() => {
    const showFeedback = (text: string) => {
      setShortcutToast(text);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setShortcutToast(null);
      }, 1600);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = useSuperMusicStore.getState();
      if (s.recordingKeybind) return;

      if (e.key === 'Escape') {
        if (s.tourOpen) {
          updateUtilities({ onboardingCompleted: true });
          setTourOpen(false);
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          return;
        }
        if (s.shareCardOpen) {
          closeShareCard();
          return;
        }
        if (s.commandPaletteOpen) {
          setCommandPaletteOpen(false);
          return;
        }
        if (s.stageOpen) {
          if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
          }
          setStageOpen(false);
          return;
        }
        if (s.drawerOpen) {
          setOpen(false);
          return;
        }
        if (s.settingsPageOpen) {
          s.setSettingsPageOpen(false);
          return;
        }
        if (s.statsPageOpen) {
          s.setStatsPageOpen(false);
          return;
        }
        if (s.settings.polish.cinemaMode) {
          updatePolish({ cinemaMode: false });
        }
        return;
      }

      const action = resolveKeybindAction(e, s.settings.utilities.keybinds);
      if (!action) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      suppressedCodeRef.current = { code: e.code, until: Date.now() + 800 };

      const keyHint = formatKeyCombo(
        s.settings.utilities.keybinds.shortcuts[action]
      );

      switch (action) {
        case 'toggleCommandPalette':
          setCommandPaletteOpen(!s.commandPaletteOpen);
          showFeedback(
            `${!s.commandPaletteOpen ? 'Quick Search' : 'Search Closed'} (${keyHint})`
          );
          break;
        case 'toggleDrawer': {
          const next = !s.settingsPageOpen;
          if (next) {
            if (s.settings.polish.cinemaMode) {
              updatePolish({ cinemaMode: false });
            }
            if (s.playerUiState === 'PLAYER_PAGE_OPEN') {
              document
                .querySelector<HTMLElement>(
                  'ytmusic-player-bar .toggle-player-page-button'
                )
                ?.click();
            }
          }
          s.setSettingsPageOpen(next);
          showFeedback(
            `${next ? 'SuperMusic Opened' : 'SuperMusic Closed'} (${keyHint})`
          );
          break;
        }
        case 'toggleStage':
          setStageOpen(!s.stageOpen);
          showFeedback(
            `${!s.stageOpen ? 'Big Lyrics Opened' : 'Stage Closed'} (${keyHint})`
          );
          break;
        case 'togglePip':
          setPipOpen(!s.pipOpen);
          showFeedback(
            `${!s.pipOpen ? 'Mini Window Opened' : 'Mini Window Closed'} (${keyHint})`
          );
          break;
        case 'toggleCinema': {
          const next = !s.settings.polish.cinemaMode;
          updatePolish({ cinemaMode: next });
          if (
            next &&
            (s.playerUiState === 'PLAYER_BAR_ONLY' ||
              s.playerUiState === 'MINIPLAYER')
          ) {
            document
              .querySelector<HTMLElement>(
                'ytmusic-player-bar .toggle-player-page-button'
              )
              ?.click();
          }
          showFeedback(
            `Cinema Mode ${next ? 'On' : 'Off'} (${keyHint})`
          );
          break;
        }
        case 'toggleVisualizer': {
          const next = !s.settings.visualizer.enabled;
          updateVisualizer({ enabled: next });
          showFeedback(
            `Audio Visuals ${next ? 'On' : 'Off'} (${keyHint})`
          );
          break;
        }
        case 'toggleHelp':
          setTourOpen(!s.tourOpen, 0);
          showFeedback(
            `${!s.tourOpen ? 'Welcome Tour' : 'Tour Closed'} (${keyHint})`
          );
          break;
      }
    };

    const onFollowUpKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e)) return;
      const sup = suppressedCodeRef.current;
      if (!sup) return;
      if (Date.now() > sup.until) {
        suppressedCodeRef.current = null;
        return;
      }
      if (e.code === sup.code) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (e.type === 'keyup') {
          suppressedCodeRef.current = null;
        }
      }
    };

    // Use capture phase so SuperMusic intercepts keys BEFORE YouTube Music's Polymer listeners
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keypress', onFollowUpKey, { capture: true });
    window.addEventListener('keyup', onFollowUpKey, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keypress', onFollowUpKey, { capture: true });
      window.removeEventListener('keyup', onFollowUpKey, { capture: true });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [
    closeShareCard,
    setCommandPaletteOpen,
    setPipOpen,
    setStageOpen,
    setTourOpen,
    updatePolish,
    updateUtilities,
    updateVisualizer,
    setOpen,
  ]);

  useEffect(() => {
    if (!settings.utilities.sleepTimer.active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [settings.utilities.sleepTimer.active]);

  const timerLabel = useMemo(() => {
    const t = settings.utilities.sleepTimer;
    if (!t.active) return null;
    if (t.mode === 'end-of-track') return 'Pausing at end of track';
    if (!t.endsAt) return null;
    const sec = Math.max(0, Math.ceil((t.endsAt - nowMs) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')} remaining`;
  }, [settings.utilities.sleepTimer, nowMs]);

  const startTimerMinutes = (minutes: number) => {
    setSleepTimer({
      active: true,
      mode: 'minutes',
      endsAt: Date.now() + minutes * 60_000,
    });
  };

  return (
    <div>
      {!stageOpen && (
        <div
          className={`sm-root ${
            !nativeNavMounted && !open ? 'sm-root--fallback-bottom' : ''
          }`}
        >
          {open && (
            <div
              className="sm-drawer"
              dir={dir}
              role="dialog"
              aria-label="SuperMusic Command Center"
            >
              <div className="sm-header">
                <div className="sm-brand">
                  <div className="sm-brand-badge">
                    <SuperMusicLogo size={26} />
                  </div>
                  <div>
                    <div className="sm-brand-title">SuperMusic</div>
                    <div className="sm-brand-sub">
                      {nowPlaying.title || 'YouTube Music'}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="sm-icon-btn"
                    title={`Help & Quick Tour${getShortcutHint(settings.utilities.keybinds, 'toggleHelp')}`}
                    onClick={() => {
                      setOpen(false);
                      setTourOpen(true, 0);
                    }}
                  >
                    <HelpCircle size={13} />
                  </button>
                  <button
                    type="button"
                    className="sm-icon-btn"
                    title={`Mini Floating Window${getShortcutHint(settings.utilities.keybinds, 'togglePip')}`}
                    onClick={() => {
                      setOpen(false);
                      setPipOpen(true);
                    }}
                  >
                    <PictureInPicture2 size={13} />
                  </button>
                  <button
                    type="button"
                    className="sm-icon-btn"
                    title={`Big Lyrics Stage${getShortcutHint(settings.utilities.keybinds, 'toggleStage')}`}
                    onClick={() => {
                      setOpen(false);
                      setStageOpen(true);
                    }}
                  >
                    <Maximize2 size={13} />
                  </button>
                  <button
                    type="button"
                    className="sm-icon-btn"
                    title="Close (Esc)"
                    onClick={() => setOpen(false)}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              {updateInfo && (
                <a
                  href={updateInfo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm-update-banner"
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <ArrowUpCircle size={13} />
                    Update v{updateInfo.latestVersion} ready
                  </span>
                  <span style={{ fontWeight: 800 }}>Download →</span>
                </a>
              )}

              <div className="sm-tabs">
                {(
                  [
                    ['theme', t('tabLook'), Palette],
                    ['audio', t('tabSound'), Activity],
                    ['polish', t('tabFeatures'), Wand2],
                    ['tools', t('tabTools'), Wrench],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    className={`sm-tab ${tab === id ? 'sm-tab--active' : ''}`}
                    onClick={() => setTab(id)}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                ))}
              </div>

              <div className="sm-body">
                {tab === 'theme' && (
                  <>
                    <div>
                      <div className="sm-section-label">Visual Theme</div>
                      <div className="sm-card-grid">
                        {THEME_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`sm-choice-card ${
                              settings.theme.active === opt.id
                                ? 'sm-choice-card--active'
                                : ''
                            }`}
                            onClick={() => updateTheme({ active: opt.id })}
                          >
                            <span className="sm-choice-title">{opt.name}</span>
                            <span className="sm-choice-desc">{opt.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="sm-section-label">Spicetify UI Skin</div>
                      <div className="sm-card-grid">
                        {SPICETIFY_SKIN_LIST.map((skinId) => {
                          const meta = SPICETIFY_SKIN_META[skinId];
                          return (
                            <button
                              key={skinId}
                              type="button"
                              className={`sm-choice-card ${
                                settings.theme.spicetifySkin === skinId
                                  ? 'sm-choice-card--active'
                                  : ''
                              }`}
                              onClick={() =>
                                updateTheme({ spicetifySkin: skinId })
                              }
                            >
                              <span className="sm-choice-title">
                                {meta.name}
                              </span>
                              <span className="sm-choice-desc">
                                {meta.badge} • {meta.desc.split(',')[0]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="sm-slider-group">
                      <div className="sm-slider-header">
                        <span>Color Vibrancy</span>
                        <span className="sm-slider-val">
                          {Math.round(settings.theme.vibrancy * 100)}%
                        </span>
                      </div>
                      <input
                        className="sm-range"
                        type="range"
                        min={0.3}
                        max={1.5}
                        step={0.05}
                        value={settings.theme.vibrancy}
                        onChange={(e) =>
                          updateTheme({ vibrancy: Number(e.target.value) })
                        }
                      />
                    </div>

                    <div className="sm-slider-group">
                      <div className="sm-slider-header">
                        <span>Glass Blur</span>
                        <span className="sm-slider-val">
                          {settings.theme.glassBlur}px
                        </span>
                      </div>
                      <input
                        className="sm-range"
                        type="range"
                        min={0}
                        max={40}
                        step={2}
                        value={settings.theme.glassBlur}
                        onChange={(e) =>
                          updateTheme({ glassBlur: Number(e.target.value) })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Ambient Motion</span>
                        <span className="sm-row-sub">
                          Drift background mesh orbs
                        </span>
                      </div>
                      <Toggle
                        label="Ambient Motion"
                        checked={settings.theme.ambientMotion}
                        onChange={(ambientMotion) =>
                          updateTheme({ ambientMotion })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Live Video Frame Colors
                        </span>
                        <span className="sm-row-sub">
                          Match colors to the current video scene
                        </span>
                      </div>
                      <Toggle
                        label="Live Video Frame Colors"
                        checked={settings.theme.liveVideoColors}
                        onChange={(liveVideoColors) =>
                          updateTheme({ liveVideoColors })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Beat-Reactive Artwork
                        </span>
                        <span className="sm-row-sub">
                          Pulse cover art glow & bounce to bass
                        </span>
                      </div>
                      <Toggle
                        label="Beat-Reactive Artwork"
                        checked={settings.theme.beatReactive}
                        onChange={(beatReactive) => {
                          audioEngine?.wake();
                          updateTheme({ beatReactive });
                        }}
                      />
                    </div>

                    {settings.theme.beatReactive && (
                      <div className="sm-slider-group">
                        <div className="sm-slider-header">
                          <span>Beat Energy</span>
                          <span className="sm-slider-val">
                            {Math.round(settings.theme.beatIntensity * 100)}%
                          </span>
                        </div>
                        <input
                          className="sm-range"
                          type="range"
                          min={0.4}
                          max={2.0}
                          step={0.05}
                          value={settings.theme.beatIntensity}
                          onChange={(e) =>
                            updateTheme({
                              beatIntensity: Number(e.target.value),
                            })
                          }
                        />
                      </div>
                    )}

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Cinema Mode
                          {getShortcutHint(
                            settings.utilities.keybinds,
                            'toggleCinema'
                          )}
                        </span>
                        <span className="sm-row-sub">
                          Big video/cover + Artist Info below
                        </span>
                      </div>
                      <Toggle
                        label="Cinema Mode"
                        checked={settings.polish.cinemaMode}
                        onChange={(cinemaMode) => updatePolish({ cinemaMode })}
                      />
                    </div>
                  </>
                )}

                {tab === 'audio' && (
                  <>
                    <div>
                      <div className="sm-section-label">Audio Studio Vibes</div>
                      <div className="sm-pill-chips">
                        {(Object.keys(VIBE_PRESETS) as VibeModeId[]).map(
                          (mode) => (
                            <button
                              key={mode}
                              type="button"
                              className={`sm-chip ${
                                settings.audio.vibeMode === mode
                                  ? 'sm-chip--active'
                                  : ''
                              }`}
                              onClick={() => applyVibeMode(mode)}
                            >
                              {VIBE_PRESETS[mode].label}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="sm-slider-group">
                      <div className="sm-slider-header">
                        <span>Playback Speed</span>
                        <span className="sm-slider-val">
                          {settings.audio.playbackRate.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        className="sm-range"
                        type="range"
                        min={0.65}
                        max={1.5}
                        step={0.01}
                        value={settings.audio.playbackRate}
                        onChange={(e) =>
                          updateAudio({ playbackRate: Number(e.target.value) })
                        }
                      />
                    </div>

                    <div className="sm-slider-group">
                      <div className="sm-slider-header">
                        <span>Pitch Shift</span>
                        <span className="sm-slider-val">
                          {formatSemitones(settings.audio.pitchSemitones)}
                        </span>
                      </div>
                      <input
                        className="sm-range"
                        type="range"
                        min={-12}
                        max={12}
                        step={0.5}
                        value={settings.audio.pitchSemitones}
                        onChange={(e) => {
                          audioEngine?.wake();
                          updateAudio({
                            pitchSemitones: Number(e.target.value),
                          });
                        }}
                      />
                    </div>

                    <div className="sm-slider-group">
                      <div className="sm-slider-header">
                        <span>Spatial Reverb</span>
                        <span className="sm-slider-val">
                          {Math.round(settings.audio.reverbMix * 100)}%
                        </span>
                      </div>
                      <input
                        className="sm-range"
                        type="range"
                        min={0}
                        max={0.8}
                        step={0.02}
                        value={settings.audio.reverbMix}
                        onChange={(e) =>
                          updateAudio({ reverbMix: Number(e.target.value) })
                        }
                      />
                    </div>

                    <div className="sm-slider-group">
                      <div className="sm-slider-header">
                        <span>Stereo Width</span>
                        <span className="sm-slider-val">
                          {Math.round(settings.audio.stereoWidth * 100)}%
                        </span>
                      </div>
                      <input
                        className="sm-range"
                        type="range"
                        min={0.5}
                        max={1.8}
                        step={0.05}
                        value={settings.audio.stereoWidth}
                        onChange={(e) =>
                          updateAudio({ stereoWidth: Number(e.target.value) })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Music Visuals
                          {getShortcutHint(
                            settings.utilities.keybinds,
                            'toggleVisualizer'
                          )}
                        </span>
                        <span className="sm-row-sub">
                          Moving waves &amp; bars on player
                        </span>
                      </div>
                      <Toggle
                        label="Visualizer"
                        checked={settings.visualizer.enabled}
                        onChange={(enabled) => updateVisualizer({ enabled })}
                      />
                    </div>

                    <div className="sm-card-grid">
                      {VISUALIZER_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`sm-choice-card ${
                            settings.visualizer.active === opt.id
                              ? 'sm-choice-card--active'
                              : ''
                          }`}
                          onClick={() =>
                            updateVisualizer({ active: opt.id, enabled: true })
                          }
                        >
                          <span className="sm-choice-title">{opt.name}</span>
                          <span className="sm-choice-desc">{opt.desc}</span>
                        </button>
                      ))}
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">10-Band Equalizer</span>
                        <span className="sm-row-sub">
                          32Hz – 16kHz studio filters
                        </span>
                      </div>
                      <Toggle
                        label="10-Band Equalizer"
                        checked={settings.audio.eqEnabled}
                        onChange={(eqEnabled) => updateAudio({ eqEnabled })}
                      />
                    </div>

                    <div className="sm-pill-chips">
                      {EQ_PRESET_OPTIONS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className={`sm-chip ${
                            settings.audio.preset === p.id
                              ? 'sm-chip--active'
                              : ''
                          }`}
                          onClick={() => applyEqPreset(p.id)}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div
                      className="sm-eq-grid"
                      style={{
                        gridTemplateColumns: 'repeat(10, 1fr)',
                        gap: '2px',
                        padding: '10px 6px',
                      }}
                    >
                      {EQ_BAND_LABELS.map((freq, idx) => {
                        const val = settings.audio.bands[idx] ?? 0;
                        return (
                          <div key={freq} className="sm-eq-col">
                            <span
                              className="sm-eq-val"
                              style={{ fontSize: '9px' }}
                            >
                              {val > 0 ? `+${val}` : val}
                            </span>
                            <input
                              type="range"
                              className="sm-eq-slider"
                              min={-12}
                              max={12}
                              step={0.5}
                              value={val}
                              onChange={(e) =>
                                setEqBand(idx, Number(e.target.value))
                              }
                            />
                            <span
                              className="sm-eq-freq"
                              style={{ fontSize: '9px' }}
                            >
                              {freq}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Track Fade-In / Fade-Out
                        </span>
                        <span className="sm-row-sub">
                          Smooth audio fade transitions between songs
                        </span>
                      </div>
                      <Toggle
                        label="Track Fade-In / Fade-Out"
                        checked={settings.audio.fadeEnabled}
                        onChange={(fadeEnabled) => {
                          audioEngine?.wake();
                          updateAudio({ fadeEnabled });
                        }}
                      />
                    </div>

                    {settings.audio.fadeEnabled && (
                      <>
                        <div className="sm-row">
                          <div className="sm-row-text">
                            <span className="sm-row-title">
                              DJ Mashup Crossfade
                            </span>
                            <span className="sm-row-sub">
                              Overlap outro &amp; echo tail into next song intro
                            </span>
                          </div>
                          <Toggle
                            label="DJ Mashup Crossfade"
                            checked={settings.audio.mashupCrossfade}
                            onChange={(mashupCrossfade) => {
                              audioEngine?.wake();
                              updateAudio({ mashupCrossfade });
                            }}
                          />
                        </div>

                        <div className="sm-slider-group">
                          <div className="sm-slider-header">
                            <span>Crossfade / Mashup Duration</span>
                            <span className="sm-slider-val">
                              {settings.audio.fadeDurationSec.toFixed(1)}s
                            </span>
                          </div>
                          <input
                            className="sm-range"
                            type="range"
                            min={1.5}
                            max={8}
                            step={0.5}
                            value={settings.audio.fadeDurationSec}
                            onChange={(e) =>
                              updateAudio({
                                fadeDurationSec: Number(e.target.value),
                              })
                            }
                          />
                        </div>
                      </>
                    )}

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          {settings.audio.normalize
                            ? `Smart Volume Normalizer (${normalizerGainDb >= 0 ? '+' : ''}${normalizerGainDb.toFixed(1)} dB)`
                            : 'Smart Volume Normalizer'}
                        </span>
                        <span className="sm-row-sub">
                          Boosts quiet songs &amp; tames loud peaks evenly
                        </span>
                      </div>
                      <Toggle
                        label="Smart Volume Normalizer"
                        checked={settings.audio.normalize}
                        onChange={(normalize) => updateAudio({ normalize })}
                      />
                    </div>
                  </>
                )}

                {tab === 'polish' && (
                  <>
                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Playlist Search, Sort &amp; Duplicates
                        </span>
                        <span className="sm-row-sub">
                          Search inside playlists, sort &amp; spot duplicate songs
                        </span>
                      </div>
                      <Toggle
                        label="Playlist Search, Sort & Duplicates"
                        checked={settings.polish.playlistTools}
                        onChange={(playlistTools) =>
                          updatePolish({ playlistTools })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Sidebar Playlist Folders
                        </span>
                        <span className="sm-row-sub">
                          Group library playlists into collapsible folders
                        </span>
                      </div>
                      <Toggle
                        label="Sidebar Playlist Folders"
                        checked={settings.polish.playlistFolders}
                        onChange={(playlistFolders) =>
                          updatePolish({ playlistFolders })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          True Fisher-Yates Shuffle
                        </span>
                        <span className="sm-row-sub">
                          Unbiased random order across every loaded queue song
                        </span>
                      </div>
                      <Toggle
                        label="True Fisher-Yates Shuffle"
                        checked={settings.polish.trueShuffle}
                        onChange={(trueShuffle) =>
                          updatePolish({ trueShuffle })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">HyperOS Top Island</span>
                        <span className="sm-row-sub">
                          Borderless pill snapped top-center on all tabs
                        </span>
                      </div>
                      <Toggle
                        label="HyperOS Top Island"
                        checked={settings.polish.hyperIsland}
                        onChange={(hyperIsland) =>
                          updatePolish({ hyperIsland })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Ad &amp; Promo Blocker</span>
                        <span className="sm-row-sub">
                          Block ad domains, hide overlays & auto-skip
                        </span>
                      </div>
                      <Toggle
                        label="Ad & Promo Blocker"
                        checked={settings.polish.adBlocker}
                        onChange={(adBlocker) => updatePolish({ adBlocker })}
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Spicetify Glass Boxes
                        </span>
                        <span className="sm-row-sub">
                          Frosted cards for shelves, playlists & queue
                        </span>
                      </div>
                      <Toggle
                        label="Spicetify Glass Boxes"
                        checked={settings.polish.glassPlaylistBoxes}
                        onChange={(glassPlaylistBoxes) =>
                          updatePolish({ glassPlaylistBoxes })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Card Hover Lift</span>
                        <span className="sm-row-sub">
                          Accent glow & elevation on hover
                        </span>
                      </div>
                      <Toggle
                        label="Card Hover Lift"
                        checked={settings.polish.hoverCardLift}
                        onChange={(hoverCardLift) =>
                          updatePolish({ hoverCardLift })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Compact Playlist Rows
                        </span>
                        <span className="sm-row-sub">
                          Higher-density Spicetify tracklists
                        </span>
                      </div>
                      <Toggle
                        label="Compact Playlist Rows"
                        checked={settings.polish.compactTrackRows}
                        onChange={(compactTrackRows) =>
                          updatePolish({ compactTrackRows })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Modern Geometric Font
                        </span>
                        <span className="sm-row-sub">
                          Plus Jakarta Sans on YouTube Music
                        </span>
                      </div>
                      <Toggle
                        label="Modern Geometric Font"
                        checked={settings.polish.modernFont}
                        onChange={(modernFont) => updatePolish({ modernFont })}
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Floating Player Bar</span>
                        <span className="sm-row-sub">Detached glass pill dock</span>
                      </div>
                      <Toggle
                        label="Floating Player Bar"
                        checked={settings.polish.floatingPlayerBar}
                        onChange={(floatingPlayerBar) =>
                          updatePolish({ floatingPlayerBar })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Hi-Res Album Art</span>
                        <span className="sm-row-sub">
                          Upgrade cover art to 1200px
                        </span>
                      </div>
                      <Toggle
                        label="Hi-Res Album Art"
                        checked={settings.polish.hiResArtwork}
                        onChange={(hiResArtwork) =>
                          updatePolish({ hiResArtwork })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Enhanced Lyrics</span>
                        <span className="sm-row-sub">
                          Crisp editorial typography
                        </span>
                      </div>
                      <Toggle
                        label="Enhanced Lyrics"
                        checked={settings.polish.enhancedLyrics}
                        onChange={(enhancedLyrics) =>
                          updatePolish({ enhancedLyrics })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Hide Upgrade Prompts
                        </span>
                        <span className="sm-row-sub">
                          Remove YTM Premium banners
                        </span>
                      </div>
                      <Toggle
                        label="Hide Upgrade Prompts"
                        checked={settings.polish.hideUpgradePrompts}
                        onChange={(hideUpgradePrompts) =>
                          updatePolish({ hideUpgradePrompts })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Hide Cast Button</span>
                        <span className="sm-row-sub">Declutter top bar</span>
                      </div>
                      <Toggle
                        label="Hide Cast Button"
                        checked={settings.polish.hideCast}
                        onChange={(hideCast) => updatePolish({ hideCast })}
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">
                          Hide Dislike Button
                        </span>
                        <span className="sm-row-sub">
                          Cleaner player bar controls
                        </span>
                      </div>
                      <Toggle
                        label="Hide Dislike Button"
                        checked={settings.polish.hideDislike}
                        onChange={(hideDislike) =>
                          updatePolish({ hideDislike })
                        }
                      />
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Hide Like Button</span>
                        <span className="sm-row-sub">
                          Cleaner player bar controls
                        </span>
                      </div>
                      <Toggle
                        label="Hide Like Button"
                        checked={settings.polish.hideLike}
                        onChange={(hideLike) => updatePolish({ hideLike })}
                      />
                    </div>
                  </>
                )}

                {tab === 'tools' && (
                  <>
                    <LanguageSelector overlayStyle />

                    <ReviewPromptBanner overlayStyle />

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '6px',
                      }}
                    >
                      <button
                        type="button"
                        className="sm-action-btn"
                        onClick={() => {
                          setOpen(false);
                          setTourOpen(true, 0);
                        }}
                      >
                        <HelpCircle size={13} />
                        {t('replayTour')}
                      </button>
                      <button
                        type="button"
                        className="sm-action-btn"
                        onClick={() =>
                          void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })
                        }
                      >
                        <BookOpen size={13} />
                        {t('fullGuide')}
                      </button>
                    </div>

                    <SupportLinksCard overlayStyle />

                    <KeybindControls compact overlayStyle />

                    <div>
                      <div className="sm-section-label">Sleep Timer</div>
                      <div className="sm-pill-chips">
                        {[15, 30, 45, 60].map((m) => (
                          <button
                            key={m}
                            type="button"
                            className="sm-chip"
                            onClick={() => startTimerMinutes(m)}
                          >
                            {m}m
                          </button>
                        ))}
                        <button
                          type="button"
                          className={`sm-chip ${
                            settings.utilities.sleepTimer.active &&
                            settings.utilities.sleepTimer.mode === 'end-of-track'
                              ? 'sm-chip--active'
                              : ''
                          }`}
                          onClick={() =>
                            setSleepTimer({
                              active: true,
                              mode: 'end-of-track',
                              endsAt: null,
                            })
                          }
                        >
                          End of Track
                        </button>
                        {settings.utilities.sleepTimer.active && (
                          <button
                            type="button"
                            className="sm-chip"
                            onClick={() =>
                              setSleepTimer({ active: false, endsAt: null })
                            }
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                      {timerLabel && (
                        <div
                          style={{
                            marginTop: '8px',
                            fontSize: '11.5px',
                            color: 'rgb(255 255 255 / 0.78)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <Timer size={13} />
                          <span>{timerLabel}</span>
                        </div>
                      )}
                    </div>

                    <div className="sm-row">
                      <div className="sm-row-text">
                        <span className="sm-row-title">Track Notifications</span>
                        <span className="sm-row-sub">
                          Desktop alert on song change
                        </span>
                      </div>
                      <Toggle
                        label="Track Notifications"
                        checked={settings.utilities.desktopNotifications}
                        onChange={(desktopNotifications) =>
                          updateUtilities({ desktopNotifications })
                        }
                      />
                    </div>

                    <button
                      type="button"
                      className="sm-action-btn"
                      onClick={() => {
                        setOpen(false);
                        setStageOpen(true);
                      }}
                    >
                      <Maximize2 size={14} />
                      Big Lyrics Stage
                      {getShortcutHint(
                        settings.utilities.keybinds,
                        'toggleStage'
                      )}
                    </button>

                    {isWindows && (
                      <>
                        <button
                          type="button"
                          className="sm-action-btn"
                          onClick={() => {
                            window.location.href = 'supermusic-island://show';
                            void sendRuntimeMessage({
                              type: 'SYNC_ISLAND_META',
                              nowPlaying,
                            });
                            window.setTimeout(() => {
                              void sendRuntimeMessage({
                                type: 'SYNC_ISLAND_META',
                                nowPlaying,
                              });
                            }, 1500);
                          }}
                        >
                          <Monitor size={14} />
                          Open Windows Desktop Pill
                        </button>

                        <div className="sm-stats-card" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ fontSize: '11px', fontWeight: 700, color: '#fff' }}>
                            Discord Rich Presence (Desktop Island)
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="text"
                              value={discordAppId}
                              onChange={(e) => {
                                setDiscordAppId(e.target.value.replace(/\D+/g, ''));
                                setDiscordLinked(false);
                              }}
                              placeholder="Discord App Client ID"
                              className="sm-stats-input"
                              style={{ paddingLeft: '10px', flex: 1, minWidth: 0 }}
                            />
                            <button
                              type="button"
                              disabled={!discordAppId}
                              onClick={() => {
                                window.location.href = `supermusic-island://discord/${discordAppId}`;
                                setDiscordLinked(true);
                              }}
                              className="sm-chip sm-chip--active"
                              style={{ cursor: discordAppId ? 'pointer' : 'not-allowed', opacity: discordAppId ? 1 : 0.45 }}
                            >
                              {discordLinked ? 'Linked!' : 'Link RPC'}
                            </button>
                          </div>
                        </div>
                      </>
                    )}

                    {hasDocPip && (
                      <button
                        type="button"
                        className="sm-action-btn"
                        onClick={() => setPipOpen(!pipOpen)}
                      >
                        <PictureInPicture2 size={14} />
                        {pipOpen
                          ? 'Close Mini Window'
                          : `Mini Floating Window${getShortcutHint(settings.utilities.keybinds, 'togglePip')}`}
                      </button>
                    )}

                    <button
                      type="button"
                      className="sm-action-btn"
                      onClick={() => {
                        const q =
                          `${nowPlaying.title} ${nowPlaying.artist}`.trim();
                        if (q) {
                          void sendRuntimeMessage({
                            type: 'SEARCH_LYRICS',
                            query: q,
                          });
                        }
                      }}
                    >
                      <Search size={14} />
                      Search Lyrics on Google
                    </button>

                    {nowPlaying.videoId && (
                      <button
                        type="button"
                        className="sm-action-btn"
                        onClick={() =>
                          void sendRuntimeMessage({
                            type: 'OPEN_IN_YOUTUBE',
                            videoId: nowPlaying.videoId!,
                          })
                        }
                      >
                        <ExternalLink size={14} />
                        Open Video in YouTube
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="sm-drawer-footer">
                <button
                  type="button"
                  className="sm-footer-link"
                  onClick={() => {
                    updateUtilities({
                      reviewPrompt: {
                        ...settings.utilities.reviewPrompt,
                        dismissedOrRated: true,
                      },
                    });
                    window.open(
                      getChromeWebStoreReviewUrl(),
                      '_blank',
                      'noopener,noreferrer'
                    );
                  }}
                >
                  <Star size={10} />
                  {t('rateUsBtn')}
                </button>
                <button
                  type="button"
                  className="sm-footer-link"
                  onClick={() =>
                    window.open(
                      getMailtoUrl('issue'),
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                >
                  <Bug size={10} />
                  {t('reportIssueBtn')}
                </button>
                <button
                  type="button"
                  className="sm-footer-link"
                  title={`${t('collabBtn')}: ${DEVELOPER_EMAIL}`}
                  onClick={() =>
                    window.open(
                      getMailtoUrl('collab'),
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                >
                  <Handshake size={10} />
                  {t('collabBtn')}
                </button>
              </div>
            </div>
          )}

          {!nativeNavMounted && (
            <div className="sm-pill-row">
              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title={`Quick Search${getShortcutHint(settings.utilities.keybinds, 'toggleCommandPalette')}`}
                onClick={() => setCommandPaletteOpen(!commandPaletteOpen)}
              >
                <Command size={14} />
              </button>

              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title={`Mini Floating Window${getShortcutHint(settings.utilities.keybinds, 'togglePip')}`}
                onClick={() => setPipOpen(!pipOpen)}
              >
                <PictureInPicture2 size={14} />
              </button>

              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title={`Cinema Mode${getShortcutHint(settings.utilities.keybinds, 'toggleCinema')}`}
                onClick={() =>
                  updatePolish({ cinemaMode: !settings.polish.cinemaMode })
                }
              >
                {settings.polish.cinemaMode ? (
                  <Minimize2 size={14} />
                ) : (
                  <Maximize2 size={14} />
                )}
              </button>

              <button
                type="button"
                className="sm-pill-btn"
                title={`Big Lyrics Stage${getShortcutHint(settings.utilities.keybinds, 'toggleStage')}`}
                onClick={() => setStageOpen(true)}
              >
                <Maximize2 size={13} />
                <span>Lyrics</span>
              </button>

              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title={`Welcome Tour & Help${getShortcutHint(settings.utilities.keybinds, 'toggleHelp')}`}
                onClick={() => setTourOpen(true, 0)}
              >
                <HelpCircle size={14} />
              </button>

              <button
                type="button"
                className="sm-pill-btn"
                title={`Open SuperMusic Settings${getShortcutHint(settings.utilities.keybinds, 'toggleDrawer')}`}
                onClick={() => {
                  const s = useSuperMusicStore.getState();
                  s.setSettingsPageOpen(!s.settingsPageOpen);
                }}
              >
                <span className="sm-pill-dot" />
                <SuperMusicLogo size={16} />
                <span>SuperMusic</span>
              </button>
            </div>
          )}
        </div>
      )}

      <OnboardingTour />
      {shortcutToast && (
        <div className="sm-shortcut-toast" role="status" aria-live="polite">
          <Sparkles size={13} />
          <span>{shortcutToast}</span>
        </div>
      )}
      <MaximizedStage />
      {commandPaletteOpen && <CommandPalette />}
      {shareCardOpen && <ShareCardModal />}
      <DocumentPipPortal />
    </div>
  );
}
