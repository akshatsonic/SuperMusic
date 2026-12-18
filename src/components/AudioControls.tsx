import { EQ_BAND_LABELS, VIBE_PRESETS } from '../shared/defaults';
import { useSuperMusicStore } from '../shared/store';
import type { EqPresetId, VibeModeId, VisualizerId } from '../shared/types';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';

const VISUALIZERS: Array<{ id: VisualizerId; name: string; desc: string }> = [
  { id: 'ambient-pulse', name: 'Ambient Pulse', desc: 'Bass-reactive glow' },
  { id: 'spectrum-bars', name: 'Spectrum Bars', desc: '60fps peak bars' },
  { id: 'silk-wave', name: 'Silk Wave', desc: 'Harmonic ribbons' },
  { id: 'orbital-rings', name: 'Orbital Rings', desc: 'Radial frequency' },
];

const EQ_PRESETS: Array<{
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

export function AudioControls() {
  const visualizer = useSuperMusicStore((s) => s.settings.visualizer);
  const audio = useSuperMusicStore((s) => s.settings.audio);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const updateAudio = useSuperMusicStore((s) => s.updateAudio);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const setEqBand = useSuperMusicStore((s) => s.setEqBand);

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Audio Studio Vibes
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(VIBE_PRESETS) as VibeModeId[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => applyVibeMode(mode)}
              title={VIBE_PRESETS[mode].desc}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                audio.vibeMode === mode
                  ? 'bg-violet-500 text-white shadow'
                  : 'border border-white/10 bg-white/[0.05] text-white/75 hover:bg-white/10'
              }`}
            >
              {VIBE_PRESETS[mode].label}
            </button>
          ))}
        </div>
      </div>

      <SliderField
        label="Playback Speed"
        valueLabel={`${audio.playbackRate.toFixed(2)}x`}
        min={0.65}
        max={1.5}
        step={0.01}
        value={audio.playbackRate}
        onChange={(playbackRate) => updateAudio({ playbackRate })}
      />

      <SettingRow
        title="Preserve Vocal Pitch"
        subtitle="Disable for authentic Slowed+Reverb / Nightcore"
        right={
          <ToggleSwitch
            label="Preserve Vocal Pitch"
            checked={audio.preservesPitch}
            onChange={(preservesPitch) => updateAudio({ preservesPitch })}
          />
        }
      />

      <SliderField
        label="Spatial Hall Reverb"
        valueLabel={`${Math.round(audio.reverbMix * 100)}%`}
        min={0}
        max={0.8}
        step={0.02}
        value={audio.reverbMix}
        onChange={(reverbMix) => updateAudio({ reverbMix })}
      />

      <SliderField
        label="Stereo Width"
        valueLabel={`${Math.round(audio.stereoWidth * 100)}%`}
        min={0.5}
        max={1.8}
        step={0.05}
        value={audio.stereoWidth}
        onChange={(stereoWidth) => updateAudio({ stereoWidth })}
      />

      <div className="pt-1">
        <SettingRow
          title="10-Band Equalizer"
          subtitle="32Hz – 16kHz Web Audio filter bank"
          right={
            <ToggleSwitch
              label="10-Band Equalizer"
              checked={audio.eqEnabled}
              onChange={(eqEnabled) => updateAudio({ eqEnabled })}
            />
          }
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {EQ_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyEqPreset(p.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              audio.preset === p.id
                ? 'bg-violet-500 text-white'
                : 'border border-white/10 bg-white/[0.05] text-white/75 hover:bg-white/10'
            }`}
          >
            {p.label}
          </button>
        ))}
        {audio.preset === 'custom' && (
          <span className="rounded-full bg-fuchsia-500/25 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-200">
            Custom
          </span>
        )}
      </div>

      <div className="grid grid-cols-10 gap-0.5 rounded-xl border border-white/8 bg-white/[0.04] px-1.5 py-3">
        {EQ_BAND_LABELS.map((freq, idx) => {
          const val = audio.bands[idx] ?? 0;
          return (
            <div key={freq} className="flex flex-col items-center gap-1.5">
              <span className="tabular-nums text-[9px] text-white/75">
                {val > 0 ? `+${val}` : val}
              </span>
              <input
                type="range"
                min={-12}
                max={12}
                step={0.5}
                value={val}
                onChange={(e) => setEqBand(idx, Number(e.target.value))}
                className="h-20 w-3.5 cursor-pointer accent-violet-400"
                style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
              />
              <span className="text-[9px] font-semibold text-white/50">
                {freq}
              </span>
            </div>
          );
        })}
      </div>

      <SettingRow
        title="Track Fade-In / Fade-Out"
        subtitle="Smooth S-curve audio transitions between songs"
        right={
          <ToggleSwitch
            label="Track Fade-In / Fade-Out"
            checked={audio.fadeEnabled}
            onChange={(fadeEnabled) => updateAudio({ fadeEnabled })}
          />
        }
      />

      {audio.fadeEnabled && (
        <>
          <SettingRow
            title="DJ Mashup Crossfade"
            subtitle="Overlap song outro & warm echo tail across next song intro"
            right={
              <ToggleSwitch
                label="DJ Mashup Crossfade"
                checked={audio.mashupCrossfade}
                onChange={(mashupCrossfade) => updateAudio({ mashupCrossfade })}
              />
            }
          />
          <SliderField
            label="Crossfade / Mashup Duration"
            valueLabel={`${audio.fadeDurationSec.toFixed(1)}s`}
            min={1.5}
            max={8}
            step={0.5}
            value={audio.fadeDurationSec}
            onChange={(fadeDurationSec) => updateAudio({ fadeDurationSec })}
          />
        </>
      )}

      <SettingRow
        title="Loudness Normalization"
        subtitle="Gentle dynamic range compressor"
        right={
          <ToggleSwitch
            label="Loudness Normalization"
            checked={audio.normalize}
            onChange={(normalize) => updateAudio({ normalize })}
          />
        }
      />

      <div className="pt-1">
        <SettingRow
          title="60fps Audio Visualizer"
          subtitle="Renders on player cover & Stage"
          right={
            <ToggleSwitch
              label="60fps Audio Visualizer"
              checked={visualizer.enabled}
              onChange={(enabled) => updateVisualizer({ enabled })}
            />
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {VISUALIZERS.map((viz) => {
          const active = visualizer.active === viz.id;
          return (
            <button
              key={viz.id}
              type="button"
              onClick={() => updateVisualizer({ active: viz.id, enabled: true })}
              className={`rounded-xl border p-2.5 text-left transition ${
                active
                  ? 'border-violet-400/80 bg-violet-500/15'
                  : 'border-white/8 bg-white/[0.03] hover:bg-white/[0.07]'
              }`}
            >
              <div className="text-xs font-semibold text-white">{viz.name}</div>
              <div className="text-[10.5px] text-white/50">{viz.desc}</div>
            </button>
          );
        })}
      </div>

      <SliderField
        label="Visualizer Sensitivity"
        valueLabel={`${visualizer.sensitivity.toFixed(2)}x`}
        min={0.5}
        max={2.2}
        step={0.05}
        value={visualizer.sensitivity}
        onChange={(sensitivity) => updateVisualizer({ sensitivity })}
      />

      <SliderField
        label="Visualizer Opacity"
        valueLabel={`${Math.round(visualizer.opacity * 100)}%`}
        min={0.2}
        max={1.0}
        step={0.05}
        value={visualizer.opacity}
        onChange={(opacity) => updateVisualizer({ opacity })}
      />
    </div>
  );
}
