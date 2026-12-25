import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Heart,
  Maximize2,
  Pause,
  Pin,
  Play,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SuperMusicLogo } from '../components/SuperMusicLogo';
import { oklchToCss } from '../lib/color/oklch';
import {
  ensureShadowPlusJakartaCss,
  injectDocumentFonts,
  UI_FONT_FAMILY,
} from '../lib/fonts/fontLoader';
import {
  DEFAULT_NOW_PLAYING,
  DEFAULT_PALETTE,
  DEFAULT_SETTINGS,
  mergeSettings,
} from '../shared/defaults';
import { STORAGE_KEYS, sendRuntimeMessage } from '../shared/store';
import type {
  DeepPartial,
  ExtractedPalette,
  NowPlayingState,
  PlayerCommand,
  SuperMusicSettings,
} from '../shared/types';

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const ISLAND_CSS = /* css */ `
  :host {
    all: initial;
    font-family: ${UI_FONT_FAMILY} !important;
    -webkit-font-smoothing: antialiased;
  }
  *,
  *::before,
  *::after,
  button,
  input,
  span,
  div {
    box-sizing: border-box;
    font-family: inherit !important;
    -webkit-font-smoothing: antialiased;
  }

  .sm-island-anchor {
    font-family: ${UI_FONT_FAMILY} !important;
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483647;
    pointer-events: auto;
    user-select: none;
  }

  .sm-island {
    position: relative;
    width: 244px;
    border-radius: 999px;
    padding: 6px 12px 6px 7px;
    color: #ffffff;
    border: 1px solid var(--hi-border, rgb(255 255 255 / 0.16));
    background: var(--hi-bg, rgb(12 12 18 / 0.88));
    backdrop-filter: blur(22px) saturate(180%);
    -webkit-backdrop-filter: blur(22px) saturate(180%);
    box-shadow:
      0 14px 36px rgb(0 0 0 / 0.45),
      0 0 28px var(--hi-glow, rgb(255 255 255 / 0.14)),
      inset 0 1px 0 rgb(255 255 255 / 0.14);
    overflow: hidden;
    transition:
      width 300ms cubic-bezier(0.22, 1, 0.36, 1),
      border-radius 300ms cubic-bezier(0.22, 1, 0.36, 1),
      padding 300ms cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 300ms ease,
      background 420ms ease;
    cursor: grab;
  }

  .sm-island--dragging {
    cursor: grabbing;
  }

  .sm-island--expanded {
    width: 376px;
    border-radius: 26px;
    padding: 13px 15px 13px;
    box-shadow:
      0 22px 54px rgb(0 0 0 / 0.58),
      0 0 38px var(--hi-glow, rgb(255 255 255 / 0.2)),
      inset 0 1px 0 rgb(255 255 255 / 0.16);
  }

  /* Compact Pill Layout */
  .sm-pill-compact {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
  }

  .sm-pill-art-mini {
    width: 26px;
    height: 26px;
    border-radius: 999px;
    object-fit: cover;
    flex-shrink: 0;
    border: 1px solid rgb(255 255 255 / 0.22);
  }

  .sm-pill-art-mini--spin {
    animation: sm-hi-spin 12s linear infinite;
  }

  @keyframes sm-hi-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .sm-pill-title-mini {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: -0.015em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-eq {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 12px;
    flex-shrink: 0;
  }

  .sm-eq-b {
    width: 2.5px;
    height: 4px;
    border-radius: 99px;
    background: var(--hi-accent, #ffffff);
  }

  .sm-eq--playing .sm-eq-b:nth-child(1) {
    animation: sm-eq-bounce 0.72s ease-in-out infinite;
  }
  .sm-eq--playing .sm-eq-b:nth-child(2) {
    animation: sm-eq-bounce 0.56s ease-in-out 0.16s infinite;
  }
  .sm-eq--playing .sm-eq-b:nth-child(3) {
    animation: sm-eq-bounce 0.82s ease-in-out 0.28s infinite;
  }

  @keyframes sm-eq-bounce {
    0%, 100% { height: 3px; }
    50% { height: 11px; }
  }

  .sm-pill-hairline {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 2px;
    height: 2px;
    border-radius: 99px;
    background: rgb(255 255 255 / 0.12);
    overflow: hidden;
  }

  .sm-pill-hairline-fill {
    height: 100%;
    border-radius: 99px;
    background: var(--hi-accent, #ffffff);
    transition: width 350ms linear;
  }

  /* Expanded HyperOS Island Layout */
  .sm-exp-wrap {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .sm-exp-top {
    display: flex;
    align-items: center;
    gap: 11px;
  }

  .sm-exp-art-btn {
    border: none;
    padding: 0;
    background: transparent;
    cursor: pointer;
    flex-shrink: 0;
    border-radius: 13px;
    overflow: hidden;
  }

  .sm-exp-art {
    width: 48px;
    height: 48px;
    border-radius: 13px;
    object-fit: cover;
    display: block;
    border: 1px solid rgb(255 255 255 / 0.2);
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.4);
  }

  .sm-exp-meta {
    min-width: 0;
    flex: 1;
    cursor: pointer;
  }

  .sm-exp-title {
    font-size: 13.5px;
    font-weight: 800;
    letter-spacing: -0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-exp-artist {
    font-size: 11.5px;
    font-weight: 500;
    color: rgb(255 255 255 / 0.68);
    margin-top: 1px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-exp-top-actions {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .sm-ibtn {
    width: 30px;
    height: 30px;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.08);
    background: rgb(255 255 255 / 0.09);
    color: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 140ms ease, transform 140ms ease;
  }

  .sm-ibtn:hover {
    background: rgb(255 255 255 / 0.2);
    transform: translateY(-1px);
  }

  .sm-ibtn--active {
    background: rgb(255 255 255 / 0.22);
    border-color: var(--hi-accent, rgb(255 255 255 / 0.45));
  }

  .sm-ibtn--play {
    width: 36px;
    height: 36px;
    background: #ffffff;
    color: #09090d;
    border-color: transparent;
  }

  .sm-ibtn--play:hover {
    background: #ffffff;
    transform: scale(1.06);
  }

  /* Scrubber */
  .sm-exp-scrub {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .sm-time {
    font-size: 10px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: rgb(255 255 255 / 0.6);
    width: 30px;
  }

  .sm-time--r {
    text-align: right;
  }

  .sm-scrub-bar {
    position: relative;
    flex: 1;
    height: 6px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.16);
    overflow: hidden;
    cursor: pointer;
  }

  .sm-scrub-fill {
    height: 100%;
    border-radius: 999px;
    background: var(--hi-accent, #ffffff);
    pointer-events: none;
    transition: width 250ms linear;
  }

  /* Bottom Controls + HyperOS Volume Pill */
  .sm-exp-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .sm-exp-transport {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .sm-vol-pill {
    flex: 1;
    max-width: 162px;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 9px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.09);
    border: 1px solid rgb(255 255 255 / 0.11);
  }

  .sm-vol-btn {
    border: none;
    background: transparent;
    color: #fff;
    padding: 0;
    width: 20px;
    height: 20px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }

  .sm-vol-track {
    position: relative;
    flex: 1;
    height: 12px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.16);
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  .sm-vol-fill {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    border-radius: 999px;
    background: var(--hi-accent, #ffffff);
    pointer-events: none;
  }

  .sm-vol-range {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .sm-vol-pct {
    font-size: 10px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: rgb(255 255 255 / 0.78);
    width: 28px;
    text-align: right;
  }

  .sm-vol-hud {
    position: absolute;
    top: calc(100% + 6px);
    left: 50%;
    transform: translateX(-50%);
    padding: 4px 11px;
    border-radius: 999px;
    background: rgb(10 10 16 / 0.9);
    border: 1px solid rgb(255 255 255 / 0.18);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    pointer-events: none;
    box-shadow: 0 8px 20px rgb(0 0 0 / 0.45);
  }
`;

