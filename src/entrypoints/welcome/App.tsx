import { useEffect, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  CheckCircle2,
  Clapperboard,
  Command,
  Gauge,
  HelpCircle,
  Keyboard,
  Maximize2,
  Music2,
  Palette,
  PictureInPicture2,
  Pin,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { KeybindControls } from '../../components/KeybindControls';
import { LanguageSelector } from '../../components/LanguageSelector';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import { SupportLinksCard } from '../../components/SupportLinksCard';
import { Badge, Button, Card, Kbd } from '../../components/ui';
import { useI18n } from '../../shared/i18n';
import {
  KEYBIND_ACTION_META,
  formatKeyCombo,
  resolveKeybindAction,
} from '../../shared/keybinds';
import { PERFORMANCE_PROFILES, detectPerformanceProfile } from '../../shared/defaults';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { PerformanceProfileId, ThemeId, VibeModeId } from '../../shared/types';

const SIMPLE_THEMES: Array<{
  id: ThemeId;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'ambient',
    name: 'Colorful Glow',
    desc: 'Smooth moving colors from your album art',
    swatch: 'linear-gradient(120deg, #a1a1aa 0%, #3f3f46 50%, #18181b 100%)',
  },
  {
    id: 'oled',
    name: 'Pure Black',
    desc: 'Deep pitch-black mode with crisp controls',
    swatch: 'linear-gradient(120deg, #000000 0%, #09090b 70%, #18181b 100%)',
  },
  {
    id: 'frosted',
    name: 'Bright Glass',
    desc: 'Light, clean, frosty daytime look',
    swatch: 'linear-gradient(120deg, #f4f4f5 0%, #e4e4e7 60%, #d4d4d8 100%)',
  },
  {
    id: 'off',
    name: 'Original YTM',
    desc: 'Keep standard YouTube Music colors',
    swatch: 'linear-gradient(120deg, #27272a 0%, #09090b 100%)',
  },
];

const SIMPLE_SOUNDS: Array<{
  id: string;
  name: string;
  desc: string;
  apply: (
    applyVibe: (mode: VibeModeId) => void,
    applyEq: (p: 'flat' | 'bass-boost' | 'vocal') => void
  ) => void;
}> = [
  {
    id: 'normal',
    name: 'Normal',
    desc: 'Clean everyday sound',
    apply: (applyVibe, applyEq) => {
      applyVibe('normal');
      applyEq('flat');
    },
  },
  {
    id: 'bass',
    name: 'Bass Boost',
    desc: 'Extra punchy kick & deep bass',
    apply: (applyVibe, applyEq) => {
      applyVibe('normal');
      applyEq('bass-boost');
    },
  },
  {
    id: 'slowed',
    name: 'Slowed + Echo',
    desc: 'Dreamy late-night reverb feel',
    apply: (applyVibe, applyEq) => {
      applyVibe('slowed-reverb');
      applyEq('flat');
    },
  },
  {
    id: 'concert',
    name: 'Live Concert',
    desc: 'Big wide stage echo',
    apply: (applyVibe, applyEq) => {
      applyVibe('concert-hall');
      applyEq('flat');
    },
  },
];

