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
import { useI18n } from '../shared/i18n';
import { detectHostOs } from '../shared/platform';
import { sendRuntimeMessage, useSuperMusicStore } from '../shared/store';
import { KeybindControls } from './KeybindControls';
import { LanguageSelector } from './LanguageSelector';
import { SupportLinksCard } from './SupportLinksCard';
import { SettingRow, ToggleSwitch } from './UiPrimitives';
import { Button, Card, Input } from './ui';

export function ToolsControls() {
  const { t } = useI18n();
  const os = detectHostOs();
  const hasDesktopPill = os === 'windows' || os === 'linux';
  const [nowMs, setNowMs] = useState(Date.now());
  const [discordAppId, setDiscordAppId] = useState('');
  const [discordSaved, setDiscordSaved] = useState(false);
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
      <LanguageSelector />

      <Card className="space-y-2 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]">
            <Sparkles size={14} className="text-[var(--muted-foreground)]" />
            <span>Top Mini-Bar &amp; Discord RPC</span>
          </div>
          <ToggleSwitch
            label="Top Mini-Bar on All Tabs"
            checked={polish.hyperIsland}
            onChange={(hyperIsland) => updatePolish({ hyperIsland })}
          />
        </div>
        {hasDesktopPill ? (
          <>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => {
                window.open('supermusic-island://show', '_self');
                void sendRuntimeMessage({ type: 'SYNC_ISLAND_META', nowPlaying });
                window.setTimeout(() => {
                  void sendRuntimeMessage({
                    type: 'SYNC_ISLAND_META',
                    nowPlaying,
                  });
                }, 1500);
              }}
            >
              <Monitor size={13} />
              Open Desktop Pill ({os === 'linux' ? 'Linux' : 'Windows'})
            </Button>
            <div className="flex gap-1.5 pt-0.5">
              <Input
                type="text"
                value={discordAppId}
                onChange={(e) => {
                  setDiscordAppId(e.target.value.replace(/\D+/g, ''));
                  setDiscordSaved(false);
                }}
                placeholder="Discord App Client ID"
                className="flex-1"
              />
              <Button
                variant="secondary"
                size="sm"
                disabled={!discordAppId}
                onClick={() => {
                  window.open(
                    `supermusic-island://discord/${discordAppId}`,
                    '_self'
                  );
                  setDiscordSaved(true);
                }}
              >
                {discordSaved ? 'Linked' : 'Link RPC'}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-[11px] leading-relaxed text-[var(--muted-foreground)]">
            Top Mini-Bar floats across all browser tabs. Standalone Desktop Pill
            + Discord RPC is available on Windows &amp; Linux.
          </p>
        )}
      </Card>

      <Card className="space-y-2 border-[var(--accent-border)] bg-[var(--accent-soft)] p-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--foreground)]">
          <BookOpen size={14} />
          <span>{t('newHereTitle')}</span>
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--muted-foreground)]">
          {t('newHereDesc')}
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            variant="default"
            size="xs"
            onClick={() => void sendRuntimeMessage({ type: 'START_TOUR' })}
          >
            <Sparkles size={12} />
            {t('replayTour')}
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() =>
              void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })
            }
          >
            <ExternalLink size={12} />
            {t('fullGuide')}
          </Button>
        </div>
      </Card>

      <SupportLinksCard />

      <KeybindControls compact />

      <Card className="space-y-2 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]">
            <Timer size={14} className="text-[var(--muted-foreground)]" />
            <span>Sleep Timer</span>
          </div>
          {utilities.sleepTimer.active && (
            <button
              type="button"
              onClick={() => setSleepTimer({ active: false, endsAt: null })}
              className="cursor-pointer text-[11px] font-medium text-[var(--destructive-fg)] hover:opacity-80"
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
              className="cursor-pointer rounded-md border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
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
            className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
              utilities.sleepTimer.active &&
              utilities.sleepTimer.mode === 'end-of-track'
                ? 'border-transparent bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'border-[var(--border)] bg-[var(--secondary)] text-[var(--foreground)] hover:bg-[var(--secondary-hover)]'
            }`}
          >
            After This Song
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-[var(--muted-foreground)]">
            Fade volume down before pausing
          </span>
          <ToggleSwitch
            label="Fade out on sleep timer"
            checked={utilities.sleepTimer.fadeOut}
            onChange={(fadeOut) => setSleepTimer({ fadeOut })}
          />
        </div>

        {remainingLabel && (
          <div className="rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--foreground)]">
            {remainingLabel}
          </div>
        )}
      </Card>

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

      <div className="space-y-2 pt-1">
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() => {
            const q = `${nowPlaying.title} ${nowPlaying.artist}`.trim();
            if (q) void sendRuntimeMessage({ type: 'SEARCH_LYRICS', query: q });
          }}
        >
          <Search size={14} />
          Look Up Lyrics on Google
        </Button>

        {nowPlaying.videoId && (
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() =>
              void sendRuntimeMessage({
                type: 'OPEN_IN_YOUTUBE',
                videoId: nowPlaying.videoId!,
              })
            }
          >
            <ExternalLink size={14} />
            Watch on Regular YouTube
          </Button>
        )}

        <Button
          variant="destructive"
          size="sm"
          className="w-full"
          onClick={() => resetSettings()}
        >
          <RotateCcw size={14} />
          Reset Everything to Defaults
        </Button>
      </div>
    </div>
  );
}
