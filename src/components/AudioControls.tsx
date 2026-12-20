import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatSemitones } from '../lib/audio/pitchShifter';
import { EQ_BAND_LABELS, VIBE_PRESETS } from '../shared/defaults';
import { useSuperMusicStore } from '../shared/store';
import type { EqPresetId, VibeModeId, VisualizerId } from '../shared/types';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';
import { Badge, SectionLabel, Slider } from './ui';

const VISUALIZERS: Array<{ id: VisualizerId; name: string; desc: string }> = [
  { id: 'ambient-pulse', name: 'Glow Pulse', desc: 'Soft glow moves with bass' },
  { id: 'spectrum-bars', name: 'Beat Bars', desc: 'Dancing equalizer bars' },
  { id: 'silk-wave', name: 'Sound Wave', desc: 'Smooth flowing ribbons' },
  { id: 'orbital-rings', name: 'Spinning Rings', desc: 'Circle beat ripples' },
];

const EQ_PRESETS: Array<{
  id: Exclude<EqPresetId, 'custom'>;
  label: string;
}> = [
  { id: 'flat', label: 'Normal' },
  { id: 'bass-boost', label: 'Bass+' },
  { id: 'vocal', label: 'Clear Voice' },
  { id: 'late-night', label: 'Late Night' },
  { id: 'electronic', label: 'Party' },
  { id: 'acoustic', label: 'Acoustic' },
];