function computeLiveTime(np: NowPlayingState): number {
  const base = Number.isFinite(np.currentTime) ? np.currentTime : 0;
  if (!np.isPlaying || !np.updatedAt) return base;
  const elapsed = Math.max(0, (Date.now() - np.updatedAt) / 1000);
  const next = base + elapsed;
  return np.duration > 0 ? Math.min(np.duration, next) : next;
}

function HyperIslandApp({ host }: { host: HTMLElement }) {
  const [enabled, setEnabled] = useState(DEFAULT_SETTINGS.polish.hyperIsland);
  const [nowPlaying, setNowPlaying] =
    useState<NowPlayingState>(DEFAULT_NOW_PLAYING);
  const [sessionActive, setSessionActive] = useState(false);
  const [palette, setPalette] = useState<ExtractedPalette>(DEFAULT_PALETTE);
  const [expanded, setExpanded] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [customPos, setCustomPos] = useState<{ x: number; y: number } | null>(
    null
  );
  const [isDragging, setIsDragging] = useState(false);
  const [volume, setVolume] = useState(80);
  const [displayTime, setDisplayTime] = useState(0);
  const [volHudVisible, setVolHudVisible] = useState(false);

  const anchorRef = useRef<HTMLDivElement | null>(null);
  const suppressClickUntilRef = useRef(0);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const volHudTimerRef = useRef<number | null>(null);
  const prevVolRef = useRef(80);
  const volumeRef = useRef(80);
  volumeRef.current = volume;

  const sendCommand = useCallback((command: PlayerCommand, value?: number) => {
    void sendRuntimeMessage({ type: 'PLAYER_COMMAND', command, value });
  }, []);

  const updateVolume = useCallback(
    (nextVol: number, showHud: boolean) => {
      const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
      if (clamped > 0) prevVolRef.current = clamped;
      setVolume(clamped);
      sendCommand('volume', clamped);
      if (showHud) {
        setVolHudVisible(true);
        if (volHudTimerRef.current !== null) {
          window.clearTimeout(volHudTimerRef.current);
        }
        volHudTimerRef.current = window.setTimeout(() => {
          setVolHudVisible(false);
        }, 1000);
      }
    },
    [sendCommand]
  );

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;

    chrome.storage.local.get(
      [
        STORAGE_KEYS.SETTINGS,
        STORAGE_KEYS.NOW_PLAYING,
        STORAGE_KEYS.PALETTE,
        STORAGE_KEYS.ISLAND_ACTIVE,
      ],
      (res) => {
        if (res[STORAGE_KEYS.SETTINGS]) {
          const merged = mergeSettings(
            DEFAULT_SETTINGS,
            res[STORAGE_KEYS.SETTINGS] as DeepPartial<SuperMusicSettings>
          );
          setEnabled(merged.polish.hyperIsland);
        }
        if (res[STORAGE_KEYS.NOW_PLAYING]) {
          const np = res[STORAGE_KEYS.NOW_PLAYING] as NowPlayingState;
          setNowPlaying(np);
          setDisplayTime(computeLiveTime(np));
        }
        if (res[STORAGE_KEYS.PALETTE]) {
          setPalette(res[STORAGE_KEYS.PALETTE] as ExtractedPalette);
        }
        if (res[STORAGE_KEYS.ISLAND_ACTIVE] !== undefined) {
          setSessionActive(Boolean(res[STORAGE_KEYS.ISLAND_ACTIVE]));
        }
      }
    );

    const onChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== 'local') return;
      const sc = changes[STORAGE_KEYS.SETTINGS];
      if (sc?.newValue) {
        const merged = mergeSettings(
          DEFAULT_SETTINGS,
          sc.newValue as DeepPartial<SuperMusicSettings>
        );
        setEnabled(merged.polish.hyperIsland);
        if (merged.polish.hyperIsland) setDismissed(false);
      }
      const npc = changes[STORAGE_KEYS.NOW_PLAYING];
      if (npc?.newValue) {
        const np = npc.newValue as NowPlayingState;
        setNowPlaying(np);
        setDisplayTime(computeLiveTime(np));
      }
      const iac = changes[STORAGE_KEYS.ISLAND_ACTIVE];
      if (iac !== undefined) {
        const nextActive = Boolean(iac.newValue);
        setSessionActive(nextActive);
        if (!nextActive) {
          setExpanded(false);
          setDismissed(false);
        }
      }
      const pc = changes[STORAGE_KEYS.PALETTE];
      if (pc?.newValue) {
        setPalette(pc.newValue as ExtractedPalette);
      }
    };

    chrome.storage?.onChanged?.addListener(onChanged);

    const verifyLiveSession = () => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.id) {
        setSessionActive(false);
        setExpanded(false);
        return;
      }
      void sendRuntimeMessage<{ active?: boolean; nowPlaying?: NowPlayingState }>({
        type: 'CHECK_ISLAND_SESSION',
      }).then((res) => {
        if (typeof chrome === 'undefined' || !chrome.runtime?.id) {
          setSessionActive(false);
          setExpanded(false);
          return;
        }
        if (!res) return;
        const active = Boolean(res.active);
        setSessionActive(active);
        if (!active) {
          setExpanded(false);
          setDismissed(false);
        } else if (res.nowPlaying) {
          setNowPlaying(res.nowPlaying);
          setDisplayTime(computeLiveTime(res.nowPlaying));
        }
      });
    };

    verifyLiveSession();
    const onTabVisible = () => {
      if (!document.hidden) verifyLiveSession();
    };
    const onFocus = () => verifyLiveSession();
    document.addEventListener('visibilitychange', onTabVisible);
    window.addEventListener('focus', onFocus);

    return () => {
      chrome.storage?.onChanged?.removeListener(onChanged);
      document.removeEventListener('visibilitychange', onTabVisible);
      window.removeEventListener('focus', onFocus);
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      if (volHudTimerRef.current !== null) {
        window.clearTimeout(volHudTimerRef.current);
      }
    };
  }, []);

  // Re-verify live YTM session every 5s only while the island is actively visible
  useEffect(() => {
    if (!sessionActive || !enabled || dismissed) return;
    const id = window.setInterval(() => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.id) {
        setSessionActive(false);
        setExpanded(false);
        return;
      }
      if (document.hidden) return;
      void sendRuntimeMessage<{ active?: boolean }>({
        type: 'CHECK_ISLAND_SESSION',
      }).then((res) => {
        if (res && !res.active) {
          setSessionActive(false);
          setExpanded(false);
          setDismissed(false);
        }
      });
    }, 5000);
    return () => window.clearInterval(id);
  }, [sessionActive, enabled, dismissed]);

  // Re-verify Plus Jakarta Sans remains registered if host page resets document.fonts
  useEffect(() => {
    injectDocumentFonts(document, true);
  }, [expanded, nowPlaying.title]);

  useEffect(() => {
    const onVis = () => {
      if (!document.hidden) injectDocumentFonts(document, true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Lightweight 1s live progress tick whenever playing in the active visible tab
  useEffect(() => {
    if (!enabled || dismissed) return;
    setDisplayTime(computeLiveTime(nowPlaying));
    if (!nowPlaying.isPlaying) return;

    const tick = () => {
      if (!document.hidden) {
        setDisplayTime(computeLiveTime(nowPlaying));
      }
    };
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [nowPlaying, enabled, dismissed]);

  // Attach non-passive wheel listener so mouse-wheel adjusts volume without scrolling page
  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 5 : -5;
      updateVolume(volumeRef.current + step, true);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [updateVolume, enabled, dismissed, nowPlaying.title, sessionActive]);

  const hasTrack =
    Boolean(nowPlaying.title) &&
    nowPlaying.title.toLowerCase() !== 'ready for music';
  const visible = enabled && !dismissed && hasTrack && sessionActive;

  // Promote host into the HTML5 Top Layer via manual popover so it stays above
  // modal <dialog> and native popover elements, falling back safely if unsupported.
  useEffect(() => {
    type PopoverEl = HTMLElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    };
    const popEl = host as PopoverEl;
    if (typeof popEl.showPopover !== 'function' || typeof popEl.hidePopover !== 'function') {
      return;
    }

    const syncTopLayer = (forceRepromote = false) => {
      try {
        if (visible) {
          if (!host.hasAttribute('popover')) {
            host.setAttribute('popover', 'manual');
          }
          const isOpen = host.matches(':popover-open');
          if (forceRepromote && isOpen) {
            popEl.hidePopover?.();
          }
          if (!host.matches(':popover-open')) {
            popEl.showPopover?.();
          }
        } else if (host.hasAttribute('popover') && host.matches(':popover-open')) {
          popEl.hidePopover?.();
        }
      } catch {
        // Fall back to fixed z-index stacking if the document blocks popover promotion
        try {
          host.removeAttribute('popover');
        } catch {
          // Ignore attribute cleanup errors
        }
      }
    };

    syncTopLayer(false);
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && visible) {
        syncTopLayer(true);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [host, visible]);

  if (!visible) return null;

  const isMono = palette.vibrant.c < 0.03;
  const accentCss = oklchToCss(
    isMono ? 0.94 : 0.78,
    isMono ? 0.01 : Math.min(0.26, palette.vibrant.c),
    palette.vibrant.h
  );
  const borderCss = oklchToCss(
    isMono ? 0.85 : 0.72,
    isMono ? 0.01 : Math.min(0.22, palette.vibrant.c * 0.85),
    palette.vibrant.h,
    0.3
  );
  const glowCss = oklchToCss(
    0.58,
    isMono ? 0.012 : Math.min(0.28, palette.glow1.c),
    palette.glow1.h,
    0.34
  );
  const bgCss = `linear-gradient(135deg, ${oklchToCss(
    0.22,
    isMono ? 0.01 : Math.min(0.18, palette.glow1.c * 0.8),
    palette.glow1.h,
    0.9
  )} 0%, rgb(10 10 16 / 0.92) 72%)`;

  const cover = nowPlaying.artworkUrl || nowPlaying.hiResArtworkUrl;
  const pct =
    nowPlaying.duration > 0
      ? Math.min(100, (displayTime / nowPlaying.duration) * 100)
      : 0;

  const VolumeIcon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

  return (
    <div
      ref={anchorRef}
      className="sm-island-anchor"
      style={
        customPos
          ? {
              left: `${customPos.x}px`,
              top: `${customPos.y}px`,
              transform: 'translateX(-50%)',
            }
          : undefined
      }
      onMouseEnter={() => {
        if (hoverTimerRef.current !== null) {
          window.clearTimeout(hoverTimerRef.current);
          hoverTimerRef.current = null;
        }
        setExpanded(true);
      }}
      onMouseLeave={() => {
        if (pinned || isDragging) return;
        hoverTimerRef.current = window.setTimeout(() => {
          setExpanded(false);
        }, 280);
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, input, .sm-scrub-bar')) return;
        const rect = e.currentTarget.getBoundingClientRect();
        dragRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          origX: rect.left + rect.width / 2,
          origY: rect.top,
          moved: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId) return;
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (!d.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
          d.moved = true;
          setIsDragging(true);
        }
        if (d.moved) {
          const halfW = expanded ? 192 : 126;
          let nx = Math.max(
            halfW,
            Math.min(window.innerWidth - halfW, d.origX + dx)
          );
          let ny = Math.max(
            6,
            Math.min(window.innerHeight - 60, d.origY + dy)
          );
          // Magnetic snap back to top-center
          if (
            Math.abs(nx - window.innerWidth / 2) <= 24 &&
            ny <= 24
          ) {
            setCustomPos(null);
          } else {
            setCustomPos({ x: nx, y: ny });
          }
        }
      }}
      onPointerUp={(e) => {
        const d = dragRef.current;
        if (!d || d.pointerId !== e.pointerId) return;
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        if (d.moved) {
          suppressClickUntilRef.current = Date.now() + 250;
        }
        dragRef.current = null;
        setIsDragging(false);
      }}
      onDoubleClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button, input, .sm-scrub-bar')) return;
        setCustomPos(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className={`sm-island ${expanded ? 'sm-island--expanded' : ''} ${
          isDragging ? 'sm-island--dragging' : ''
        }`}
        style={
          {
            '--hi-bg': bgCss,
            '--hi-accent': accentCss,
            '--hi-border': borderCss,
            '--hi-glow': glowCss,
          } as React.CSSProperties
        }
      >
        {!expanded ? (
          <>
            <div className="sm-pill-compact">
              {cover ? (
                <img
                  src={cover}
                  alt=""
                  className={`sm-pill-art-mini ${
                    nowPlaying.isPlaying ? 'sm-pill-art-mini--spin' : ''
                  }`}
                />
              ) : (
                <SuperMusicLogo size={16} />
              )}
              <span className="sm-pill-title-mini">{nowPlaying.title}</span>
              <span
                className={`sm-eq ${
                  nowPlaying.isPlaying ? 'sm-eq--playing' : ''
                }`}
              >
                <span className="sm-eq-b" />
                <span className="sm-eq-b" />
                <span className="sm-eq-b" />
              </span>
            </div>
            <div className="sm-pill-hairline">
              <div
                className="sm-pill-hairline-fill"
                style={{ width: `${pct}%` }}
              />
            </div>
          </>
        ) : (
          <div className="sm-exp-wrap">
            <div className="sm-exp-top">
              <button
                type="button"
                className="sm-exp-art-btn"
                title="Jump to YouTube Music tab"
                onClick={() =>
                  void sendRuntimeMessage({ type: 'FOCUS_YTM_TAB' })
                }
              >
                {cover ? (
                  <img src={cover} alt="" className="sm-exp-art" />
                ) : (
                  <div
                    className="sm-exp-art"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgb(255 255 255 / 0.1)',
                    }}
                  >
                    <SuperMusicLogo size={20} />
                  </div>
                )}
              </button>

              <div
                className="sm-exp-meta"
                title="Click to jump to YouTube Music (or drag to move)"
                onClick={() => {
                  if (Date.now() < suppressClickUntilRef.current) return;
                  void sendRuntimeMessage({ type: 'FOCUS_YTM_TAB' });
                }}
              >
                <div className="sm-exp-title">{nowPlaying.title}</div>
                <div className="sm-exp-artist">{nowPlaying.artist}</div>
              </div>

              <div className="sm-exp-top-actions">
                <button
                  type="button"
                  className="sm-ibtn"
                  title="Like"
                  style={{ color: nowPlaying.isLiked ? 'var(--hi-accent, #e4e4e7)' : '#fff' }}
                  onClick={() => sendCommand('like')}
                >
                  <Heart
                    size={13}
                    fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  className="sm-ibtn"
                  title="Open Maximized Stage"
                  onClick={() =>
                    void sendRuntimeMessage({ type: 'OPEN_STAGE' })
                  }
                >
                  <Maximize2 size={12} />
                </button>
                <button
                  type="button"
                  className={`sm-ibtn ${pinned ? 'sm-ibtn--active' : ''}`}
                  title={pinned ? 'Unpin Island' : 'Pin Expanded'}
                  onClick={() => {
                    const next = !pinned;
                    setPinned(next);
                    if (next) setExpanded(true);
                  }}
                >
                  <Pin size={12} />
                </button>
                <button
                  type="button"
                  className="sm-ibtn"
                  title="Hide on this tab"
                  onClick={() => {
                    setPinned(false);
                    setExpanded(false);
                    setDismissed(true);
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            <div className="sm-exp-scrub">
              <span className="sm-time">{formatSec(displayTime)}</span>
              <div
                className="sm-scrub-bar"
                onClick={(e) => {
                  if (nowPlaying.duration <= 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(
                    0,
                    Math.min(1, (e.clientX - rect.left) / rect.width)
                  );
                  const targetSec = Math.round(ratio * nowPlaying.duration);
                  setDisplayTime(targetSec);
                  setNowPlaying((prev) => ({
                    ...prev,
                    currentTime: targetSec,
                    updatedAt: Date.now(),
                  }));
                  sendCommand('seek', targetSec);
                }}
              >
                <div
                  className="sm-scrub-fill"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="sm-time sm-time--r">
                {formatSec(nowPlaying.duration)}
              </span>
            </div>

            <div className="sm-exp-bottom">
              <div className="sm-exp-transport">
                <button
                  type="button"
                  className="sm-ibtn"
                  title="Previous"
                  onClick={() => sendCommand('previous')}
                >
                  <SkipBack size={13} />
                </button>
                <button
                  type="button"
                  className="sm-ibtn sm-ibtn--play"
                  title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
                  onClick={() => sendCommand('playpause')}
                >
                  {nowPlaying.isPlaying ? (
                    <Pause size={15} fill="currentColor" />
                  ) : (
                    <Play
                      size={15}
                      fill="currentColor"
                      style={{ marginLeft: '1.5px' }}
                    />
                  )}
                </button>
                <button
                  type="button"
                  className="sm-ibtn"
                  title="Next"
                  onClick={() => sendCommand('next')}
                >
                  <SkipForward size={13} />
                </button>
              </div>

              <div className="sm-vol-pill" title="Drag or scroll wheel to adjust volume">
                <button
                  type="button"
                  className="sm-vol-btn"
                  onClick={() =>
                    updateVolume(volume === 0 ? prevVolRef.current : 0, false)
                  }
                >
                  <VolumeIcon size={13} />
                </button>
                <div className="sm-vol-track">
                  <div
                    className="sm-vol-fill"
                    style={{ width: `${volume}%` }}
                  />
                  <input
                    type="range"
                    aria-label="Volume"
                    className="sm-vol-range"
                    min={0}
                    max={100}
                    step={1}
                    value={volume}
                    onChange={(e) => updateVolume(Number(e.target.value), false)}
                  />
                </div>
                <span className="sm-vol-pct">{volume}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {volHudVisible && (
        <div className="sm-vol-hud">
          <VolumeIcon size={12} />
          <span>{volume}%</span>
        </div>
      )}
    </div>
  );
}

let mountedInCurrentRuntime = false;

export default defineContentScript({
  matches: ['https://*/*', 'http://*/*'],
  excludeMatches: ['https://music.youtube.com/*'],
  runAt: 'document_idle',

  main(ctx) {
    // Only mount inside top-level browsing frames, never inside iframes
    if (window !== window.top) return;
    const existingHost = document.getElementById('sm-hyper-island-host');
    // Skip duplicate injection within the same active extension runtime,
    // but replace any orphaned DOM host left behind by an older reloaded build.
    if (existingHost) {
      if (mountedInCurrentRuntime) return;
      existingHost.remove();
    }
    mountedInCurrentRuntime = true;

    // Register all Plus Jakarta Sans subsets synchronously via embedded binary FontFace
    let fontFaceCss = '';
    try {
      injectDocumentFonts(document, true);
      fontFaceCss = ensureShadowPlusJakartaCss(document);
    } catch {
      fontFaceCss = '';
    }

    const host = document.createElement('div');
    host.id = 'sm-hyper-island-host';
    host.style.cssText =
      'position:fixed;inset:0 auto auto 0;top:0;left:0;right:auto;bottom:auto;width:0;height:0;margin:0;padding:0;border:0;outline:none;background:transparent;overflow:visible;z-index:2147483647;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = `${fontFaceCss}\n${ISLAND_CSS}`;
    shadow.appendChild(styleEl);

    const mountEl = document.createElement('div');
    shadow.appendChild(mountEl);
    document.documentElement.appendChild(host);

    const root = createRoot(mountEl);
    root.render(<HyperIslandApp host={host} />);

    ctx.onInvalidated(() => {
      mountedInCurrentRuntime = false;
      try {
        const popEl = host as HTMLElement & { hidePopover?: () => void };
        if (host.hasAttribute('popover') && host.matches(':popover-open')) {
          popEl.hidePopover?.();
        }
      } catch {
        // Ignore popover teardown errors
      }
      root.unmount();
      host.remove();
    });
  },
});
