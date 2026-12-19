import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { EQ_BAND_LABELS, VIBE_PRESETS } from '../shared/defaults';
import { useSuperMusicStore } from '../shared/store';
import type { EqPresetId, VibeModeId, VisualizerId } from '../shared/types';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';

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
        <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          1-Click Sound Effects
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

      <div>
        <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Sound Style (Equalizer)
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
              className={`rounded-xl border p-2.5 text-left transition ${
                active
                  ? 'border-violet-400/80 bg-violet-500/15'
                  : 'border-white/8 bg-white/[0.03] hover:bg-white/[0.07]'
              }`}
            >
              <div className="text-xs font-semibold text-white">{viz.name}</div>
              <div className="text-[10.5px] text-white/55">{viz.desc}</div>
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
        className="flex w-full items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/[0.06] hover:text-white"
      >
        <span>Custom Speed, 10-Band EQ &amp; Pro Tweaks</span>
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
