import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import { oklchToCss } from '../../lib/color/oklch';
import {
  ensureShadowPlusJakartaCss,
  injectDocumentFonts,
  UI_FONT_FAMILY,
} from '../../lib/fonts/fontLoader';
import {
  findActiveLyricIndex,
  makeLyricsTrackKey,
} from '../../lib/lyrics/lrcParser';
import { useSuperMusicStore } from '../../shared/store';
import {
  executePlayerCommand,
  getPlaybackVolume,
  getVideoElement,
  seekVideo,
} from '../dom/ytmSelectors';

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const COMPACT_INNER_H = 82;
const EXPANDED_INNER_H = 382;
const PILL_WIDTH = 372;

const PIP_CSS = /* css */ `
  *,
  *::before,
  *::after {
    box-sizing: border-box;
    font-family: inherit !important;
  }
  button, input, textarea, select, kbd, code {
    font-family: inherit !important;
    -webkit-font-smoothing: antialiased;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: ${UI_FONT_FAMILY} !important;
    -webkit-font-smoothing: antialiased;
    color: #fff;
    background: #08080c;
    user-select: none;
  }

  /* Shared HyperOS Glass Shell */
  .hyper-shell {
    position: relative;
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    transition: background 450ms ease;
  }

  .hyper-shell--expanded {
    padding: 13px 15px 14px;
    gap: 10px;
  }

  .hyper-shell--compact {
    padding: 10px 12px 12px;
    justify-content: center;
  }

  /* Compact HyperOS Dynamic Pill Row */
  .hyper-pill-row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
  }

  .hyper-pill-art-wrap {
    position: relative;
    width: 44px;
    height: 44px;
    border-radius: 13px;
    overflow: hidden;
    flex-shrink: 0;
    border: 1px solid rgb(255 255 255 / 0.2);
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.45);
  }

  .hyper-pill-art {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .hyper-eq-bars {
    position: absolute;
    right: 4px;
    bottom: 4px;
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 11px;
    padding: 2px 3px;
    border-radius: 5px;
    background: rgb(0 0 0 / 0.56);
    backdrop-filter: blur(6px);
  }

  .hyper-eq-bar {
    width: 2px;
    border-radius: 99px;
    background: var(--hyper-accent, #ffffff);
    height: 4px;
  }

  .hyper-eq-bars--playing .hyper-eq-bar:nth-child(1) {
    animation: hyper-eq 0.72s ease-in-out infinite;
  }
  .hyper-eq-bars--playing .hyper-eq-bar:nth-child(2) {
    animation: hyper-eq 0.58s ease-in-out 0.16s infinite;
  }
  .hyper-eq-bars--playing .hyper-eq-bar:nth-child(3) {
    animation: hyper-eq 0.84s ease-in-out 0.3s infinite;
  }

  @keyframes hyper-eq {
    0%, 100% { height: 3px; }
    50% { height: 9px; }
  }

  .hyper-pill-meta {
    min-width: 0;
    flex: 1;
  }

  .hyper-pill-title {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .hyper-pill-artist {
    font-size: 11px;
    font-weight: 500;
    color: rgb(255 255 255 / 0.68);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 1px;
  }

  .hyper-pill-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .hyper-pill-progress-track {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 5px;
    height: 3px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.14);
    overflow: hidden;
  }

  .hyper-pill-progress-fill {
    height: 100%;
    border-radius: 999px;
    background: var(--hyper-accent, #ffffff);
    transition: width 220ms linear;
  }

  /* Expanded HyperOS Control Center Header */
  .hyper-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .hyper-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 9px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.1);
    border: 1px solid rgb(255 255 255 / 0.12);
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: rgb(255 255 255 / 0.88);
  }

  .hyper-badge-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--hyper-accent, #e2e8f0);
    box-shadow: 0 0 8px var(--hyper-accent, #e2e8f0);
  }

  .hyper-header-btns {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .hyper-top {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .hyper-art {
    width: 66px;
    height: 66px;
    border-radius: 16px;
    object-fit: cover;
    border: 1px solid rgb(255 255 255 / 0.18);
    flex-shrink: 0;
    box-shadow:
      0 10px 26px rgb(0 0 0 / 0.48),
      0 0 24px var(--hyper-glow, rgb(255 255 255 / 0.16));
  }

  .hyper-meta {
    min-width: 0;
    flex: 1;
  }

  .hyper-title {
    font-size: 14.5px;
    font-weight: 800;
    letter-spacing: -0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .hyper-artist {
    font-size: 12px;
    font-weight: 500;
    color: rgb(255 255 255 / 0.72);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Live Lyric Glass Box */
  .hyper-lyrics {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 9px 12px;
    border-radius: 16px;
    background: rgb(255 255 255 / 0.07);
    border: 1px solid rgb(255 255 255 / 0.1);
    min-height: 64px;
  }

  .hyper-lyric-active {
    font-size: 13px;
    font-weight: 700;
    line-height: 1.3;
    color: #fff;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .hyper-lyric-next {
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1.25;
    color: rgb(255 255 255 / 0.52);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Scrubber */
  .hyper-scrub-wrap {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .hyper-scrub-range {
    width: 100%;
    height: 5px;
    accent-color: var(--hyper-accent, #ffffff);
    cursor: pointer;
    margin: 0;
  }

  .hyper-time-row {
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: rgb(255 255 255 / 0.62);
  }

  /* Transport Row */
  .hyper-controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .hyper-transport {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .hyper-btn {
    width: 32px;
    height: 32px;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.08);
    background: rgb(255 255 255 / 0.09);
    color: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 150ms ease, transform 140ms ease, border-color 150ms ease;
  }

  .hyper-btn:hover {
    background: rgb(255 255 255 / 0.2);
    transform: translateY(-1px);
  }

  .hyper-btn--sm {
    width: 28px;
    height: 28px;
  }

  .hyper-btn--play {
    width: 40px;
    height: 40px;
    background: #ffffff;
    color: #09090d;
    border-color: transparent;
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.35);
  }

  .hyper-btn--play:hover {
    background: #ffffff;
    transform: scale(1.06);
  }

  .hyper-btn--play-sm {
    width: 32px;
    height: 32px;
    background: #ffffff;
    color: #09090d;
    border-color: transparent;
  }

  /* HyperOS Thick Pill Volume Control */
  .hyper-vol-card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 11px;
    border-radius: 16px;
    background: rgb(255 255 255 / 0.08);
    border: 1px solid rgb(255 255 255 / 0.11);
  }

  .hyper-vol-icon-btn {
    width: 26px;
    height: 26px;
    border-radius: 999px;
    border: none;
    background: transparent;
    color: rgb(255 255 255 / 0.9);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }

  .hyper-vol-icon-btn:hover {
    background: rgb(255 255 255 / 0.12);
  }

  .hyper-vol-bar-wrap {
    position: relative;
    flex: 1;
    height: 16px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.14);
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  .hyper-vol-bar-fill {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    border-radius: 999px;
    background: var(--hyper-accent, #ffffff);
    pointer-events: none;
    transition: width 60ms linear;
  }

  .hyper-vol-input {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .hyper-vol-pct {
    width: 34px;
    text-align: right;
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: rgb(255 255 255 / 0.8);
    flex-shrink: 0;
  }

  /* Mouse-wheel Volume HUD Toast */
  .hyper-vol-toast {
    position: fixed;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 20;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    border-radius: 999px;
    background: rgb(10 10 16 / 0.88);
    border: 1px solid rgb(255 255 255 / 0.2);
    backdrop-filter: blur(14px);
    font-size: 11px;
    font-weight: 700;
    color: #fff;
    pointer-events: none;
    box-shadow: 0 8px 20px rgb(0 0 0 / 0.45);
  }
`;

