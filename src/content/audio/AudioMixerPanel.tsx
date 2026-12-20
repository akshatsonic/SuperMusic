import { AudioLines, RotateCcw, X } from 'lucide-react';
import { formatSemitones } from '../../lib/audio/pitchShifter';
import { EQ_BAND_LABELS, VIBE_PRESETS } from '../../shared/defaults';
import { useSuperMusicStore } from '../../shared/store';
import type {
  AudioSettings,
  EqPresetId,
  VibeModeId,
} from '../../shared/types';

export function isAudioMixerModified(audio: AudioSettings): boolean {
  return (
    Math.abs(audio.pitchSemitones) >= 0.01 ||
    Math.abs(audio.playbackRate - 1) >= 0.005 ||
    audio.reverbMix > 0.01 ||
    Math.abs(audio.stereoWidth - 1) >= 0.02 ||
    audio.eqEnabled ||
    !audio.preservesPitch
  );
}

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

const VIBE_ORDER: VibeModeId[] = [
  'normal',
  'slowed-reverb',
  'nightcore',
  'concert-hall',
  'studio',
];

const AUDIO_MIXER_CSS = /* css */ `
  .sm-mixer {
    color: #f4f4f5;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    border-radius: 18px;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(12 12 18 / 0.88);
    backdrop-filter: blur(22px) saturate(165%);
    -webkit-backdrop-filter: blur(22px) saturate(165%);
    box-shadow: 0 22px 60px rgb(0 0 0 / 0.62);
    overflow: hidden;
    pointer-events: auto;
    user-select: none;
  }

  .sm-mixer *,
  .sm-mixer *::before,
  .sm-mixer *::after {
    box-sizing: border-box;
    font-family: inherit;
  }

  .sm-mixer--dock {
    position: fixed;
    left: 32px;
    right: 32px;
    bottom: 118px;
    z-index: 2147483150;
    max-width: 1180px;
    margin: 0 auto;
    animation: sm-mixer-in 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sm-mixer--popover {
    position: absolute;
    top: 54px;
    right: 14px;
    z-index: 20;
    width: min(576px, calc(100% - 28px));
    max-height: calc(100% - 66px);
    display: flex;
    flex-direction: column;
    animation: sm-mixer-in 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes sm-mixer-in {
    from {
      opacity: 0;
      transform: translateY(6px) scale(0.99);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  .sm-mixer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border-bottom: 1px solid rgb(255 255 255 / 0.09);
    background: rgb(255 255 255 / 0.025);
    flex-shrink: 0;
  }

  .sm-mixer-title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    font-weight: 700;
    color: #ffffff;
    white-space: nowrap;
  }

  .sm-mixer-title svg {
    color: var(--sm-accent, #e2e8f0);
  }

  .sm-mixer-vibes {
    display: flex;
    align-items: center;
    gap: 5px;
    overflow-x: auto;
    scrollbar-width: none;
    flex: 1;
    justify-content: center;
    min-width: 0;
  }

  .sm-mixer-vibes::-webkit-scrollbar {
    display: none;
  }

  .sm-mixer--popover .sm-mixer-vibes {
    display: none;
  }

  .sm-mixer-vibes-row {
    display: flex;
    flex-wrap: nowrap;
    gap: 5px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .sm-mixer-vibes-row::-webkit-scrollbar {
    display: none;
  }

  .sm-mixer-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  .sm-mixer-icon-btn {
    width: 28px;
    height: 28px;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.12);
    background: rgb(255 255 255 / 0.06);
    color: rgb(255 255 255 / 0.78);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 140ms ease, color 140ms ease;
  }

  .sm-mixer-icon-btn:hover {
    background: rgb(255 255 255 / 0.16);
    color: #ffffff;
  }

  .sm-mixer-body {
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 11px;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: rgb(255 255 255 / 0.2) transparent;
  }

  .sm-mixer-body::-webkit-scrollbar {
    width: 6px;
  }

  .sm-mixer-body::-webkit-scrollbar-thumb {
    background: rgb(255 255 255 / 0.2);
    border-radius: 999px;
  }

  .sm-mixer--popover .sm-mixer-body {
    padding: 9px 12px 10px;
    gap: 8px;
  }

  .sm-mixer-chip {
    height: 26px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid rgb(255 255 255 / 0.11);
    background: rgb(255 255 255 / 0.05);
    color: rgb(255 255 255 / 0.78);
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: background 130ms ease, border-color 130ms ease, color 130ms ease;
  }

  .sm-mixer--popover .sm-mixer-chip {
    height: 24px;
    padding: 0 8px;
    font-size: 10.5px;
  }

  .sm-mixer-chip:hover {
    background: rgb(255 255 255 / 0.12);
    color: #ffffff;
  }

  .sm-mixer-chip--active {
    border-color: color-mix(in srgb, var(--sm-accent, #e2e8f0) 65%, transparent);
    background: color-mix(in srgb, var(--sm-accent, #e2e8f0) 20%, transparent);
    color: #ffffff;
  }

  .sm-mixer-sliders {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px 22px;
    align-items: end;
  }

  .sm-mixer--popover .sm-mixer-sliders {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 16px;
  }

  .sm-mixer-slider {
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
  }

  .sm-mixer-slider-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    color: rgb(255 255 255 / 0.72);
  }

  .sm-mixer-val {
    font-size: 11px;
    font-weight: 700;
    color: #ffffff;
    font-variant-numeric: tabular-nums;
    background: transparent;
    border: none;
    padding: 0;
    cursor: pointer;
  }

  .sm-mixer-val--reset {
    color: var(--sm-accent, #e2e8f0);
  }

  .sm-mixer-range {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 4px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.16);
    outline: none;
    cursor: pointer;
    accent-color: var(--sm-accent, #e2e8f0);
  }

  .sm-mixer-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--sm-accent, #e2e8f0);
    border: 2px solid #09090b;
    cursor: pointer;
  }

  .sm-mixer-range::-moz-range-thumb {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--sm-accent, #e2e8f0);
    border: 2px solid #09090b;
    cursor: pointer;
  }

  .sm-mixer-eq-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: nowrap;
    padding-top: 8px;
    border-top: 1px solid rgb(255 255 255 / 0.08);
    overflow-x: auto;
    scrollbar-width: none;
  }

  .sm-mixer-eq-row::-webkit-scrollbar {
    display: none;
  }

  .sm-mixer-eq-controls {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 4px;
    flex-shrink: 0;
  }

  .sm-mixer-eq-grid {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 4px;
    padding: 8px 6px 4px;
    border-radius: 12px;
    background: rgb(255 255 255 / 0.035);
    border: 1px solid rgb(255 255 255 / 0.08);
  }

  .sm-mixer-eq-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .sm-mixer-eq-num {
    font-size: 9px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: rgb(255 255 255 / 0.58);
  }

  .sm-mixer-eq-slider {
    -webkit-appearance: none;
    appearance: none;
    writing-mode: vertical-lr;
    direction: rtl;
    width: 16px;
    height: 68px;
    background: transparent;
    cursor: pointer;
    accent-color: var(--sm-accent, #e2e8f0);
  }

  .sm-mixer-eq-slider::-webkit-slider-runnable-track {
    width: 4px;
    height: 100%;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.18);
  }

  .sm-mixer-eq-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 12px;
    height: 12px;
    margin-left: -4px;
    border-radius: 50%;
    background: var(--sm-accent, #e2e8f0);
    border: 2px solid #09090b;
    cursor: pointer;
  }

  .sm-mixer-eq-slider::-moz-range-track {
    width: 4px;
    height: 100%;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.18);
  }

  .sm-mixer-eq-slider::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--sm-accent, #e2e8f0);
    border: 2px solid #09090b;
    cursor: pointer;
  }

  .sm-mixer--popover .sm-mixer-eq-slider {
    height: 54px;
  }

  .sm-mixer-eq-freq {
    font-size: 9px;
    font-weight: 600;
    color: rgb(255 255 255 / 0.55);
  }

  .sm-mixer-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--sm-accent, #e2e8f0);
    box-shadow: 0 0 8px var(--sm-accent, #e2e8f0);
    flex-shrink: 0;
  }

  @media (max-width: 760px) {
    .sm-mixer--dock {
      left: 14px;
      right: 14px;
      bottom: 108px;
    }
    .sm-mixer-sliders {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
`;

