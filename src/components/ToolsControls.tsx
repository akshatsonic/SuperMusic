import { useEffect, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Monitor,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
} from 'lucide-react';
import { sendRuntimeMessage, useSuperMusicStore } from '../shared/store';
import { KeybindControls } from './KeybindControls';
import { LanguageSelector } from './LanguageSelector';
import { SupportLinksCard } from './SupportLinksCard';
import { SettingRow, ToggleSwitch } from './UiPrimitives';
import { useI18n } from '../shared/i18n';

export function ToolsControls() {
  const { t } = useI18n();
  const [nowMs, setNowMs] = useState(Date.now());
  const utilities = useSuperMusicStore((s) => s.settings.utilities);
  const polish = useSuperMusicStore((s) => s.settings.polish);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const setSleepTimer = useSuperMusicStore((s) => s.setSleepTimer);
  const resetSettings = useSuperMusicStore((s) => s.resetSettings);

  useEffect(() => {
    if (!utilities.sleepTimer.active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [utilities.sleepTimer.active]);

  const startMinutes = (minutes: number) => {
    setSleepTimer({
      active: true,
      mode: 'minutes',
      endsAt: Date.now() + minutes * 60_000,
    });
  };

  let remainingLabel: string | null = null;
  if (utilities.sleepTimer.active) {
    if (utilities.sleepTimer.mode === 'end-of-track') {
      remainingLabel = 'Pausing when current song finishes';
    } else if (utilities.sleepTimer.endsAt) {
      const sec = Math.max(
        0,
        Math.ceil((utilities.sleepTimer.endsAt - nowMs) / 1000)
      );
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      remainingLabel = `${m}:${String(s).padStart(2, '0')} left`;
    }
  }

  return (
    <div className="space-y-3">
      {/* Language Switcher */}
      <LanguageSelector />

      {/* Help & Guide Banner */}
      <div className="space-y-2 rounded-2xl border border-violet-400/25 bg-violet-500/12 p-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <BookOpen size={14} className="text-violet-300" />
          <span>{t('newHereTitle')}</span>
        </div>
        <p className="text-[11px] leading-relaxed text-white/70">
          {t('newHereDesc')}
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'START_TOUR' })}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-violet-500 py-1.5 text-[11px] font-bold text-white shadow transition hover:brightness-110"
          >
            <Sparkles size={12} />
            {t('replayTour')}
          </button>
          <button
            type="button"
            onClick={() =>
              void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })
            }
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/15"
          >
            <ExternalLink size={12} />
            {t('fullGuide')}
          </button>
        </div>
      </div>

      {/* Collab, Issue Reporting & Rate Us */}
      <SupportLinksCard />

      {/* Customizable Keybinds */}
      <KeybindControls compact />

      <div className="space-y-2 rounded-xl border border-white/8 bg-white/[0.04] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Timer size={14} className="text-violet-400" />
            <span>Sleep Timer</span>
          </div>
          {utilities.sleepTimer.active && (
            <button
              type="button"
              onClick={() => setSleepTimer({ active: false, endsAt: null })}
              className="text-[11px] font-semibold text-rose-300 hover:text-rose-200"
            >
              Cancel
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[15, 30, 45, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => startMinutes(m)}
              className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:bg-white/15"
            >
              {m}m
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setSleepTimer({
                active: true,
                mode: 'end-of-track',
                endsAt: null,
              })
            }
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              utilities.sleepTimer.active &&
              utilities.sleepTimer.mode === 'end-of-track'
                ? 'bg-violet-500 text-white'
                : 'border border-white/10 bg-white/[0.06] text-white/85 hover:bg-white/15'
            }`}
          >
            After This Song
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-white/55">
            Slowly fade volume down before pausing
          </span>
          <ToggleSwitch
            label="Fade out on sleep timer"
            checked={utilities.sleepTimer.fadeOut}
            onChange={(fadeOut) => setSleepTimer({ fadeOut })}
          />
        </div>

        {remainingLabel && (
          <div className="rounded-lg bg-violet-500/15 px-2.5 py-1.5 text-[11px] font-medium text-violet-200">
            {remainingLabel}
          </div>
        )}
      </div>

      <SettingRow
        title="Song Change Notifications"
        subtitle="Show a quiet popup when the next song starts"
        right={
          <ToggleSwitch
            label="Song Change Notifications"
            checked={utilities.desktopNotifications}
            onChange={(desktopNotifications) =>
              updateUtilities({ desktopNotifications })
            }
          />
        }
      />

      <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.04] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Sparkles size={14} className="text-violet-400" />
            <span>Top Mini-Bar on All Tabs</span>
          </div>
          <ToggleSwitch
            label="Top Mini-Bar on All Tabs"
            checked={polish.hyperIsland}
            onChange={(hyperIsland) => updatePolish({ hyperIsland })}
          />
        </div>
        <p className="text-[11px] leading-relaxed text-white/60">
          Shows a tiny music pill at top-center on every website. You can also
          launch the optional Windows desktop mini-pill app:
        </p>
        <button
          type="button"
          onClick={() => {
            window.open('supermusic-island://show', '_self');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/20 py-1.5 text-[11px] font-semibold text-violet-100 transition hover:bg-violet-500/30"
        >
          <Monitor size={13} />
          Open Windows Desktop Pill
        </button>
      </div>

      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={() => {
            const q = `${nowPlaying.title} ${nowPlaying.artist}`.trim();
            if (q) void sendRuntimeMessage({ type: 'SEARCH_LYRICS', query: q });
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] py-2 text-xs font-semibold text-white transition hover:bg-white/12"
        >
          <Search size={14} />
          Look Up Lyrics on Google
        </button>

        {nowPlaying.videoId && (
          <button
            type="button"
            onClick={() =>
              void sendRuntimeMessage({
                type: 'OPEN_IN_YOUTUBE',
                videoId: nowPlaying.videoId!,
              })
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] py-2 text-xs font-semibold text-white transition hover:bg-white/12"
          >
            <ExternalLink size={14} />
            Watch on Regular YouTube
          </button>
        )}

        <button
          type="button"
          onClick={() => resetSettings()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
        >
          <RotateCcw size={14} />
          Reset Everything to Defaults
        </button>
      </div>
    </div>
  );
}
