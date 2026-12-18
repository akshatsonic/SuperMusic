import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Command,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Palette,
  PanelRightOpen,
  PictureInPicture2,
  Search,
  Sparkles,
  Timer,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { oklchToCss } from '../../lib/color/oklch';
import {
  EQ_BAND_LABELS,
  VIBE_PRESETS,
} from '../../shared/defaults';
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

type DrawerTab = 'theme' | 'audio' | 'polish' | 'tools';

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
  const audioEngine = useAudioEngine();
  const [tab, setTab] = useState<DrawerTab>('theme');
  const [nowMs, setNowMs] = useState(Date.now());
  const [nativeNavMounted, setNativeNavMounted] = useState(() =>
    Boolean(document.getElementById('sm-nav-embed'))
  );

  const settings = useSuperMusicStore((s) => s.settings);
  const palette = useSuperMusicStore((s) => s.palette);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const open = useSuperMusicStore((s) => s.drawerOpen);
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!useSuperMusicStore.getState().commandPaletteOpen);
        return;
      }

      if (e.key === 'Escape') {
        const s = useSuperMusicStore.getState();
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
        if (s.settings.polish.cinemaMode) {
          updatePolish({ cinemaMode: false });
        }
        return;
      }

      if (inInput) return;

      if (e.shiftKey && e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setStageOpen(!useSuperMusicStore.getState().stageOpen);
      } else if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setOpen(!useSuperMusicStore.getState().drawerOpen);
      } else if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPipOpen(!useSuperMusicStore.getState().pipOpen);
      } else if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        updatePolish({
          cinemaMode: !useSuperMusicStore.getState().settings.polish.cinemaMode,
        });
      } else if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        updateVisualizer({
          enabled: !useSuperMusicStore.getState().settings.visualizer.enabled,
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    closeShareCard,
    setCommandPaletteOpen,
    setPipOpen,
    setStageOpen,
    updatePolish,
    updateVisualizer,
    setOpen,
  ]);

  useEffect(() => {
    if (!settings.utilities.sleepTimer.active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [settings.utilities.sleepTimer.active]);

  const accentCss = useMemo(
    () => oklchToCss(0.68, Math.max(0.12, palette.vibrant.c), palette.vibrant.h),
    [palette.vibrant]
  );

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
    <div style={{ '--sm-accent': accentCss } as React.CSSProperties}>
      {!stageOpen && (
        <div
          className={`sm-root ${
            !nativeNavMounted && !open ? 'sm-root--fallback-bottom' : ''
          }`}
        >
          {open && (
            <div
              className="sm-drawer"
              role="dialog"
              aria-label="SuperMusic Command Center"
            >
              <div className="sm-header">
                <div className="sm-brand">
                  <div className="sm-brand-badge">
                    <Sparkles size={14} />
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
                    title="HyperOS Floating Desktop Pill (Alt+P)"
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
                    title="Maximize Stage (Shift+F)"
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
                    title="Open Side Player"
                    onClick={() =>
                      void sendRuntimeMessage({ type: 'OPEN_SIDE_PANEL' })
                    }
                  >
                    <PanelRightOpen size={14} />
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

              <div className="sm-tabs">
                {(
                  [
                    ['theme', 'Theme', Palette],
                    ['audio', 'Audio', Activity],
                    ['polish', 'Polish', Wand2],
                    ['tools', 'Tools', Wrench],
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
                        <span className="sm-row-title">Cinema Mode (Alt+C)</span>
                        <span className="sm-row-sub">
                          Hide nav & sidebar in player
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
                          Audio Visualizer (Alt+V)
                        </span>
                        <span className="sm-row-sub">60fps Web Audio overlay</span>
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
                          Loudness Normalization
                        </span>
                        <span className="sm-row-sub">
                          Gentle dynamic compressor
                        </span>
                      </div>
                      <Toggle
                        label="Loudness Normalization"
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
                        <span className="sm-row-title">Ad & Promo Blocker</span>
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
                  </>
                )}

                {tab === 'tools' && (
                  <>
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
                      Open Maximized Stage (Shift+F)
                    </button>

                    <button
                      type="button"
                      className="sm-action-btn"
                      onClick={() => {
                        window.location.href = 'supermusic-island://show';
                      }}
                    >
                      <Monitor size={14} />
                      Launch Windows Desktop Island
                    </button>

                    <button
                      type="button"
                      className="sm-action-btn"
                      onClick={() => setPipOpen(!pipOpen)}
                    >
                      <PictureInPicture2 size={14} />
                      {pipOpen ? 'Close Mini-Player' : 'Pop-out Mini-Player (Alt+P)'}
                    </button>

                    <button
                      type="button"
                      className="sm-action-btn"
                      onClick={() =>
                        void sendRuntimeMessage({ type: 'OPEN_SIDE_PANEL' })
                      }
                    >
                      <PanelRightOpen size={14} />
                      Open Side Panel Mini-Player
                    </button>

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
            </div>
          )}

          {!nativeNavMounted && (
            <div className="sm-pill-row">
              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title="Command Palette (Ctrl+K)"
                onClick={() => setCommandPaletteOpen(!commandPaletteOpen)}
              >
                <Command size={14} />
              </button>

              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title="Always-on-Top Mini-Player (Alt+P)"
                onClick={() => setPipOpen(!pipOpen)}
              >
                <PictureInPicture2 size={14} />
              </button>

              <button
                type="button"
                className="sm-pill-btn sm-pill-btn--icon"
                title="Toggle Cinema Mode (Alt+C)"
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
                title="Expand Lyrics Stage (Shift+F)"
                onClick={() => setStageOpen(true)}
              >
                <Maximize2 size={13} />
                <span>Stage</span>
              </button>

              <button
                type="button"
                className="sm-pill-btn"
                title="SuperMusic Controls (Alt+S)"
                onClick={() => setOpen(!open)}
              >
                <span className="sm-pill-dot" />
                <Sparkles size={13} />
                <span>SuperMusic</span>
              </button>
            </div>
          )}
        </div>
      )}

      <MaximizedStage />
      {commandPaletteOpen && <CommandPalette />}
      {shareCardOpen && <ShareCardModal />}
      <DocumentPipPortal />
    </div>
  );
}