export function AudioControls() {
  const [proOpen, setProOpen] = useState(false);
  const visualizer = useSuperMusicStore((s) => s.settings.visualizer);
  const audio = useSuperMusicStore((s) => s.settings.audio);
  const normalizerGainDb = useSuperMusicStore((s) => s.normalizerGainDb);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const updateAudio = useSuperMusicStore((s) => s.updateAudio);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const setEqBand = useSuperMusicStore((s) => s.setEqBand);

  return (
    <div className="space-y-3">
      <div>
        <SectionLabel>Sound Effects</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(VIBE_PRESETS) as VibeModeId[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => applyVibeMode(mode)}
              title={VIBE_PRESETS[mode].desc}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                audio.vibeMode === mode
                  ? 'border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)] hover:bg-[var(--secondary-hover)] hover:text-[var(--foreground)]'
              }`}
            >
              {VIBE_PRESETS[mode].label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <SectionLabel>Equalizer Preset</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {EQ_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyEqPreset(p.id)}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                audio.preset === p.id
                  ? 'border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)] hover:bg-[var(--secondary-hover)] hover:text-[var(--foreground)]'
              }`}
            >
              {p.label}
            </button>
          ))}
          {audio.preset === 'custom' && <Badge variant="default">Custom</Badge>}
        </div>
      </div>

      <SettingRow
        title="Dancing Beat Visuals"
        subtitle="Show moving lights/bars on your album art & lyrics screen"
        right={
          <ToggleSwitch
            label="Dancing Beat Visuals"
            checked={visualizer.enabled}
            onChange={(enabled) => updateVisualizer({ enabled })}
          />
        }
      />

      <div className="grid grid-cols-2 gap-2">
        {VISUALIZERS.map((viz) => {
          const active = visualizer.active === viz.id;
          return (
            <button
              key={viz.id}
              type="button"
              onClick={() => updateVisualizer({ active: viz.id, enabled: true })}
                className={`cursor-pointer rounded-[var(--radius)] border p-2.5 text-left transition ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary-hover)]'
                }`}
              >
                <div className="text-xs font-medium text-[var(--foreground)]">
                  {viz.name}
                </div>
                <div className="text-[10.5px] text-[var(--muted-foreground)]">
                  {viz.desc}
                </div>
            </button>
          );
        })}
      </div>

      <SettingRow
        title="DJ Smooth Transitions"
        subtitle="Blend songs gently from one track into the next"
        right={
          <ToggleSwitch
            label="DJ Smooth Transitions"
            checked={audio.fadeEnabled}
            onChange={(fadeEnabled) => updateAudio({ fadeEnabled })}
          />
        }
      />

      <SettingRow
        title={
          audio.normalize
            ? `Smart Volume Normalizer (${normalizerGainDb >= 0 ? '+' : ''}${normalizerGainDb.toFixed(1)} dB)`
            : 'Smart Volume Normalizer'
        }
        subtitle="Boosts quiet tracks & tames loud peaks to uniform loudness"
        right={
          <ToggleSwitch
            label="Smart Volume Normalizer"
            checked={audio.normalize}
            onChange={(normalize) => updateAudio({ normalize })}
          />
        }
      />

      {/* Pro sliders hidden until expanded so newcomers never get overwhelmed */}
      <button
        type="button"
        onClick={() => setProOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
      >
        <span>Custom Speed, Pitch, 10-Band EQ &amp; Pro Tweaks</span>
        {proOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {proOpen && (
        <div className="space-y-3 pt-0.5">
          <SliderField
            label="Song Speed"
            valueLabel={`${audio.playbackRate.toFixed(2)}x`}
            min={0.65}
            max={1.5}
            step={0.01}
            value={audio.playbackRate}
            onChange={(playbackRate) => updateAudio({ playbackRate })}
          />

          <SliderField
            label="Pitch Shift"
            valueLabel={formatSemitones(audio.pitchSemitones)}
            min={-12}
            max={12}
            step={0.5}
            value={audio.pitchSemitones}
            onChange={(pitchSemitones) => updateAudio({ pitchSemitones })}
          />

          <SettingRow
            title="Keep Normal Voice Pitch"
            subtitle="Turn off for authentic Slowed+Reverb or Nightcore"
            right={
              <ToggleSwitch
                label="Keep Normal Voice Pitch"
                checked={audio.preservesPitch}
                onChange={(preservesPitch) => updateAudio({ preservesPitch })}
              />
            }
          />

          <SliderField
            label="Hall Echo (Reverb)"
            valueLabel={`${Math.round(audio.reverbMix * 100)}%`}
            min={0}
            max={0.8}
            step={0.02}
            value={audio.reverbMix}
            onChange={(reverbMix) => updateAudio({ reverbMix })}
          />

          <SliderField
            label="Stereo Wide Effect"
            valueLabel={`${Math.round(audio.stereoWidth * 100)}%`}
            min={0.5}
            max={1.8}
            step={0.05}
            value={audio.stereoWidth}
            onChange={(stereoWidth) => updateAudio({ stereoWidth })}
          />

          <SettingRow
            title="10-Band Custom Equalizer"
            subtitle="Turn on custom frequency sliders below"
            right={
              <ToggleSwitch
                label="10-Band Custom Equalizer"
                checked={audio.eqEnabled}
                onChange={(eqEnabled) => updateAudio({ eqEnabled })}
              />
            }
          />

          <div className="grid grid-cols-10 gap-0.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-1.5 py-3">
            {EQ_BAND_LABELS.map((freq, idx) => {
              const val = audio.bands[idx] ?? 0;
              return (
                <div key={freq} className="flex flex-col items-center gap-1.5">
                  <span className="tabular-nums text-[9px] text-[var(--muted-foreground)]">
                    {val > 0 ? `+${val}` : val}
                  </span>
                  <Slider
                    vertical
                    ariaLabel={`${freq} Hz`}
                    min={-12}
                    max={12}
                    step={0.5}
                    value={val}
                    onChange={(next) => setEqBand(idx, next)}
                  />
                  <span className="text-[9px] font-medium text-[var(--muted-foreground)]">
                    {freq}
                  </span>
                </div>
              );
            })}
          </div>

          {audio.fadeEnabled && (
            <>
              <SettingRow
                title="DJ Overlap Echo Blend"
                subtitle="Overlap outgoing song tail over incoming song"
                right={
                  <ToggleSwitch
                    label="DJ Overlap Echo Blend"
                    checked={audio.mashupCrossfade}
                    onChange={(mashupCrossfade) =>
                      updateAudio({ mashupCrossfade })
                    }
                  />
                }
              />
              <SliderField
                label="Transition Length"
                valueLabel={`${audio.fadeDurationSec.toFixed(1)}s`}
                min={1.5}
                max={8}
                step={0.5}
                value={audio.fadeDurationSec}
                onChange={(fadeDurationSec) => updateAudio({ fadeDurationSec })}
              />
            </>
          )}

          <SliderField
            label="Visual Reaction Strength"
            valueLabel={`${visualizer.sensitivity.toFixed(2)}x`}
            min={0.5}
            max={2.2}
            step={0.05}
            value={visualizer.sensitivity}
            onChange={(sensitivity) => updateVisualizer({ sensitivity })}
          />

          <SliderField
            label="Visual Brightness"
            valueLabel={`${Math.round(visualizer.opacity * 100)}%`}
            min={0.2}
            max={1.0}
            step={0.05}
            value={visualizer.opacity}
            onChange={(opacity) => updateVisualizer({ opacity })}
          />
        </div>
      )}
    </div>
  );
}
