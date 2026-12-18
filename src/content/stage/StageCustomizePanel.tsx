import { RotateCcw, X } from 'lucide-react';
import { LYRIC_FONT_META } from '../../lib/fonts/fontLoader';
import { useSuperMusicStore } from '../../shared/store';
import type {
  LyricFontId,
  StageArtworkStyle,
  StageBackgroundMode,
  StageLayoutMode,
  VisualizerId,
} from '../../shared/types';

const BG_MODES: Array<{ id: StageBackgroundMode; name: string; desc: string }> = [
  { id: 'beat-heat', name: 'Beat & Heat', desc: 'Pulses & shifts to energy' },
  { id: 'aurora-pulse', name: 'Aurora Waves', desc: 'Sweeping frequency silk' },
  { id: 'vinyl-ember', name: 'Ember Glow', desc: 'Heat-reactive particles' },
  { id: 'album-blur', name: 'Classic Blur', desc: 'Calm frosted album art' },
  { id: 'oled-void', name: 'OLED Void', desc: 'Pure black + beat halo' },
];

const LAYOUT_MODES: Array<{ id: StageLayoutMode; label: string }> = [
  { id: 'split', label: 'Art Left' },
  { id: 'flipped', label: 'Lyrics Left' },
  { id: 'centered', label: 'Art Focus' },
];

const ART_STYLES: Array<{ id: StageArtworkStyle; label: string }> = [
  { id: 'glass', label: 'Rounded Glass' },
  { id: 'vinyl', label: 'Spinning Vinyl' },
  { id: 'minimal', label: 'Clean Square' },
];

const VIZ_STYLES: Array<{ id: VisualizerId; label: string }> = [
  { id: 'ambient-pulse', label: 'Pulse' },
  { id: 'spectrum-bars', label: 'Bars' },
  { id: 'silk-wave', label: 'Wave' },
  { id: 'orbital-rings', label: 'Orbital' },
];