export function DocumentPipPortal() {
  const pipOpen = useSuperMusicStore((s) => s.pipOpen);
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const palette = useSuperMusicStore((s) => s.palette);
  const lyrics = useSuperMusicStore((s) => s.lyrics);

  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [compact, setCompact] = useState(true);
  const [liveTime, setLiveTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(() => getPlaybackVolume());
  const [volToastVisible, setVolToastVisible] = useState(false);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const volToastTimerRef = useRef<number | null>(null);
  const prevNonZeroVolRef = useRef(80);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const snapAndResizePip = useCallback(
    (win: Window, nextCompact: boolean) => {
      try {
        const chromeW = Math.max(0, win.outerWidth - win.innerWidth);
        const chromeH = Math.max(0, win.outerHeight - win.innerHeight);
        const targetInnerH = nextCompact ? COMPACT_INNER_H : EXPANDED_INNER_H;
        const totalW = PILL_WIDTH + chromeW;
        const totalH = targetInnerH + chromeH;
        win.resizeTo(totalW, totalH);
        const scr = window.screen as Screen & {
          availLeft?: number;
          availTop?: number;
        };
        const left = Math.round(
          (scr.availLeft ?? 0) + (scr.availWidth - totalW) / 2
        );
        const top = Math.round((scr.availTop ?? 0) + 10);
        win.moveTo(left, top);
      } catch {
        // Ignore if browser blocks programmatic PiP move/resize
      }
    },
    []
  );

  const applyVolume = useCallback((nextVal: number, showToast = false) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVal)));
    if (clamped > 0) prevNonZeroVolRef.current = clamped;
    setVolume(clamped);
    executePlayerCommand('volume', clamped);

    if (showToast) {
      setVolToastVisible(true);
      if (volToastTimerRef.current !== null) {
        window.clearTimeout(volToastTimerRef.current);
      }
      volToastTimerRef.current = window.setTimeout(() => {
        setVolToastVisible(false);
      }, 1100);
    }
  }, []);

  useEffect(() => {
    if (!pipOpen) {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
      setPipWindow(null);
      setCompact(true);
      return;
    }

    let cancelled = false;
    const openWindow = async () => {
      const api = window.documentPictureInPicture;
      if (!api) {
        setPipOpen(false);
        return;
      }

      try {
        const win = await api.requestWindow({
          width: PILL_WIDTH,
          height: COMPACT_INNER_H,
        });
        if (cancelled) {
          win.close();
          return;
        }
        injectDocumentFonts(win.document, true);
        const fallbackCss = ensureShadowPlusJakartaCss(win.document);
        const styleEl = win.document.createElement('style');
        styleEl.textContent = `${fallbackCss}\n${PIP_CSS}`;
        win.document.head.appendChild(styleEl);
        win.document.title = 'SuperMusic HyperOS Pill';

        // Snap Document PiP cleanly to the middle-top of the screen
        snapAndResizePip(win, true);
        win.setTimeout(() => {
          if (!win.closed) snapAndResizePip(win, true);
        }, 60);

        win.addEventListener('pagehide', () => {
          setPipWindow(null);
          setPipOpen(false);
        });

        setCompact(true);
        setPipWindow(win);
      } catch {
        if (!cancelled) {
          setPipOpen(false);
        }
      }
    };

    void openWindow();
    return () => {
      cancelled = true;
    };
  }, [pipOpen, setPipOpen, snapAndResizePip]);

  useEffect(() => {
    if (!pipWindow) return;
    const sync = () => {
      const video = getVideoElement();
      if (video) {
        const nextTime = Number.isFinite(video.currentTime)
          ? Math.floor(video.currentTime)
          : 0;
        const nextDur = Number.isFinite(video.duration)
          ? Math.floor(video.duration)
          : 0;
        const nextVol = Math.round((video.muted ? 0 : video.volume) * 100);
        setLiveTime((prev) => (prev === nextTime ? prev : nextTime));
        setDuration((prev) => (prev === nextDur ? prev : nextDur));
        setVolume((prev) => (prev === nextVol ? prev : nextVol));
      }
    };
    sync();
    const id = window.setInterval(sync, 450);
    return () => {
      window.clearInterval(id);
      if (volToastTimerRef.current !== null) {
        window.clearTimeout(volToastTimerRef.current);
      }
    };
  }, [pipWindow]);

  useEffect(() => {
    const el = shellRef.current;
    if (!el || !pipWindow) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 5 : -5;
      applyVolume(volumeRef.current + delta, true);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [pipWindow, applyVolume]);

  const currentTrackKey = makeLyricsTrackKey(
    nowPlaying.title,
    nowPlaying.artist
  );
  const matchedLyrics =
    lyrics && (!currentTrackKey || lyrics.trackKey === currentTrackKey)
      ? lyrics
      : null;

  const activeIdx = useMemo(() => {
    if (!matchedLyrics?.synced || matchedLyrics.lines.length === 0) return -1;
    return findActiveLyricIndex(matchedLyrics.lines, liveTime, 0.14);
  }, [matchedLyrics, liveTime]);

  if (!pipWindow) return null;

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;
  const isMono = palette.vibrant.c < 0.03;
  const accentCss = oklchToCss(
    isMono ? 0.92 : 0.78,
    isMono ? 0.01 : Math.min(0.26, palette.vibrant.c),
    palette.vibrant.h
  );
  const glowCss = oklchToCss(
    0.62,
    isMono ? 0.012 : Math.min(0.28, palette.glow1.c),
    palette.glow1.h,
    0.45
  );
  const bg = `radial-gradient(circle at 14% 0%, ${oklchToCss(
    0.34,
    isMono ? 0.012 : palette.glow1.c,
    palette.glow1.h,
    0.76
  )}, transparent 65%), radial-gradient(circle at 86% 95%, ${oklchToCss(
    0.26,
    isMono ? 0.01 : palette.glow2.c,
    palette.glow2.h,
    0.6
  )}, transparent 60%), #08080c`;

  const pct = duration > 0 ? Math.min(100, (liveTime / duration) * 100) : 0;
  const currentLine =
    activeIdx >= 0
      ? matchedLyrics?.lines[activeIdx]?.text
      : (matchedLyrics?.lines[0]?.text ?? 'No synced lyrics for this track');
  const nextLine =
    activeIdx >= 0
      ? matchedLyrics?.lines[activeIdx + 1]?.text
      : (matchedLyrics?.lines[1]?.text ?? '');

  const VolumeIcon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

  const toggleMode = () => {
    const next = !compact;
    setCompact(next);
    snapAndResizePip(pipWindow, next);
  };

  return createPortal(
    <div
      ref={shellRef}
      className={`hyper-shell ${
        compact ? 'hyper-shell--compact' : 'hyper-shell--expanded'
      }`}
      style={
        {
          background: bg,
          '--hyper-accent': accentCss,
          '--hyper-glow': glowCss,
        } as React.CSSProperties
      }
    >
      {volToastVisible && (
        <div className="hyper-vol-toast">
          <VolumeIcon size={12} />
          <span>{volume}%</span>
        </div>
      )}

      {compact ? (
        <>
          <div className="hyper-pill-row">
            <div className="hyper-pill-art-wrap">
              {cover ? (
                <img src={cover} alt="" className="hyper-pill-art" />
              ) : (
                <div
                  className="hyper-pill-art"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgb(255 255 255 / 0.08)',
                  }}
                >
                  <SuperMusicLogo size={18} />
                </div>
              )}
              <div
                className={`hyper-eq-bars ${
                  nowPlaying.isPlaying ? 'hyper-eq-bars--playing' : ''
                }`}
              >
                <span className="hyper-eq-bar" />
                <span className="hyper-eq-bar" />
                <span className="hyper-eq-bar" />
              </div>
            </div>

            <div className="hyper-pill-meta">
              <div className="hyper-pill-title">{nowPlaying.title}</div>
              <div className="hyper-pill-artist">{nowPlaying.artist}</div>
            </div>

            <div className="hyper-pill-actions">
              <button
                type="button"
                className="hyper-btn hyper-btn--sm"
                title="Previous"
                onClick={() => executePlayerCommand('previous')}
              >
                <SkipBack size={13} />
              </button>
              <button
                type="button"
                className="hyper-btn hyper-btn--play-sm"
                title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
                onClick={() => executePlayerCommand('playpause')}
              >
                {nowPlaying.isPlaying ? (
                  <Pause size={14} fill="currentColor" />
                ) : (
                  <Play
                    size={14}
                    fill="currentColor"
                    style={{ marginLeft: '1.5px' }}
                  />
                )}
              </button>
              <button
                type="button"
                className="hyper-btn hyper-btn--sm"
                title="Next"
                onClick={() => executePlayerCommand('next')}
              >
                <SkipForward size={13} />
              </button>
              <button
                type="button"
                className="hyper-btn hyper-btn--sm"
                title={`Volume ${volume}% (Scroll wheel adjusts volume)`}
                onClick={() =>
                  applyVolume(volume === 0 ? prevNonZeroVolRef.current : 0, true)
                }
              >
                <VolumeIcon size={13} />
              </button>
              <button
                type="button"
                className="hyper-btn hyper-btn--sm"
                title="Expand HyperOS Card"
                onClick={toggleMode}
              >
                <ChevronDown size={14} />
              </button>
            </div>
          </div>

          <div className="hyper-pill-progress-track">
            <div
              className="hyper-pill-progress-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
        </>
      ) : (
        <>
          <div className="hyper-header">
            <div className="hyper-badge">
              <span className="hyper-badge-dot" />
              <span>SuperMusic Island</span>
            </div>
            <div className="hyper-header-btns">
              <button
                type="button"
                className="hyper-btn hyper-btn--sm"
                title="Minimize to HyperOS Pill"
                onClick={toggleMode}
              >
                <ChevronUp size={14} />
              </button>
              <button
                type="button"
                className="hyper-btn hyper-btn--sm"
                title="Open Full Stage"
                onClick={() => {
                  setStageOpen(true);
                  window.focus();
                }}
              >
                <Maximize2 size={12} />
              </button>
            </div>
          </div>

          <div className="hyper-top">
            {cover ? (
              <img src={cover} alt="" className="hyper-art" />
            ) : (
              <div
                className="hyper-art"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgb(255 255 255 / 0.08)',
                }}
              >
                <SuperMusicLogo size={24} />
              </div>
            )}
            <div className="hyper-meta">
              <div className="hyper-title">{nowPlaying.title}</div>
              <div className="hyper-artist">{nowPlaying.artist}</div>
            </div>
            <button
              type="button"
              className="hyper-btn hyper-btn--sm"
              title="Like"
              onClick={() => executePlayerCommand('like')}
              style={{ color: nowPlaying.isLiked ? 'var(--hyper-accent, #e4e4e7)' : '#fff' }}
            >
              <Heart
                size={13}
                fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          <div className="hyper-lyrics">
            <div className="hyper-lyric-active">{currentLine}</div>
            {nextLine && <div className="hyper-lyric-next">{nextLine}</div>}
          </div>

          <div className="hyper-scrub-wrap">
            <input
              type="range"
              className="hyper-scrub-range"
              min={0}
              max={Math.max(1, duration)}
              step={0.5}
              value={Math.min(liveTime, Math.max(1, duration))}
              onChange={(e) => {
                const target = Number(e.target.value);
                setLiveTime(target);
                seekVideo(target);
              }}
            />
            <div className="hyper-time-row">
              <span>{formatSec(liveTime)}</span>
              <span>{formatSec(duration)}</span>
            </div>
          </div>

          <div className="hyper-controls">
            <button
              type="button"
              className="hyper-btn hyper-btn--sm"
              title="Shuffle"
              onClick={() => executePlayerCommand('shuffle')}
            >
              <Shuffle size={13} />
            </button>

            <div className="hyper-transport">
              <button
                type="button"
                className="hyper-btn"
                title="Previous"
                onClick={() => executePlayerCommand('previous')}
              >
                <SkipBack size={15} />
              </button>
              <button
                type="button"
                className="hyper-btn hyper-btn--play"
                title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
                onClick={() => executePlayerCommand('playpause')}
              >
                {nowPlaying.isPlaying ? (
                  <Pause size={16} fill="currentColor" />
                ) : (
                  <Play
                    size={16}
                    fill="currentColor"
                    style={{ marginLeft: '2px' }}
                  />
                )}
              </button>
              <button
                type="button"
                className="hyper-btn"
                title="Next"
                onClick={() => executePlayerCommand('next')}
              >
                <SkipForward size={15} />
              </button>
            </div>

            <button
              type="button"
              className="hyper-btn hyper-btn--sm"
              title="Repeat"
              onClick={() => executePlayerCommand('repeat')}
            >
              <Repeat size={13} />
            </button>
          </div>

          <div className="hyper-vol-card">
            <button
              type="button"
              className="hyper-vol-icon-btn"
              title={volume === 0 ? 'Unmute' : 'Mute'}
              onClick={() =>
                applyVolume(volume === 0 ? prevNonZeroVolRef.current : 0, false)
              }
            >
              <VolumeIcon size={15} />
            </button>
            <div className="hyper-vol-bar-wrap">
              <div
                className="hyper-vol-bar-fill"
                style={{ width: `${volume}%` }}
              />
              <input
                type="range"
                aria-label="Volume"
                className="hyper-vol-input"
                min={0}
                max={100}
                step={1}
                value={volume}
                onChange={(e) => applyVolume(Number(e.target.value), false)}
              />
            </div>
            <span className="hyper-vol-pct">{volume}%</span>
          </div>
        </>
      )}
    </div>,
    pipWindow.document.body
  );
}