export function AudioMixerPanel({
  variant,
  onClose,
  onWakeAudio,
}: {
  variant: 'dock' | 'popover';
  onClose: () => void;
  onWakeAudio?: () => void;
}) {
  const audio = useSuperMusicStore((s) => s.settings.audio);
  const updateAudio = useSuperMusicStore((s) => s.updateAudio);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const setEqBand = useSuperMusicStore((s) => s.setEqBand);

  const stopEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const resetAll = () => {
    onWakeAudio?.();
    applyVibeMode('normal');
    applyEqPreset('flat');
    updateAudio({ eqEnabled: false, pitchSemitones: 0 });
  };

  const vibeChips = VIBE_ORDER.map((mode) => (
    <button
      key={mode}
      type="button"
      className={`sm-mixer-chip ${
        audio.vibeMode === mode ? 'sm-mixer-chip--active' : ''
      }`}
      onClick={() => {
        onWakeAudio?.();
        applyVibeMode(mode);
      }}
    >
      {VIBE_PRESETS[mode].label}
    </button>
  ));

  return (
    <div
      className={`sm-mixer sm-mixer--${variant}`}
      role="dialog"
      aria-label="Audio Mixer"
      onClick={stopEvent}
      onMouseDown={stopEvent}
      onPointerDown={stopEvent}
    >
      <style>{AUDIO_MIXER_CSS}</style>

      <div className="sm-mixer-head">
        <div className="sm-mixer-title">
          <AudioLines size={14} />
          <span>Mixer</span>
        </div>

        <div className="sm-mixer-vibes">{vibeChips}</div>

        <div className="sm-mixer-actions">
          <button
            type="button"
            className="sm-mixer-icon-btn"
            title="Reset mixer to default"
            aria-label="Reset mixer"
            onClick={resetAll}
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className="sm-mixer-icon-btn"
            title="Close Mixer"
            aria-label="Close Mixer"
            onClick={onClose}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="sm-mixer-body">
        {variant === 'popover' && (
          <div className="sm-mixer-vibes-row">{vibeChips}</div>
        )}

        <div className="sm-mixer-sliders">
          <div className="sm-mixer-slider">
            <div className="sm-mixer-slider-top">
              <span>Pitch</span>
              <button
                type="button"
                className={`sm-mixer-val ${
                  audio.pitchSemitones !== 0 ? 'sm-mixer-val--reset' : ''
                }`}
                title="Click to reset pitch to 0 st"
                onClick={() => updateAudio({ pitchSemitones: 0 })}
              >
                {formatSemitones(audio.pitchSemitones)}
              </button>
            </div>
            <input
              type="range"
              className="sm-mixer-range"
              min={-12}
              max={12}
              step={0.5}
              value={audio.pitchSemitones}
              aria-label="Pitch shift in semitones"
              onChange={(e) => {
                onWakeAudio?.();
                updateAudio({ pitchSemitones: Number(e.target.value) });
              }}
            />
          </div>

          <div className="sm-mixer-slider">
            <div className="sm-mixer-slider-top">
              <span>Speed</span>
              <button
                type="button"
                className={`sm-mixer-val ${
                  Math.abs(audio.playbackRate - 1) >= 0.005
                    ? 'sm-mixer-val--reset'
                    : ''
                }`}
                title="Click to reset speed to 1.00x"
                onClick={() => updateAudio({ playbackRate: 1.0 })}
              >
                {audio.playbackRate.toFixed(2)}x
              </button>
            </div>
            <input
              type="range"
              className="sm-mixer-range"
              min={0.65}
              max={1.5}
              step={0.01}
              value={audio.playbackRate}
              aria-label="Playback speed"
              onChange={(e) =>
                updateAudio({ playbackRate: Number(e.target.value) })
              }
            />
          </div>

          <div className="sm-mixer-slider">
            <div className="sm-mixer-slider-top">
              <span>Reverb</span>
              <button
                type="button"
                className={`sm-mixer-val ${
                  audio.reverbMix > 0.01 ? 'sm-mixer-val--reset' : ''
                }`}
                title="Click to reset reverb"
                onClick={() => updateAudio({ reverbMix: 0 })}
              >
                {Math.round(audio.reverbMix * 100)}%
              </button>
            </div>
            <input
              type="range"
              className="sm-mixer-range"
              min={0}
              max={0.8}
              step={0.02}
              value={audio.reverbMix}
              aria-label="Spatial reverb mix"
              onChange={(e) => {
                onWakeAudio?.();
                updateAudio({ reverbMix: Number(e.target.value) });
              }}
            />
          </div>

          <div className="sm-mixer-slider">
            <div className="sm-mixer-slider-top">
              <span>Width</span>
              <button
                type="button"
                className={`sm-mixer-val ${
                  Math.abs(audio.stereoWidth - 1) >= 0.02
                    ? 'sm-mixer-val--reset'
                    : ''
                }`}
                title="Click to reset stereo width"
                onClick={() => updateAudio({ stereoWidth: 1.0 })}
              >
                {Math.round(audio.stereoWidth * 100)}%
              </button>
            </div>
            <input
              type="range"
              className="sm-mixer-range"
              min={0.5}
              max={1.8}
              step={0.05}
              value={audio.stereoWidth}
              aria-label="Stereo width"
              onChange={(e) => {
                onWakeAudio?.();
                updateAudio({ stereoWidth: Number(e.target.value) });
              }}
            />
          </div>
        </div>

        <div className="sm-mixer-eq-row">
          <div className="sm-mixer-eq-controls">
            <button
              type="button"
              className={`sm-mixer-chip ${
                audio.eqEnabled ? 'sm-mixer-chip--active' : ''
              }`}
              aria-pressed={audio.eqEnabled}
              onClick={() => {
                onWakeAudio?.();
                updateAudio({ eqEnabled: !audio.eqEnabled });
              }}
            >
              {audio.eqEnabled && <span className="sm-mixer-dot" />}
              10-Band EQ
            </button>
            {EQ_PRESET_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`sm-mixer-chip ${
                  audio.eqEnabled && audio.preset === p.id
                    ? 'sm-mixer-chip--active'
                    : ''
                }`}
                onClick={() => {
                  onWakeAudio?.();
                  applyEqPreset(p.id);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`sm-mixer-chip ${
              audio.preservesPitch ? 'sm-mixer-chip--active' : ''
            }`}
            aria-pressed={audio.preservesPitch}
            title="Keep normal voice pitch when changing speed"
            onClick={() => updateAudio({ preservesPitch: !audio.preservesPitch })}
          >
            Lock Pitch
          </button>
        </div>

        <div className="sm-mixer-eq-grid">
          {EQ_BAND_LABELS.map((freq, idx) => {
            const val = audio.bands[idx] ?? 0;
            return (
              <div key={freq} className="sm-mixer-eq-col">
                <span className="sm-mixer-eq-num">
                  {val > 0 ? `+${val}` : val}
                </span>
                <input
                  type="range"
                  className="sm-mixer-eq-slider"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  aria-label={`${freq} Hz`}
                  onChange={(e) => {
                    onWakeAudio?.();
                    setEqBand(idx, Number(e.target.value));
                  }}
                />
                <span className="sm-mixer-eq-freq">{freq}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
