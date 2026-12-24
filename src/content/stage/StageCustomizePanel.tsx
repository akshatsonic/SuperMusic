import { useState } from 'react';
import {
  Activity,
  AlignCenter,
  AlignLeft,
  Disc3,
  Image as ImageIcon,
  LayoutPanelLeft,
  RotateCcw,
  Sparkles,
  Square,
  Type,
  X,
} from 'lucide-react';
import { DEFAULT_SETTINGS } from '../../shared/defaults';
import { LYRIC_FONT_META } from '../../lib/fonts/fontLoader';
import { useSuperMusicStore } from '../../shared/store';
import type {
  LyricFontId,
  StageArtworkStyle,
  StageBackgroundMode,
  StageLayoutMode,
  StageSettings,
  VisualizerId,
} from '../../shared/types';

type StudioTab = 'scene' | 'lyrics' | 'visuals' | 'layout';

const BG_MODES: Array<{ id: StageBackgroundMode; name: string }> = [
  { id: 'beat-heat', name: 'Beat & Heat' },
  { id: 'aurora-pulse', name: 'Aurora' },
  { id: 'vinyl-ember', name: 'Embers' },
  { id: 'album-blur', name: 'Blur' },
  { id: 'oled-void', name: 'OLED' },
];

const ENERGY_PRESETS = [
  { id: 'chill', label: 'Chill', beat: 0.65, heat: 0.7 },
  { id: 'balanced', label: 'Balanced', beat: 1.2, heat: 1.15 },
  { id: 'hype', label: 'Hype', beat: 1.65, heat: 1.5 },
  { id: 'overdrive', label: 'Max', beat: 2.0, heat: 2.0 },
] as const;

const ART_STYLES: Array<{
  id: StageArtworkStyle;
  label: string;
  Icon: typeof Square;
}> = [
  { id: 'glass', label: 'Glass', Icon: ImageIcon },
  { id: 'vinyl', label: 'Vinyl', Icon: Disc3 },
  { id: 'minimal', label: 'Square', Icon: Square },
];

const VIZ_STYLES: Array<{ id: VisualizerId; label: string }> = [
  { id: 'ambient-pulse', label: 'Pulse' },
  { id: 'spectrum-bars', label: 'Bars' },
  { id: 'silk-wave', label: 'Wave' },
  { id: 'orbital-rings', label: 'Orbital' },
];

interface MoodPreset {
  id: string;
  label: string;
  patch: Partial<StageSettings>;
  vizEnabled?: boolean;
  vizStyle?: VisualizerId;
}

const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'clean',
    label: 'Clean',
    patch: {
      backgroundMode: 'album-blur',
      backgroundDim: 0.45,
      beatReactivity: 0.65,
      heatSensitivity: 0.7,
      artworkStyle: 'glass',
      artworkBeatBounce: true,
      showBeatRings: false,
      showParticles: false,
      lyricGlow: false,
      blurInactiveLyrics: true,
      lyricAlign: 'left',
      lyricSpacing: 'normal',
      layout: 'split',
    },
    vizEnabled: false,
  },
  {
    id: 'oled',
    label: 'OLED',
    patch: {
      backgroundMode: 'oled-void',
      backgroundDim: 0.65,
      artworkStyle: 'minimal',
      artworkBeatBounce: false,
      showBeatRings: false,
      showParticles: false,
      lyricGlow: true,
      blurInactiveLyrics: true,
      lyricAlign: 'center',
      layout: 'split',
    },
    vizEnabled: false,
  },
  {
    id: 'vinyl',
    label: 'Vinyl',
    patch: {
      backgroundMode: 'vinyl-ember',
      beatReactivity: 0.85,
      heatSensitivity: 1.0,
      backgroundDim: 0.5,
      artworkStyle: 'vinyl',
      artworkBeatBounce: true,
      showBeatRings: false,
      showParticles: true,
      lyricFont: 'playfair',
      lyricGlow: true,
      layout: 'split',
    },
    vizEnabled: false,
  },
  {
    id: 'club',
    label: 'Club',
    patch: {
      backgroundMode: 'beat-heat',
      beatReactivity: 1.75,
      heatSensitivity: 1.65,
      backgroundDim: 0.35,
      artworkStyle: 'glass',
      artworkBeatBounce: true,
      showBeatRings: true,
      showParticles: true,
      showVisualizerInStage: true,
      lyricGlow: true,
      blurInactiveLyrics: false,
      layout: 'split',
    },
    vizEnabled: true,
    vizStyle: 'orbital-rings',
  },
];