export function App() {
  const { t, dir } = useI18n();
  const settings = useSuperMusicStore((s) => s.settings);
  const updateTheme = useSuperMusicStore((s) => s.updateTheme);
  const applyPerformanceProfile = useSuperMusicStore(
    (s) => s.applyPerformanceProfile
  );
  const applyVibeMode = useSuperMusicStore((s) => s.applyVibeMode);
  const applyEqPreset = useSuperMusicStore((s) => s.applyEqPreset);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);

  const [soundChoice, setSoundChoice] = useState<string>('normal');
  const [testedAction, setTestedAction] = useState<{
    label: string;
    combo: string;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const action = resolveKeybindAction(e, settings.utilities.keybinds);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      setTestedAction({
        label: KEYBIND_ACTION_META[action].label,
        combo: formatKeyCombo(settings.utilities.keybinds.shortcuts[action]),
      });
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () =>
      window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [settings.utilities.keybinds]);

  const activeTheme = settings.theme.active;
  const activeProfile = detectPerformanceProfile(settings);
  const keybinds = settings.utilities.keybinds;

  const openYtm = (withTour: boolean) => {
    if (withTour) {
      updateUtilities({ onboardingCompleted: false });
      void sendRuntimeMessage({ type: 'START_TOUR' });
    } else {
      void sendRuntimeMessage({ type: 'FOCUS_YTM_TAB' });
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[var(--background)] text-[var(--foreground)]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 80% 50% at 50% -15%, rgb(255 255 255 / 0.08), transparent)',
      }}
    >
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div className="flex items-center gap-3">
            <SuperMusicLogo size={40} className="shrink-0" />
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                SuperMusic
              </h1>
              <p className="text-xs text-[var(--muted-foreground)]">
                {t('appSub')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <LanguageSelector compact />
            <div className="flex items-center gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--muted-foreground)]">
              <Pin size={13} className="text-[var(--foreground)]" />
              <span>
                Pin <strong className="text-[var(--foreground)]">SuperMusic</strong>{' '}
                in your toolbar for quick access
              </span>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-8">
          <Badge variant="outline" className="px-2.5 py-1 text-[11px]">
            <CheckCircle2 size={12} />
            Installed &amp; Ready
          </Badge>

          <h2 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            {t('welcomeTitle')}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">
            {t('welcomeDesc')}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Button
              variant="default"
              size="default"
              className="h-10 px-5 text-sm font-semibold"
              onClick={() => openYtm(true)}
            >
              <Music2 size={16} />
              {t('welcomePrimaryCta')}
              <ArrowRight size={15} />
            </Button>

            <Button
              variant="secondary"
              size="default"
              className="h-10 px-5 text-sm"
              onClick={() => openYtm(false)}
            >
              {t('welcomeSecondaryCta')}
            </Button>
          </div>
        </section>

        {/* 3 Steps */}
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {/* Card 1 */}
          <Card className="p-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--muted)] text-xs font-semibold">
              1
            </div>
            <h3 className="mt-3.5 text-sm font-semibold">
              Where to find everything
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Open <strong className="text-[var(--foreground)]">SuperMusic</strong> &amp;{' '}
              <strong className="text-[var(--foreground)]">Stats</strong> in YouTube
              Music&apos;s left sidebar — or use the quick modes:
            </p>

            <div className="mt-4 space-y-2">
              {[
                {
                  icon: SlidersHorizontal,
                  name: 'SuperMusic & Stats Pages',
                  sub: 'Native settings & charts in the left sidebar',
                  key: formatKeyCombo(keybinds.shortcuts.toggleDrawer),
                },
                {
                  icon: Clapperboard,
                  name: 'Cinema View + Mixer',
                  sub: 'Video, artist profile & top-right Mixer',
                  key: formatKeyCombo(keybinds.shortcuts.toggleCinema),
                },
                {
                  icon: Maximize2,
                  name: 'Lyrics Stage + Mixer',
                  sub: 'Fullscreen lyrics, Customize & Mixer bar',
                  key: formatKeyCombo(keybinds.shortcuts.toggleStage),
                },
                {
                  icon: PictureInPicture2,
                  name: 'Mini Window',
                  sub: 'Floating player over other apps',
                  key: formatKeyCombo(keybinds.shortcuts.togglePip),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--card-subtle)] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        size={14}
                        className="shrink-0 text-[var(--muted-foreground)]"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--foreground)]">
                          {item.name}
                        </div>
                        <div className="truncate text-[10.5px] text-[var(--muted-foreground)]">
                          {item.sub}
                        </div>
                      </div>
                    </div>
                    {keybinds.enabled && item.key !== 'Off' && (
                      <Kbd className="shrink-0">{item.key}</Kbd>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Card 2 */}
          <Card className="p-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--muted)] text-xs font-semibold">
              2
            </div>
            <h3 className="mt-3.5 flex items-center gap-2 text-sm font-semibold">
              <Palette size={15} className="text-[var(--muted-foreground)]" />
              Pick your look
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Changes apply instantly on YouTube Music.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {SIMPLE_THEMES.map((item) => {
                const selected = activeTheme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateTheme({ active: item.id })}
                    className={`flex cursor-pointer flex-col gap-1.5 rounded-[var(--radius)] border p-2.5 text-left transition ${
                      selected
                        ? 'border-[var(--foreground)] bg-[var(--muted)]'
                        : 'border-[var(--border)] bg-[var(--card-subtle)] hover:bg-[var(--secondary-hover)]'
                    }`}
                  >
                    <div
                      className="h-7 w-full rounded-md"
                      style={{
                        background: item.swatch,
                        boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.14)',
                      }}
                    />
                    <div className="text-xs font-medium text-[var(--foreground)]">
                      {item.name}
                    </div>
                    <div className="text-[10px] leading-tight text-[var(--muted-foreground)]">
                      {item.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5 border-t border-[var(--border)] pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                <Gauge size={12} />
                <span>PC Performance Profile (FPS &amp; sharpness)</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as PerformanceProfileId[]).map(
                  (id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyPerformanceProfile(id)}
                      className={`cursor-pointer rounded-[var(--radius-sm)] border px-2 py-1.5 text-[11px] font-medium transition ${
                        activeProfile === id
                          ? 'border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'border-[var(--border)] bg-[var(--card-subtle)] text-[var(--muted-foreground)] hover:bg-[var(--secondary-hover)] hover:text-[var(--foreground)]'
                      }`}
                    >
                      {PERFORMANCE_PROFILES[id].label}
                    </button>
                  )
                )}
              </div>
            </div>
          </Card>

          {/* Card 3 */}
          <Card className="p-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--muted)] text-xs font-semibold">
              3
            </div>
            <h3 className="mt-3.5 flex items-center gap-2 text-sm font-semibold">
              <Volume2 size={15} className="text-[var(--muted-foreground)]" />
              One-click sound presets
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted-foreground)]">
              Pick a sound profile right now:
            </p>

            <div className="mt-4 space-y-2">
              {SIMPLE_SOUNDS.map((s) => {
                const active = soundChoice === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSoundChoice(s.id);
                      s.apply(applyVibeMode, applyEqPreset);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-[var(--radius)] border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-[var(--foreground)] bg-[var(--muted)]'
                        : 'border-[var(--border)] bg-[var(--card-subtle)] hover:bg-[var(--secondary-hover)]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-medium text-[var(--foreground)]">
                        {s.name}
                      </div>
                      <div className="text-[10.5px] text-[var(--muted-foreground)]">
                        {s.desc}
                      </div>
                    </div>
                    {active && <CheckCircle2 size={14} />}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--card-subtle)] px-3 py-2 text-[10.5px] leading-snug text-[var(--muted-foreground)]">
              <AudioLines size={13} className="shrink-0 text-[var(--foreground)]" />
              <span>
                New: real-time <strong className="text-[var(--foreground)]">Pitch Shifter</strong> (-12 to +12 st) &amp; quick <strong className="text-[var(--foreground)]">Mixer</strong> inside Stage &amp; Cinema mode.
              </span>
            </div>
          </Card>
        </section>

        {/* Keybinds & Tester */}
        <section className="mt-6 grid items-start gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <KeybindControls />
          </div>

          <Card className="flex flex-col justify-between gap-4 p-5 lg:col-span-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Keyboard size={15} className="text-[var(--muted-foreground)]" />
                <span>Test Shortcuts</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                Safe defaults avoid conflicts with Chrome or YouTube. Try
                pressing <Kbd>Shift + M</Kbd> or <Kbd>Shift + F</Kbd>:
              </p>

              <div className="mt-4 flex min-h-[100px] flex-col items-center justify-center rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-[var(--card-subtle)] p-4 text-center">
                {testedAction ? (
                  <>
                    <Badge variant="outline" className="px-2.5 py-1 text-xs">
                      <CheckCircle2 size={12} />
                      {testedAction.combo}
                    </Badge>
                    <div className="mt-2 text-xs font-medium text-[var(--foreground)]">
                      Opens: {testedAction.label}
                    </div>
                  </>
                ) : (
                  <>
                    <Command
                      size={18}
                      className="text-[var(--muted-foreground)] opacity-60"
                    />
                    <div className="mt-1.5 text-xs text-[var(--muted-foreground)]">
                      Press any active shortcut to test…
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--card-subtle)] p-3 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
              <div className="mb-1 flex items-center gap-1.5 font-medium text-[var(--foreground)]">
                <HelpCircle size={13} />
                Included &amp; Turned ON
              </div>
              Ad Blocker, Top Mini-Bar across tabs, Hide Like/Dislike options,
              and optional <strong className="text-[var(--foreground)]">Windows &amp; Linux Desktop Pill</strong>{' '}
              with YouTube Music–only Discord Rich Presence.
            </div>
          </Card>
        </section>

        <section className="mt-6">
          <SupportLinksCard />
        </section>
      </div>
    </div>
  );
}
