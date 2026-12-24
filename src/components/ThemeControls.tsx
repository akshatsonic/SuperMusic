import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { SPICETIFY_SKIN_META } from '../content/theme/spicetifyCss';
import {
  PERFORMANCE_PROFILES,
  detectPerformanceProfile,
} from '../shared/defaults';
import { useSuperMusicStore } from '../shared/store';
import type {
  AppearanceMode,
  PerformanceProfileId,
  SpicetifySkinId,
  ThemeId,
} from '../shared/types';
import { SettingRow, SliderField, ToggleSwitch } from './UiPrimitives';
import { Badge, SectionLabel } from './ui';

const PROFILE_ORDER: PerformanceProfileId[] = ['low', 'medium', 'high'];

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
    swatch:
      'linear-gradient(120deg, color-mix(in srgb, var(--sm-accent, #a1a1aa) 68%, #09090b), #18181b 65%, #09090b)',
  },
  {
    id: 'oled',
    name: 'Pure Black',
    desc: 'True #000 black background + crisp controls',
    swatch: 'linear-gradient(120deg, #000000 0%, #09090b 65%, #18181b 100%)',
  },
  {
    id: 'dynamic',
    name: 'Cover Colors',
    desc: 'Entire page tints to match current song',
    swatch:
      'linear-gradient(120deg, color-mix(in srgb, var(--sm-accent, #a1a1aa) 45%, #09090b), color-mix(in srgb, var(--sm-accent, #a1a1aa) 18%, #09090b))',
  },
  {
    id: 'frosted',
    name: 'Bright Glass',
    desc: 'Light frosted look for daytime',
    swatch: 'linear-gradient(120deg, #f4f4f5, #e4e4e7 55%, #d4d4d8)',
  },
  {
    id: 'off',
    name: 'Original YTM',
    desc: 'Keep standard YouTube Music colors',
    swatch: 'linear-gradient(120deg, #27272a, #09090b)',
  },
];

const APPEARANCE_MODES: Array<{ id: AppearanceMode; label: string }> = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'Auto' },
];

export function ThemeControls() {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const settings = useSuperMusicStore((s) => s.settings);
  const theme = settings.theme;
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const updateStage = useSuperMusicStore((s) => s.updateStage);
  const applyPerformanceProfile = useSuperMusicStore(
    (s) => s.applyPerformanceProfile
  );
  const activeProfile = detectPerformanceProfile(settings);
  const coverBounceEnabled =
    theme.beatReactive || settings.stage.artworkBeatBounce;

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <SectionLabel className="mb-0">Performance Profile</SectionLabel>
          {activeProfile === 'custom' && (
            <Badge variant="outline">Custom</Badge>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-1">
          {PROFILE_ORDER.map((id) => {
            const p = PERFORMANCE_PROFILES[id];
            const active = activeProfile === id;
            return (
              <button
                key={id}
                type="button"
                title={p.summary}
                onClick={() => applyPerformanceProfile(id)}
                className={`cursor-pointer rounded-[var(--radius-sm)] py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <SectionLabel>Background Look</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {THEME_CARDS.map((card) => {
            const active = theme.active === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => updateTheme({ active: card.id })}
                className={`group flex cursor-pointer flex-col gap-1 rounded-[var(--radius)] border p-2 text-left transition ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary-hover)]'
                } ${card.id === 'off' ? 'col-span-2' : ''}`}
              >
                <div
                  className="h-5 w-full rounded-md"
                  style={{
                    background: card.swatch,
                    boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.12)',
                  }}
                />
                <div className="text-[11.5px] font-medium leading-tight text-[var(--foreground)]">
                  {card.name}
                </div>
                <div className="text-[10px] leading-tight text-[var(--muted-foreground)]">
                  {card.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <SectionLabel>Appearance</SectionLabel>
        <div className="grid grid-cols-3 gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-1">
          {APPEARANCE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateTheme({ appearance: m.id })}
              className={`cursor-pointer rounded-[var(--radius-sm)] py-1.5 text-xs font-medium transition ${
                theme.appearance === m.id
                  ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                  : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <SectionLabel>Card Style</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {SPICETIFY_SKINS.map((id) => {
            const meta = SPICETIFY_SKIN_META[id];
            const active = theme.spicetifySkin === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => updateTheme({ spicetifySkin: id })}
                className={`flex cursor-pointer flex-col gap-1 rounded-[var(--radius)] border p-2.5 text-left transition ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--card)] hover:bg-[var(--secondary-hover)]'
                } ${id === 'native' ? 'col-span-2' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-medium text-[var(--foreground)]">
                    {meta.name}
                  </span>
                  <Badge variant={active ? 'default' : 'secondary'}>
                    {meta.badge}
                  </Badge>
                </div>
                <div className="text-[10.5px] leading-tight text-[var(--muted-foreground)]">
                  {meta.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <SettingRow
        title="Bounce Cover to the Beat"
        subtitle="Pulse album art on player & lyrics stage (keeps blur & HD)"
        right={
          <ToggleSwitch
            label="Bounce Cover to the Beat"
            checked={coverBounceEnabled}
            onChange={(enabled) => {
              updateTheme({ beatReactive: enabled });
              updateStage({ artworkBeatBounce: enabled });
            }}
          />
        }
      />

      {/* Fine-tune sliders tucked cleanly away for beginners */}
      <button
        type="button"
        onClick={() => setAdvancedOpen((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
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

          <SliderField
            label="Animation FPS"
            valueLabel={`${theme.targetFps} fps`}
            min={15}
            max={60}
            step={1}
            value={theme.targetFps}
            onChange={(targetFps) => updateTheme({ targetFps })}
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

          <div className="space-y-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-[var(--foreground)]">
                  Custom CSS
                </div>
                <div className="text-[10.5px] text-[var(--muted-foreground)]">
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
                className="w-full rounded-[var(--radius-sm)] border border-[var(--input)] bg-[var(--background)] p-2 text-[11px] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--ring)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)]"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