function LayoutWireframe({ mode }: { mode: StageLayoutMode }) {
  return (
    <svg
      width="22"
      height="14"
      viewBox="0 0 26 16"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect
        x="0.75"
        y="0.75"
        width="24.5"
        height="14.5"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.4"
      />
      {mode === 'split' && (
        <>
          <rect x="3" y="3.5" width="8" height="9" rx="1.8" fill="currentColor" fillOpacity="0.88" />
          <rect x="13.5" y="4.5" width="9" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.55" />
          <rect x="13.5" y="7.5" width="7" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.88" />
          <rect x="13.5" y="10.5" width="8" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.4" />
        </>
      )}
      {mode === 'flipped' && (
        <>
          <rect x="15" y="3.5" width="8" height="9" rx="1.8" fill="currentColor" fillOpacity="0.88" />
          <rect x="3.5" y="4.5" width="9" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.55" />
          <rect x="3.5" y="7.5" width="7" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.88" />
          <rect x="3.5" y="10.5" width="8" height="1.8" rx="0.9" fill="currentColor" fillOpacity="0.4" />
        </>
      )}
      {mode === 'centered' && (
        <rect x="8.5" y="3" width="9" height="10" rx="2" fill="currentColor" fillOpacity="0.88" />
      )}
    </svg>
  );
}

function MiniToggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`sm-dock-toggle ${checked ? 'sm-dock-toggle--on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="sm-dock-toggle-dot" />
      <span>{label}</span>
    </button>
  );
}

export function StageCustomizePanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<StudioTab>('scene');
  const stage = useSuperMusicStore((s) => s.settings.stage);
  const visualizer = useSuperMusicStore((s) => s.settings.visualizer);
  const updateStage = useSuperMusicStore((s) => s.updateStage);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);

  const resetCurrentTab = () => {
    const def = DEFAULT_SETTINGS.stage;
    if (tab === 'scene') {
      updateStage({
        backgroundMode: def.backgroundMode,
        beatReactivity: def.beatReactivity,
        heatSensitivity: def.heatSensitivity,
        backgroundDim: def.backgroundDim,
        showBeatRings: def.showBeatRings,
        showParticles: def.showParticles,
      });
    } else if (tab === 'lyrics') {
      updateStage({
        lyricFont: def.lyricFont,
        lyricFontSize: def.lyricFontSize,
        lyricAlign: def.lyricAlign,
        lyricSpacing: def.lyricSpacing,
        lyricOffsetSec: def.lyricOffsetSec,
        lyricGlow: def.lyricGlow,
        blurInactiveLyrics: def.blurInactiveLyrics,
      });
    } else if (tab === 'visuals') {
      updateStage({
        showVisualizerInStage: def.showVisualizerInStage,
        artworkBeatBounce: def.artworkBeatBounce,
        showBeatRings: def.showBeatRings,
        showParticles: def.showParticles,
      });
      updateVisualizer({
        enabled: DEFAULT_SETTINGS.visualizer.enabled,
        active: DEFAULT_SETTINGS.visualizer.active,
        sensitivity: DEFAULT_SETTINGS.visualizer.sensitivity,
        opacity: DEFAULT_SETTINGS.visualizer.opacity,
      });
    } else {
      updateStage({
        layout: def.layout,
        artworkStyle: def.artworkStyle,
        autoHideControls: def.autoHideControls,
      });
    }
  };

  return (
    <aside
      className="sm-stage-dock"
      role="dialog"
      aria-label="Customize Stage"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header: tabs + presets + reset + close */}
      <div className="sm-dock-header">
        <div className="sm-dock-tabs" role="tablist" aria-label="Studio sections">
          {(
            [
              ['scene', 'Scene', Sparkles],
              ['lyrics', 'Lyrics', Type],
              ['visuals', 'Visuals', Activity],
              ['layout', 'Layout', LayoutPanelLeft],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`sm-dock-tab ${tab === id ? 'sm-dock-tab--active' : ''}`}
              onClick={() => setTab(id)}
            >
              <Icon size={12} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="sm-dock-presets" aria-label="Quick mood presets">
          {MOOD_PRESETS.map((preset) => {
            const active =
              stage.backgroundMode === preset.patch.backgroundMode &&
              stage.artworkStyle === preset.patch.artworkStyle;
            return (
              <button
                key={preset.id}
                type="button"
                className={`sm-dock-chip ${active ? 'sm-dock-chip--active' : ''}`}
                onClick={() => {
                  updateStage(preset.patch);
                  if (preset.vizEnabled !== undefined) {
                    updateVisualizer({
                      enabled: preset.vizEnabled,
                      ...(preset.vizStyle ? { active: preset.vizStyle } : {}),
                    });
                  }
                }}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="sm-dock-head-actions">
          <button
            type="button"
            className="sm-dock-icon-btn"
            title={`Reset ${tab} settings`}
            onClick={resetCurrentTab}
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className="sm-dock-icon-btn"
            title="Close Customize"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Stacked inspector rows: each category cleanly under the previous */}
      <div className="sm-dock-body">
        {tab === 'scene' && (
          <div className="sm-dock-rows">
            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Scene</span>
              <div className="sm-dock-inline-group">
                {BG_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`sm-dock-swatch ${
                      stage.backgroundMode === m.id ? 'sm-dock-swatch--active' : ''
                    }`}
                    onClick={() => updateStage({ backgroundMode: m.id })}
                  >
                    <span
                      className={`sm-dock-swatch-preview sm-bg-prev--${m.id}`}
                      aria-hidden="true"
                    />
                    <span className="sm-dock-swatch-name">{m.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Energy</span>
              <div className="sm-dock-inline-group">
                {ENERGY_PRESETS.map((p) => {
                  const active =
                    Math.abs(stage.beatReactivity - p.beat) < 0.08 &&
                    Math.abs(stage.heatSensitivity - p.heat) < 0.08;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`sm-dock-chip ${
                        active ? 'sm-dock-chip--active' : ''
                      }`}
                      onClick={() =>
                        updateStage({
                          beatReactivity: p.beat,
                          heatSensitivity: p.heat,
                        })
                      }
                    >
                      {p.label}
                    </button>
                  );
                })}
                <span className="sm-dock-sep" aria-hidden="true" />
                <MiniToggle
                  checked={stage.artworkBeatBounce}
                  label="Cover Bounce"
                  onChange={(artworkBeatBounce) =>
                    updateStage({ artworkBeatBounce })
                  }
                />
                <MiniToggle
                  checked={stage.showBeatRings !== false}
                  label="Circles"
                  onChange={(showBeatRings) => updateStage({ showBeatRings })}
                />
                <MiniToggle
                  checked={stage.showParticles !== false}
                  label="Bubbles"
                  onChange={(showParticles) => updateStage({ showParticles })}
                />
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Tuning</span>
              <div className="sm-dock-stacked-sliders">
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Beat</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={0}
                    max={2.0}
                    step={0.05}
                    value={stage.beatReactivity}
                    onChange={(e) =>
                      updateStage({ beatReactivity: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">
                    {Math.round(stage.beatReactivity * 100)}%
                  </span>
                </label>
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Heat</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={0}
                    max={2.0}
                    step={0.05}
                    value={stage.heatSensitivity}
                    onChange={(e) =>
                      updateStage({ heatSensitivity: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">
                    {Math.round(stage.heatSensitivity * 100)}%
                  </span>
                </label>
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Dim</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={0.15}
                    max={0.85}
                    step={0.05}
                    value={stage.backgroundDim}
                    onChange={(e) =>
                      updateStage({ backgroundDim: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">
                    {Math.round(stage.backgroundDim * 100)}%
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {tab === 'lyrics' && (
          <div className="sm-dock-rows">
            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Font</span>
              <div className="sm-dock-inline-group">
                {(Object.keys(LYRIC_FONT_META) as LyricFontId[]).map((fontId) => {
                  const meta = LYRIC_FONT_META[fontId];
                  return (
                    <button
                      key={fontId}
                      type="button"
                      className={`sm-dock-font ${
                        stage.lyricFont === fontId ? 'sm-dock-font--active' : ''
                      }`}
                      onClick={() => updateStage({ lyricFont: fontId })}
                    >
                      <span
                        className="sm-dock-font-sample"
                        style={{ fontFamily: meta.cssFamily }}
                      >
                        Aa
                      </span>
                      <span className="sm-dock-font-name">{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Style</span>
              <div className="sm-dock-inline-group">
                <button
                  type="button"
                  title="Left Align"
                  className={`sm-dock-chip ${
                    stage.lyricAlign === 'left' ? 'sm-dock-chip--active' : ''
                  }`}
                  onClick={() => updateStage({ lyricAlign: 'left' })}
                >
                  <AlignLeft size={12} />
                </button>
                <button
                  type="button"
                  title="Center Align"
                  className={`sm-dock-chip ${
                    stage.lyricAlign === 'center' ? 'sm-dock-chip--active' : ''
                  }`}
                  onClick={() => updateStage({ lyricAlign: 'center' })}
                >
                  <AlignCenter size={12} />
                </button>
                {(['compact', 'normal', 'airy'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`sm-dock-chip ${
                      stage.lyricSpacing === sp ? 'sm-dock-chip--active' : ''
                    }`}
                    style={{ textTransform: 'capitalize' }}
                    onClick={() => updateStage({ lyricSpacing: sp })}
                  >
                    {sp}
                  </button>
                ))}
                <MiniToggle
                  checked={stage.lyricGlow}
                  label="Glow"
                  onChange={(lyricGlow) => updateStage({ lyricGlow })}
                />
                <MiniToggle
                  checked={stage.blurInactiveLyrics}
                  label="Blur"
                  onChange={(blurInactiveLyrics) =>
                    updateStage({ blurInactiveLyrics })
                  }
                />
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Timing</span>
              <div className="sm-dock-stacked-sliders">
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Size</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={20}
                    max={46}
                    step={1}
                    value={stage.lyricFontSize}
                    onChange={(e) =>
                      updateStage({ lyricFontSize: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">{stage.lyricFontSize}px</span>
                </label>
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Sync</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={-2.0}
                    max={2.0}
                    step={0.1}
                    value={stage.lyricOffsetSec}
                    onChange={(e) =>
                      updateStage({ lyricOffsetSec: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">
                    {stage.lyricOffsetSec > 0
                      ? `+${stage.lyricOffsetSec.toFixed(1)}s`
                      : `${stage.lyricOffsetSec.toFixed(1)}s`}
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {tab === 'visuals' && (
          <div className="sm-dock-rows">
            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Toggles</span>
              <div className="sm-dock-inline-group">
                <MiniToggle
                  checked={visualizer.enabled}
                  label="Music Visuals"
                  onChange={(enabled) => updateVisualizer({ enabled })}
                />
                <MiniToggle
                  checked={stage.showVisualizerInStage}
                  label="On Artwork"
                  onChange={(showVisualizerInStage) =>
                    updateStage({ showVisualizerInStage })
                  }
                />
                <MiniToggle
                  checked={stage.artworkBeatBounce}
                  label="Beat Bounce"
                  onChange={(artworkBeatBounce) =>
                    updateStage({ artworkBeatBounce })
                  }
                />
                <MiniToggle
                  checked={stage.showBeatRings !== false}
                  label="Circles"
                  onChange={(showBeatRings) => updateStage({ showBeatRings })}
                />
                <MiniToggle
                  checked={stage.showParticles !== false}
                  label="Bubbles"
                  onChange={(showParticles) => updateStage({ showParticles })}
                />
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Style</span>
              <div className="sm-dock-inline-group">
                {VIZ_STYLES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`sm-dock-chip ${
                      visualizer.enabled && visualizer.active === v.id
                        ? 'sm-dock-chip--active'
                        : ''
                    }`}
                    onClick={() => {
                      updateVisualizer({ active: v.id, enabled: true });
                      updateStage({ showVisualizerInStage: true });
                    }}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Strength</span>
              <div className="sm-dock-stacked-sliders">
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Sensitivity</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={0.3}
                    max={2.0}
                    step={0.05}
                    value={visualizer.sensitivity}
                    onChange={(e) =>
                      updateVisualizer({ sensitivity: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">
                    {Math.round(visualizer.sensitivity * 100)}%
                  </span>
                </label>
                <label className="sm-dock-inline-slider">
                  <span className="sm-dock-slider-lbl">Opacity</span>
                  <input
                    className="sm-range"
                    type="range"
                    min={0.2}
                    max={1.0}
                    step={0.05}
                    value={visualizer.opacity}
                    onChange={(e) =>
                      updateVisualizer({ opacity: Number(e.target.value) })
                    }
                  />
                  <span className="sm-dock-slider-num">
                    {Math.round(visualizer.opacity * 100)}%
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {tab === 'layout' && (
          <div className="sm-dock-rows">
            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Layout</span>
              <div className="sm-dock-inline-group">
                {(
                  [
                    ['split', 'Art Left'],
                    ['flipped', 'Lyrics Left'],
                    ['centered', 'Focused'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    className={`sm-dock-layout-btn ${
                      stage.layout === mode ? 'sm-dock-layout-btn--active' : ''
                    }`}
                    onClick={() => updateStage({ layout: mode })}
                  >
                    <LayoutWireframe mode={mode} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Artwork</span>
              <div className="sm-dock-inline-group">
                {ART_STYLES.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={`sm-dock-chip ${
                      stage.artworkStyle === id ? 'sm-dock-chip--active' : ''
                    }`}
                    onClick={() => updateStage({ artworkStyle: id })}
                  >
                    <Icon size={12} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sm-dock-row-item">
              <span className="sm-dock-row-label">Controls</span>
              <div className="sm-dock-inline-group">
                <MiniToggle
                  checked={stage.autoHideControls}
                  label="Auto-hide bar"
                  onChange={(autoHideControls) =>
                    updateStage({ autoHideControls })
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
