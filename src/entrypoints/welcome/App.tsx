import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  Command,
  HelpCircle,
  Keyboard,
  Maximize2,
  Music2,
  Palette,
  PictureInPicture2,
  Pin,
  Volume2,
} from 'lucide-react';
import { KeybindControls } from '../../components/KeybindControls';
import { LanguageSelector } from '../../components/LanguageSelector';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import { SupportLinksCard } from '../../components/SupportLinksCard';
import { useI18n } from '../../shared/i18n';
import {
  KEYBIND_ACTION_META,
  formatKeyCombo,
  resolveKeybindAction,
} from '../../shared/keybinds';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { ThemeId, VibeModeId } from '../../shared/types';

const SIMPLE_THEMES: Array<{
  id: ThemeId;
  name: string;
  desc: string;
  preview: string;
}> = [
  {
    id: 'ambient',
    name: 'Colorful Glow',
    desc: 'Smooth moving colors from your album art',
    preview: 'from-violet-600/80 via-fuchsia-500/60 to-slate-950',
  },
  {
    id: 'oled',
    name: 'Pure Black',
    desc: 'Deep pitch-black dark mode with bright accents',
    preview: 'from-zinc-900 via-black to-indigo-950',
  },
  {
    id: 'frosted',
    name: 'Bright Glass',
    desc: 'Light, clean, frosty daytime look',
    preview: 'from-sky-100 via-indigo-100 to-slate-200',
  },
  {
    id: 'off',
    name: 'Original YTM',
    desc: 'Keep standard YouTube Music colors',
    preview: 'from-neutral-800 to-neutral-950',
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
      className="min-h-screen bg-[radial-gradient(circle_at_15%_5%,rgba(124,58,237,0.34),transparent_48%),radial-gradient(circle_at_88%_20%,rgba(236,72,153,0.22),transparent_46%),#08080e] text-white"
    >
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SuperMusicLogo size={44} className="shrink-0 drop-shadow-lg" />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                SuperMusic
              </h1>
              <p className="text-xs font-medium text-white/60">
                {t('appSub')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <LanguageSelector compact />
            <div className="flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-xs text-white/80">
              <Pin size={14} className="text-violet-300" />
              <span>
                Pin <strong className="text-white">SuperMusic</strong> in Chrome
                for 1-click access!
              </span>
            </div>
          </div>
        </header>

        {/* Hero CTA */}
        <section className="mt-8 rounded-3xl border border-white/12 bg-white/[0.05] p-8 shadow-2xl backdrop-blur-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-200">
            <CheckCircle2 size={14} />
            Installed &amp; Ready!
          </div>

          <h2 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            {t('welcomeTitle')}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            {t('welcomeDesc')}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openYtm(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-violet-500/30 transition hover:scale-[1.02] hover:brightness-110"
            >
              <Music2 size={18} />
              {t('welcomePrimaryCta')}
              <ArrowRight size={16} />
            </button>

            <button
              type="button"
              onClick={() => openYtm(false)}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              {t('welcomeSecondaryCta')}
            </button>
          </div>
        </section>

        {/* 3 Kid-Simple visual steps */}
        <section className="mt-8 grid gap-5 md:grid-cols-3">
          {/* Card 1: Where to click */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-sm font-extrabold text-violet-300">
              1
            </div>
            <h3 className="mt-4 text-base font-bold">
              What the new buttons do
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              On YouTube Music, look at the right side of the bottom play bar:
            </p>

            <div className="mt-4 space-y-2">
              {[
                {
                  icon: Clapperboard,
                  name: 'Cinema View',
                  sub: 'Watch video + artist bio together',
                  key: formatKeyCombo(keybinds.shortcuts.toggleCinema),
                },
                {
                  icon: Maximize2,
                  name: 'Big Lyrics Screen',
                  sub: 'Fullscreen live synced lyrics',
                  key: formatKeyCombo(keybinds.shortcuts.toggleStage),
                },
                {
                  icon: PictureInPicture2,
                  name: 'Mini Window',
                  sub: 'Tiny floating player over other apps',
                  key: formatKeyCombo(keybinds.shortcuts.togglePip),
                },
                {
                  icon: Activity,
                  name: 'Music Visuals',
                  sub: 'Dancing bars & glow to the beat',
                  key: formatKeyCombo(keybinds.shortcuts.toggleVisualizer),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/8 bg-black/30 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon size={15} className="shrink-0 text-violet-300" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          {item.name}
                        </div>
                        <div className="truncate text-[10.5px] text-white/55">
                          {item.sub}
                        </div>
                      </div>
                    </div>
                    {keybinds.enabled && item.key !== 'Off' && (
                      <span className="shrink-0 rounded-md border border-white/12 bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-bold text-white/80">
                        {item.key}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 2: Try a Look right now */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/20 text-sm font-extrabold text-pink-300">
              2
            </div>
            <h3 className="mt-4 flex items-center gap-2 text-base font-bold">
              <Palette size={16} className="text-pink-300" />
              Pick your favorite look
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Click one right now — it automatically updates YouTube Music!
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {SIMPLE_THEMES.map((t) => {
                const selected = activeTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateTheme({ active: t.id })}
                    className={`flex flex-col gap-1.5 rounded-2xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-violet-400 bg-violet-500/20 shadow-md'
                        : 'border-white/10 bg-black/25 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div
                      className={`h-7 w-full rounded-lg bg-gradient-to-r ${t.preview} border border-white/15`}
                    />
                    <div className="text-xs font-bold text-white">
                      {t.name}
                    </div>
                    <div className="text-[10px] leading-tight text-white/55">
                      {t.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 3: Sound presets */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-sm font-extrabold text-emerald-300">
              3
            </div>
            <h3 className="mt-4 flex items-center gap-2 text-base font-bold">
              <Volume2 size={16} className="text-emerald-300" />
              One-click sound boost
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Want stronger bass or slowed reverb? Just pick a sound mode:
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
                    className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-emerald-400/75 bg-emerald-500/18'
                        : 'border-white/10 bg-black/25 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-white">
                        {s.name}
                      </div>
                      <div className="text-[10.5px] text-white/55">
                        {s.desc}
                      </div>
                    </div>
                    {active && (
                      <CheckCircle2 size={15} className="text-emerald-300" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Keybinds & Live Key Tester */}
        <section className="mt-8 grid gap-5 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <KeybindControls />
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 lg:col-span-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Keyboard size={16} className="text-violet-300" />
                <span>Test Shortcuts Right Here</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                We switched away from{' '}
                <code className="rounded bg-white/10 px-1 py-0.5 text-[11px]">
                  Ctrl+K
                </code>{' '}
                and{' '}
                <code className="rounded bg-white/10 px-1 py-0.5 text-[11px]">
                  Alt+...
                </code>{' '}
                so your keys <strong className="text-white">never</strong> open
                Chrome settings or fight YouTube! Try pressing{' '}
                <strong className="text-violet-200">Shift + M</strong> or{' '}
                <strong className="text-violet-200">Shift + F</strong> now:
              </p>

              <div className="mt-4 flex min-h-[96px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-black/35 p-4 text-center">
                {testedAction ? (
                  <>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200">
                      <CheckCircle2 size={14} />
                      {testedAction.combo}
                    </div>
                    <div className="mt-2 text-xs font-semibold text-white">
                      Works cleanly! Opens: {testedAction.label}
                    </div>
                  </>
                ) : (
                  <>
                    <Command size={20} className="text-white/35" />
                    <div className="mt-1.5 text-xs text-white/50">
                      Press any active shortcut to test…
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3 text-[11px] leading-relaxed text-white/60">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-white/85">
                <HelpCircle size={13} className="text-violet-300" />
                Top Island &amp; Ad Blocker are already ON!
              </div>
              YouTube Music ads are skipped automatically, and a sleek mini-pill
              appears at the top of your other Chrome tabs while music plays.
            </div>
          </div>
        </section>

        {/* Collab, Report Issues & Rate Us */}
        <section className="mt-6">
          <SupportLinksCard />
        </section>
      </div>
    </div>
  );
}