function StageToggle({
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

const ENERGY_PRESETS = [
  { id: 'chill', label: 'Chill', beat: 0.65, heat: 0.7 },
  { id: 'balanced', label: 'Balanced', beat: 1.2, heat: 1.15 },
  { id: 'hype', label: 'Hype', beat: 1.65, heat: 1.5 },
  { id: 'overdrive', label: 'Overdrive', beat: 2.0, heat: 2.0 },
] as const;

export function StageCustomizePanel({ onClose }: { onClose: () => void }) {
  const stage = useSuperMusicStore((s) => s.settings.stage);
  const visualizer = useSuperMusicStore((s) => s.settings.visualizer);
  const updateStage = useSuperMusicStore((s) => s.updateStage);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);

  return (
    <aside
      className="sm-stage-customizer"
      role="dialog"
      aria-label="Customize Stage"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sm-header">
        <div className="sm-brand">
          <span className="sm-brand-title">Stage Studio</span>
          <span className="sm-brand-sub">Live visual tuning</span>
        </div>
        <button
          type="button"
          className="sm-icon-btn"
          title="Close Studio"
          onClick={onClose}
        >
          <X size={14} />
        </button>
      </div>

      <div className="sm-body">
        <div>
          <div className="sm-section-label">Background & Energy</div>
          <div className="sm-card-grid">
            {BG_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`sm-choice-card ${
                  stage.backgroundMode === m.id ? 'sm-choice-card--active' : ''
                }`}
                onClick={() => updateStage({ backgroundMode: m.id })}
              >
                <span className="sm-choice-title">{m.name}</span>
                <span className="sm-choice-desc">{m.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {(stage.backgroundMode === 'beat-heat' ||
          stage.backgroundMode === 'aurora-pulse' ||
          stage.backgroundMode === 'vinyl-ember' ||
          stage.backgroundMode === 'oled-void') && (
          <>
            <div>
              <div className="sm-section-label">Energy Preset</div>
              <div className="sm-pill-chips">
                {ENERGY_PRESETS.map((p) => {
                  const active =
                    Math.abs(stage.beatReactivity - p.beat) < 0.08 &&
                    Math.abs(stage.heatSensitivity - p.heat) < 0.08;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`sm-chip ${active ? 'sm-chip--active' : ''}`}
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
              </div>
            </div>

            <div className="sm-slider-group">
              <div className="sm-slider-header">
                <span>Beat Reactivity</span>
                <span className="sm-slider-val">
                  {Math.round(stage.beatReactivity * 100)}%
                </span>
              </div>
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
            </div>

            <div className="sm-slider-group">
              <div className="sm-slider-header">
                <span>Heat Sensitivity</span>
                <span className="sm-slider-val">
                  {Math.round(stage.heatSensitivity * 100)}%
                </span>
              </div>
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
            </div>
          </>
        )}

        <div className="sm-slider-group">
          <div className="sm-slider-header">
            <span>Backdrop Dim</span>
            <span className="sm-slider-val">
              {Math.round(stage.backgroundDim * 100)}%
            </span>
          </div>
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
        </div>

        <div>
          <div className="sm-section-label">Lyrics Font</div>
          <div className="sm-card-grid">
            {(Object.keys(LYRIC_FONT_META) as LyricFontId[]).map((fontId) => {
              const meta = LYRIC_FONT_META[fontId];
              return (
                <button
                  key={fontId}
                  type="button"
                  className={`sm-choice-card ${
                    stage.lyricFont === fontId ? 'sm-choice-card--active' : ''
                  }`}
                  onClick={() => updateStage({ lyricFont: fontId })}
                >
                  <span
                    className="sm-choice-title"
                    style={{ fontFamily: meta.cssFamily }}
                  >
                    {meta.label}
                  </span>
                  <span className="sm-choice-desc">{meta.preview}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sm-slider-group">
          <div className="sm-slider-header">
            <span>Lyric Font Size</span>
            <span className="sm-slider-val">{stage.lyricFontSize}px</span>
          </div>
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
        </div>

        <div>
          <div className="sm-section-label">Alignment & Line Spacing</div>
          <div className="sm-pill-chips">
            {(['left', 'center'] as const).map((align) => (
              <button
                key={align}
                type="button"
                className={`sm-chip ${
                  stage.lyricAlign === align ? 'sm-chip--active' : ''
                }`}
                onClick={() => updateStage({ lyricAlign: align })}
              >
                {align === 'left' ? 'Left Align' : 'Center Align'}
              </button>
            ))}
            {(['compact', 'normal', 'airy'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                className={`sm-chip ${
                  stage.lyricSpacing === sp ? 'sm-chip--active' : ''
                }`}
                style={{ textTransform: 'capitalize' }}
                onClick={() => updateStage({ lyricSpacing: sp })}
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        <div className="sm-slider-group">
          <div className="sm-slider-header">
            <span>Lyric Sync Offset</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span className="sm-slider-val">
                {stage.lyricOffsetSec > 0
                  ? `+${stage.lyricOffsetSec.toFixed(1)}s`
                  : `${stage.lyricOffsetSec.toFixed(1)}s`}
              </span>
              {stage.lyricOffsetSec !== 0 && (
                <button
                  type="button"
                  title="Reset sync offset"
                  onClick={() => updateStage({ lyricOffsetSec: 0 })}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#c084fc',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex',
                  }}
                >
                  <RotateCcw size={11} />
                </button>
              )}
            </div>
          </div>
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
        </div>

        <div className="sm-row">
          <div className="sm-row-text">
            <span className="sm-row-title">Active Lyric Glow</span>
            <span className="sm-row-sub">Illuminate current sung line</span>
          </div>
          <StageToggle
            label="Active Lyric Glow"
            checked={stage.lyricGlow}
            onChange={(lyricGlow) => updateStage({ lyricGlow })}
          />
        </div>

        <div className="sm-row">
          <div className="sm-row-text">
            <span className="sm-row-title">Blur Upcoming Lines</span>
            <span className="sm-row-sub">Depth-of-field lyric focus</span>
          </div>
          <StageToggle
            label="Blur Upcoming Lines"
            checked={stage.blurInactiveLyrics}
            onChange={(blurInactiveLyrics) =>
              updateStage({ blurInactiveLyrics })
            }
          />
        </div>

        <div>
          <div className="sm-section-label">Stage Layout & Artwork</div>
          <div className="sm-pill-chips" style={{ marginBottom: '8px' }}>
            {LAYOUT_MODES.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`sm-chip ${
                  stage.layout === l.id ? 'sm-chip--active' : ''
                }`}
                onClick={() => updateStage({ layout: l.id })}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div className="sm-pill-chips">
            {ART_STYLES.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`sm-chip ${
                  stage.artworkStyle === a.id ? 'sm-chip--active' : ''
                }`}
                onClick={() => updateStage({ artworkStyle: a.id })}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sm-row">
          <div className="sm-row-text">
            <span className="sm-row-title">Artwork Beat Bounce</span>
            <span className="sm-row-sub">Subtle scale pulse on bass hits</span>
          </div>
          <StageToggle
            label="Artwork Beat Bounce"
            checked={stage.artworkBeatBounce}
            onChange={(artworkBeatBounce) => updateStage({ artworkBeatBounce })}
          />
        </div>

        <div className="sm-row">
          <div className="sm-row-text">
            <span className="sm-row-title">Artwork Visualizer</span>
            <span className="sm-row-sub">Overlay audio visualizer on cover</span>
          </div>
          <StageToggle
            label="Artwork Visualizer"
            checked={stage.showVisualizerInStage}
            onChange={(showVisualizerInStage) =>
              updateStage({ showVisualizerInStage })
            }
          />
        </div>

        {stage.showVisualizerInStage && (
          <div className="sm-pill-chips">
            {VIZ_STYLES.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`sm-chip ${
                  visualizer.enabled && visualizer.active === v.id
                    ? 'sm-chip--active'
                    : ''
                }`}
                onClick={() =>
                  updateVisualizer({ active: v.id, enabled: true })
                }
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        <div className="sm-row">
          <div className="sm-row-text">
            <span className="sm-row-title">Auto-Hide Transport Bar</span>
            <span className="sm-row-sub">Fade controls after 3.5s idle</span>
          </div>
          <StageToggle
            label="Auto-Hide Transport Bar"
            checked={stage.autoHideControls}
            onChange={(autoHideControls) => updateStage({ autoHideControls })}
          />
        </div>
      </div>
    </aside>
  );
}
