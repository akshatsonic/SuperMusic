import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpCircle,
  BarChart3,
  Bug,
  Clapperboard,
  Handshake,
  Heart,
  HelpCircle,
  Maximize2,
  Music2,
  Palette,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Wand2,
  Wrench,
} from 'lucide-react';
import { AudioControls } from '../../components/AudioControls';
import { PolishControls } from '../../components/PolishControls';
import { ReviewPromptBanner } from '../../components/ReviewPromptBanner';
import { StatsControls } from '../../components/StatsControls';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import { ThemeControls } from '../../components/ThemeControls';
import { ToolsControls } from '../../components/ToolsControls';
import { Button, Card } from '../../components/ui';
import { oklchToCss } from '../../lib/color/oklch';
import { useUpdateInfo } from '../../lib/update/useUpdateInfo';
import { useI18n } from '../../shared/i18n';
import {
  DEVELOPER_EMAIL,
  getChromeWebStoreReviewUrl,
  getMailtoUrl,
} from '../../shared/links';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { PlayerCommand } from '../../shared/types';

type PopupTab = 'themes' | 'audio' | 'polish' | 'stats' | 'tools';

export function App() {
  const { t, dir } = useI18n();
  const [tab, setTab] = useState<PopupTab>('themes');
  const updateInfo = useUpdateInfo();
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const palette = useSuperMusicStore((s) => s.palette);
  const themeActive = useSuperMusicStore((s) => s.settings.theme.active);
  const polish = useSuperMusicStore((s) => s.settings.polish);
  const reviewPrompt = useSuperMusicStore(
    (s) => s.settings.utilities.reviewPrompt
  );
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);

  const isMono = palette.vibrant.c < 0.03;
  const accentCss = useMemo(() => {
    if (themeActive === 'off') return '#e4e4e7';
    return oklchToCss(
      0.74,
      isMono ? 0.015 : Math.min(0.24, palette.vibrant.c),
      palette.vibrant.h
    );
  }, [isMono, palette.vibrant, themeActive]);

  const bgGradient = useMemo(() => {
    if (themeActive === 'off' || themeActive === 'oled') return '#09090b';
    const c1 = oklchToCss(
      0.22,
      isMono ? 0.01 : Math.min(0.14, palette.dominant.c * 0.55),
      palette.dominant.h,
      0.48
    );
    return `radial-gradient(circle at 20% -5%, ${c1}, transparent 60%), #09090b`;
  }, [isMono, palette.dominant, themeActive]);

  const sendCmd = (command: PlayerCommand) => {
    void sendRuntimeMessage({ type: 'PLAYER_COMMAND', command });
  };

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;
  const hasSong = Boolean(nowPlaying.videoId || cover);

  return (
    <div
      dir={dir}
      className="flex h-[588px] w-[392px] flex-col overflow-hidden text-[var(--foreground)]"
      style={
        {
          background: bgGradient,
          '--sm-accent': accentCss,
        } as React.CSSProperties
      }
    >
      {/* Top Header */}
      <header className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <SuperMusicLogo size={26} className="shrink-0" />
          <div>
            <h1 className="text-[13px] font-semibold leading-none tracking-tight">
              SuperMusic
            </h1>
            <p className="mt-0.5 text-[10px] text-[var(--muted-foreground)]">
              {t('appSub')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })}
            title={t('guideBtn')}
          >
            <HelpCircle size={12} />
            {t('guideBtn')}
          </Button>

          <Button
            variant="secondary"
            size="xs"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_STAGE' })}
            title={t('bigLyricsBtn')}
          >
            <Maximize2 size={11} />
            {t('lyricsBtn')}
          </Button>
        </div>
      </header>

      {updateInfo && (
        <a
          href={updateInfo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-3.5 mt-2.5 flex items-center justify-between rounded-[var(--radius)] border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-medium text-[var(--foreground)] transition hover:opacity-90"
        >
          <span className="inline-flex items-center gap-1.5">
            <ArrowUpCircle size={13} />
            Update v{updateInfo.latestVersion} ready
          </span>
          <span className="text-[10.5px] font-semibold opacity-80">
            Download →
          </span>
        </a>
      )}

      {/* Now Playing Card */}
      <Card className="mx-3.5 mt-3 p-2.5">
        <div className="flex items-center gap-2.5">
          {cover ? (
            <img
              src={cover}
              alt={nowPlaying.title}
              className="h-11 w-11 shrink-0 rounded-md border border-[var(--border)] object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)]">
              <Music2 size={17} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[var(--foreground)]">
              {nowPlaying.title}
            </div>
            <div className="truncate text-[11px] text-[var(--muted-foreground)]">
              {nowPlaying.artist}
            </div>
          </div>

          {hasSong ? (
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => sendCmd('previous')}
                title="Previous Song"
              >
                <SkipBack size={13} />
              </Button>
              <button
                type="button"
                onClick={() => sendCmd('playpause')}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] transition hover:opacity-90"
                title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
              >
                {nowPlaying.isPlaying ? (
                  <Pause size={13} fill="currentColor" />
                ) : (
                  <Play size={13} fill="currentColor" className="ml-0.5" />
                )}
              </button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => sendCmd('next')}
                title="Next Song"
              >
                <SkipForward size={13} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => sendCmd('like')}
                className={
                  nowPlaying.isLiked
                    ? 'text-[var(--sm-accent)] hover:text-[var(--sm-accent)]'
                    : ''
                }
                title="Like Song"
              >
                <Heart
                  size={13}
                  fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
                />
              </Button>
            </div>
          ) : (
            <Button
              variant="default"
              size="xs"
              onClick={() => void sendRuntimeMessage({ type: 'START_TOUR' })}
            >
              {t('openYtm')}
            </Button>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-[var(--border)] pt-2">
          <button
            type="button"
            onClick={() => updatePolish({ cinemaMode: !polish.cinemaMode })}
            className={`flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border text-[11px] font-medium transition ${
              polish.cinemaMode
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--foreground)]'
                : 'border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)] hover:bg-[var(--secondary-hover)] hover:text-[var(--foreground)]'
            }`}
          >
            <Clapperboard size={12} />
            {t('cinemaBtn')}
          </button>

          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_STAGE' })}
            className="flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--secondary)] text-[11px] font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--secondary-hover)] hover:text-[var(--foreground)]"
          >
            <Maximize2 size={12} />
            {t('bigLyricsBtn')}
          </button>

          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'START_TOUR' })}
            className="flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--secondary)] text-[11px] font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--secondary-hover)] hover:text-[var(--foreground)]"
          >
            <Sparkles size={12} />
            {t('quickTourBtn')}
          </button>
        </div>
      </Card>

      <ReviewPromptBanner />

      {/* Segmented Navigation Tabs */}
      <nav className="mx-3.5 mt-2.5 grid grid-cols-5 gap-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-1">
        {(
          [
            ['themes', t('tabLook'), Palette],
            ['audio', t('tabSound'), Activity],
            ['polish', t('tabFeatures'), Wand2],
            ['stats', t('tabStats'), BarChart3],
            ['tools', t('tabTools'), Wrench],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md text-[10.5px] font-medium transition ${
              tab === id
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
            }`}
          >
            <Icon size={11} />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </nav>

      {/* Scrollable Body */}
      <main className="flex-1 overflow-y-auto px-3.5 py-3">
        {tab === 'themes' && <ThemeControls />}
        {tab === 'audio' && <AudioControls />}
        {tab === 'polish' && <PolishControls />}
        {tab === 'stats' && <StatsControls />}
        {tab === 'tools' && <ToolsControls />}
      </main>

      {/* Minimal Footer */}
      <footer className="flex items-center justify-between gap-1.5 border-t border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-[10px]">
        <button
          type="button"
          onClick={() => {
            updateUtilities({
              reviewPrompt: { ...reviewPrompt, dismissedOrRated: true },
            });
            window.open(
              getChromeWebStoreReviewUrl(),
              '_blank',
              'noopener,noreferrer'
            );
          }}
          className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--secondary)] px-2 font-medium text-[var(--foreground)] transition hover:bg-[var(--secondary-hover)]"
        >
          <Star size={10} />
          <span className="truncate">{t('rateUsBtn')}</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              window.open(getMailtoUrl('issue'), '_blank', 'noopener,noreferrer')
            }
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <Bug size={10} />
            <span>{t('reportIssueBtn')}</span>
          </button>

          <button
            type="button"
            title={`${t('collabBtn')}: ${DEVELOPER_EMAIL}`}
            onClick={() =>
              window.open(
                getMailtoUrl('collab'),
                '_blank',
                'noopener,noreferrer'
              )
            }
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 font-medium text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <Handshake size={10} />
            <span>{t('collabBtn')}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
