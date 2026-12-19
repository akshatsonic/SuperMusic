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
  const polish = useSuperMusicStore((s) => s.settings.polish);
  const reviewPrompt = useSuperMusicStore(
    (s) => s.settings.utilities.reviewPrompt
  );
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const updateUtilities = useSuperMusicStore((s) => s.updateUtilities);

  const bgGradient = useMemo(() => {
    const c1 = oklchToCss(0.28, palette.glow1.c * 0.7, palette.glow1.h, 0.55);
    const c2 = oklchToCss(0.22, palette.glow2.c * 0.6, palette.glow2.h, 0.45);
    return `radial-gradient(circle at 15% 0%, ${c1}, transparent 55%), radial-gradient(circle at 90% 15%, ${c2}, transparent 50%), #09090d`;
  }, [palette]);

  const sendCmd = (command: PlayerCommand) => {
    void sendRuntimeMessage({ type: 'PLAYER_COMMAND', command });
  };

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;
  const hasSong = Boolean(nowPlaying.videoId || cover);

  return (
    <div
      dir={dir}
      className="flex h-[588px] w-[392px] flex-col text-white"
      style={{ background: bgGradient }}
    >
      {/* Top Header */}
      <header className="flex items-center justify-between border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <SuperMusicLogo size={28} className="shrink-0 drop-shadow-md" />
          <div>
            <h1 className="text-sm font-bold leading-none tracking-tight">
              SuperMusic
            </h1>
            <p className="mt-0.5 text-[10px] font-medium text-white/55">
              {t('appSub')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_WELCOME_PAGE' })}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/12"
            title={t('guideBtn')}
          >
            <HelpCircle size={11} />
            {t('guideBtn')}
          </button>

          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_STAGE' })}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/12"
            title={t('bigLyricsBtn')}
          >
            <Maximize2 size={11} />
            {t('lyricsBtn')}
          </button>
        </div>
      </header>

      {updateInfo && (
        <a
          href={updateInfo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-3.5 mt-2.5 flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25"
        >
          <span className="inline-flex items-center gap-1.5">
            <ArrowUpCircle size={13} className="text-emerald-300" />
            Update v{updateInfo.latestVersion} ready
          </span>
          <span className="text-[10.5px] font-bold text-emerald-300">
            Download →
          </span>
        </a>
      )}

      {/* Now Playing Hero Card */}
      <div className="mx-3.5 mt-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          {cover ? (
            <img
              src={cover}
              alt={nowPlaying.title}
              className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-md"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/60">
              <Music2 size={18} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-white">
              {nowPlaying.title}
            </div>
            <div className="truncate text-[11px] text-white/60">
              {nowPlaying.artist}
            </div>
          </div>

          {hasSong ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => sendCmd('previous')}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white"
                title="Previous Song"
              >
                <SkipBack size={14} />
              </button>
              <button
                type="button"
                onClick={() => sendCmd('playpause')}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black shadow transition hover:scale-105"
                title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
              >
                {nowPlaying.isPlaying ? (
                  <Pause size={14} fill="currentColor" />
                ) : (
                  <Play size={14} fill="currentColor" className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => sendCmd('next')}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white"
                title="Next Song"
              >
                <SkipForward size={14} />
              </button>
              <button
                type="button"
                onClick={() => sendCmd('like')}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-white/10 ${
                  nowPlaying.isLiked ? 'text-pink-400' : 'text-white/60'
                }`}
                title="Like Song"
              >
                <Heart
                  size={13}
                  fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
                />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void sendRuntimeMessage({ type: 'START_TOUR' })}
              className="shrink-0 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-3 py-1.5 text-[11px] font-bold text-white shadow transition hover:brightness-110"
            >
              {t('openYtm')}
            </button>
          )}
        </div>

        {/* One-Click Mode Buttons */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-white/8 pt-2.5">
          <button
            type="button"
            onClick={() =>
              updatePolish({ cinemaMode: !polish.cinemaMode })
            }
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-1.5 text-[11px] font-semibold transition ${
              polish.cinemaMode
                ? 'border-violet-400/70 bg-violet-500/25 text-white'
                : 'border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/10'
            }`}
          >
            <Clapperboard size={12} />
            {t('cinemaBtn')}
          </button>

          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'OPEN_STAGE' })}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10"
          >
            <Maximize2 size={12} />
            {t('bigLyricsBtn')}
          </button>

          <button
            type="button"
            onClick={() => void sendRuntimeMessage({ type: 'START_TOUR' })}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10"
          >
            <Sparkles size={12} />
            {t('quickTourBtn')}
          </button>
        </div>
      </div>

      {/* Soft Once-Only Review Prompt after user tries a few songs */}
      <ReviewPromptBanner />

      {/* Navigation Tabs */}
      <nav className="mx-3.5 mt-3 grid grid-cols-5 gap-1 rounded-xl border border-white/8 bg-black/30 p-1">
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
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10.5px] font-semibold transition ${
              tab === id
                ? 'bg-white/14 text-white shadow-sm'
                : 'text-white/55 hover:text-white'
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

      {/* Quick Collab / Report Issue / Rate Us Footer */}
      <footer className="flex items-center justify-between gap-1.5 border-t border-white/8 bg-black/30 px-3 py-1.5 text-[10px] text-white/75">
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
          className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-200 transition hover:bg-amber-500/25"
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
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 font-semibold transition hover:bg-white/15"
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
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 font-semibold transition hover:bg-white/15"
          >
            <Handshake size={10} />
            <span>{t('collabBtn')}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
