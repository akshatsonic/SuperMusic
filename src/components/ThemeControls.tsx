import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { SPICETIFY_SKIN_META } from '../content/theme/spicetifyCss';
import { useSuperMusicStore } from '../shared/store';
import type { AppearanceMode, SpicetifySkinId, ThemeId } from '../shared/types';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';

const SPICETIFY_SKINS: SpicetifySkinId[] = [
  'bloom',
  'comfy',
  'sleek',
  'catppuccin',
  'native',
];

const THEME_CARDS: Array<{
  id: ThemeId;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'ambient',
    name: 'Colorful Glow',
    desc: 'Moving background colors from album art',
    swatch: 'from-indigo-500/70 via-fuchsia-500/50 to-slate-950',
  },
  {
    id: 'oled',
    name: 'Pure Black',
    desc: 'True #000 black background + bright buttons',
    swatch: 'from-zinc-900 via-black to-purple-950',
  },
  {
    id: 'dynamic',
    name: 'Cover Colors',
    desc: 'Entire page tints to match current song',
    swatch: 'from-violet-600/70 via-indigo-900 to-slate-950',
  },
  {
    id: 'frosted',
    name: 'Bright Glass',
    desc: 'Light sunny frosted look for daytime',
    swatch: 'from-sky-100 via-violet-100 to-slate-200',
  },
  {
    id: 'off',
    name: 'Original YTM',
    desc: 'Keep standard YouTube Music colors',
    swatch: 'from-neutral-800 to-neutral-950',
  },
];

const APPEARANCE_MODES: Array<{ id: AppearanceMode; label: string }> = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'Auto' },
];

export function ThemeControls() {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const theme = useSuperMusicStore((s) => s.settings.theme);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-2 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Pick a Background Look
        </div>
        <div className="grid grid-cols-2 gap-2">
          {THEME_CARDS.map((card) => {
            const active = theme.active === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => updateTheme({ active: card.id })}
                className={`group flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-violet-400/80 bg-violet-500/15'
                    : 'border-white/8 bg-white/[0.03] hover:bg-white/[0.07]'
                } ${card.id === 'off' ? 'col-span-2' : ''}`}
              >
                <div
                  className={`h-6 w-full rounded-lg bg-gradient-to-r ${card.swatch} border border-white/10`}
                />
                <div className="text-xs font-semibold text-white">
                  {card.name}
                </div>
                <div className="text-[10.5px] leading-tight text-white/55">
                  {card.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Light or Dark Text
        </div>
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/8 bg-white/[0.03] p-1">
          {APPEARANCE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateTheme({ appearance: m.id })}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                theme.appearance === m.id
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Card Shape Style
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SPICETIFY_SKINS.map((id) => {
            const meta = SPICETIFY_SKIN_META[id];
            const active = theme.spicetifySkin === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateTheme({ spicetifySkin: id })}
                className={`flex flex-col gap-1 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-violet-400/80 bg-violet-500/15'
                    : 'border-white/8 bg-white/[0.03] hover:bg-white/[0.07]'
                } ${id === 'native' ? 'col-span-2' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-white">
                    {meta.name}
                  </span>
                  <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-white/70">
                    {meta.badge}
                  </span>
                </div>
                <div className="text-[10px] leading-tight text-white/55">
                  {meta.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <SettingRow
        title="Bounce Cover to the Beat"
        subtitle="Album art pulses gently with the music"
        right={
          <ToggleSwitch
            label="Bounce Cover to the Beat"
            checked={theme.beatReactive}
            onChange={(beatReactive) => updateTheme({ beatReactive })}
          />
        }
      />

      {/* Fine-tune sliders tucked cleanly away for beginners */}
      <button
        type="button"
        onClick={() => setAdvancedOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/[0.06] hover:text-white"
      >
        <span>Fine-Tune Colors &amp; Custom CSS</span>
        {advancedOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {advancedOpen && (
        <div className="space-y-2.5 pt-0.5">
          <SliderField
            label="Color Strength"
            valueLabel={`${Math.round(theme.vibrancy * 100)}%`}
            min={0.3}
            max={1.5}
            step={0.05}
            value={theme.vibrancy}
            onChange={(vibrancy) => updateTheme({ vibrancy })}
          />

          <SliderField
            label="Background Brightness"
            valueLabel={`${Math.round(theme.brightness * 100)}%`}
            min={0.65}
            max={1.35}
            step={0.05}
            value={theme.brightness}
            onChange={(brightness) => updateTheme({ brightness })}
          />

          <SliderField
            label="Glass Frost Blur"
            valueLabel={`${theme.glassBlur}px`}
            min={0}
            max={40}
            step={2}
            value={theme.glassBlur}
            onChange={(glassBlur) => updateTheme({ glassBlur })}
          />

          <SettingRow
            title="Moving Color Clouds"
            subtitle="Slowly drift background colors"
            right={
              <ToggleSwitch
                label="Moving Color Clouds"
                checked={theme.ambientMotion}
                onChange={(ambientMotion) => updateTheme({ ambientMotion })}
              />
            }
          />

          <SettingRow
            title="Match Music Video Colors"
            subtitle="Adapt page colors to the playing video"
            right={
              <ToggleSwitch
                label="Match Music Video Colors"
                checked={theme.liveVideoColors}
                onChange={(liveVideoColors) => updateTheme({ liveVideoColors })}
              />
            }
          />

          {theme.beatReactive && (
            <SliderField
              label="Beat Bounce Strength"
              valueLabel={`${Math.round(theme.beatIntensity * 100)}%`}
              min={0.4}
              max={2.0}
              step={0.05}
              value={theme.beatIntensity}
              onChange={(beatIntensity) => updateTheme({ beatIntensity })}
            />
          )}

          <div className="space-y-2 rounded-xl border border-white/8 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-white">
                  Custom CSS
                </div>
                <div className="text-[10.5px] text-white/50">
                  For pros: write custom page styles
                </div>
              </div>
              <ToggleSwitch
                label="Custom CSS"
                checked={theme.customCssEnabled}
                onChange={(customCssEnabled) =>
                  updateTheme({ customCssEnabled })
                }
              />
            </div>
            {theme.customCssEnabled && (
              <textarea
                value={theme.customCss}
                onChange={(e) => updateTheme({ customCss: e.target.value })}
                placeholder="/* e.g. ytmusic-player-bar { opacity: 0.95; } */"
                rows={4}
                spellCheck={false}
                className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-[11px] text-white/90 placeholder:text-white/30 focus:border-violet-400 focus:outline-none"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
