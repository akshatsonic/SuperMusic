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
    name: 'Ambient Mesh',
    desc: 'Animated OKLCH orbs + frosted glass',
    swatch: 'from-indigo-500/70 via-fuchsia-500/50 to-slate-950',
  },
  {
    id: 'oled',
    name: 'OLED Noir',
    desc: 'True #000 black with vibrant glow',
    swatch: 'from-zinc-900 via-black to-purple-950',
  },
  {
    id: 'dynamic',
    name: 'Dynamic Tint',
    desc: 'Full UI harmonized to album art',
    swatch: 'from-violet-600/70 via-indigo-900 to-slate-950',
  },
  {
    id: 'frosted',
    name: 'Frosted Glass',
    desc: 'Crisp adaptive daylight glass',
    swatch: 'from-sky-100 via-violet-100 to-slate-200',
  },
  {
    id: 'off',
    name: 'Default YTM',
    desc: 'Keep native YouTube Music colors',
    swatch: 'from-neutral-800 to-neutral-950',
  },
];

const APPEARANCE_MODES: Array<{ id: AppearanceMode; label: string }> = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'System' },
];

export function ThemeControls() {
  const theme = useSuperMusicStore((s) => s.settings.theme);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-2 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Theme Engine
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
                <div className="text-[10.5px] leading-tight text-white/50">
                  {card.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Spicetify UI Skin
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
                <div className="text-[10px] leading-tight text-white/50">
                  {meta.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-[10px] font-bold tracking-wider text-white/45 uppercase">
          Appearance Mode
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

      <SliderField
        label="Color Vibrancy"
        valueLabel={`${Math.round(theme.vibrancy * 100)}%`}
        min={0.3}
        max={1.5}
        step={0.05}
        value={theme.vibrancy}
        onChange={(vibrancy) => updateTheme({ vibrancy })}
      />

      <SliderField
        label="Surface Brightness"
        valueLabel={`${Math.round(theme.brightness * 100)}%`}
        min={0.65}
        max={1.35}
        step={0.05}
        value={theme.brightness}
        onChange={(brightness) => updateTheme({ brightness })}
      />

      <SliderField
        label="Glass Blur"
        valueLabel={`${theme.glassBlur}px`}
        min={0}
        max={40}
        step={2}
        value={theme.glassBlur}
        onChange={(glassBlur) => updateTheme({ glassBlur })}
      />

      <SettingRow
        title="Ambient Motion"
        subtitle="Smooth GPU drift on background orbs"
        right={
          <ToggleSwitch
            label="Ambient Motion"
            checked={theme.ambientMotion}
            onChange={(ambientMotion) => updateTheme({ ambientMotion })}
          />
        }
      />

      <SettingRow
        title="Live Video Frame Colors"
        subtitle="Adapt all colors to the current video scene"
        right={
          <ToggleSwitch
            label="Live Video Frame Colors"
            checked={theme.liveVideoColors}
            onChange={(liveVideoColors) => updateTheme({ liveVideoColors })}
          />
        }
      />

      <SettingRow
        title="Beat-Reactive Artwork"
        subtitle="Pulse cover art glow and bounce to the beat"
        right={
          <ToggleSwitch
            label="Beat-Reactive Artwork"
            checked={theme.beatReactive}
            onChange={(beatReactive) => updateTheme({ beatReactive })}
          />
        }
      />

      {theme.beatReactive && (
        <SliderField
          label="Beat Energy Intensity"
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
            <div className="text-xs font-semibold text-white">Custom CSS</div>
            <div className="text-[10.5px] text-white/50">
              Inject personal CSS overrides
            </div>
          </div>
          <ToggleSwitch
            label="Custom CSS"
            checked={theme.customCssEnabled}
            onChange={(customCssEnabled) => updateTheme({ customCssEnabled })}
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
  );
}
