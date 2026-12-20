import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Film,
  Heart,
  ListMusic,
  LocateFixed,
  Maximize,
  Minimize,
  Music2,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Repeat,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import { oklchToCss } from '../../lib/color/oklch';
import { LYRIC_FONT_META } from '../../lib/fonts/fontLoader';
import {
  computeTargetLyricScrollTop,
  findActiveLyricIndex,
  makeLyricsTrackKey,
  stepCriticallyDampedSpring,
} from '../../lib/lyrics/lrcParser';
import { isRtlLyricText } from '../../lib/lyrics/lrcRedParser';
import { VIBE_PRESETS } from '../../shared/defaults';
import { getShortcutHint } from '../../shared/keybinds';
import { useSuperMusicStore } from '../../shared/store';
import type { LyricsData, QueueItem } from '../../shared/types';
import { playQueueItemAt, readYtmQueue } from '../dom/QueueReader';
import {
  executePlayerCommand,
  getPlaybackVolume,
  getVideoElement,
  isAdPlaying,
  isAudioOnlyMode,
  seekVideo,
  syncNativeAvMode,
} from '../dom/ytmSelectors';
import { useAudioEngine } from '../overlay/AudioEngineContext';
import {
  AudioMixerPanel,
  isAudioMixerModified,
} from '../audio/AudioMixerPanel';
import { StageBackgroundCanvas } from './StageBackgroundCanvas';
import { StageCustomizePanel } from './StageCustomizePanel';
import { StageVisualizer } from './StageVisualizer';

type RightTab = 'lyrics' | 'queue';

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

type CaptureStreamVideo = HTMLVideoElement & {
  captureStream?: (fps?: number) => MediaStream;
  mozCaptureStream?: (fps?: number) => MediaStream;
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

function StageVideoCanvas() {
  const mirrorVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasStream, setHasStream] = useState(false);
  const [hasCanvasFrame, setHasCanvasFrame] = useState(false);

  useEffect(() => {
    let rafId = 0;
    let vfcId = 0;
    let vfcVideo: CaptureStreamVideo | null = null;
    let boundVideo: HTMLVideoElement | null = null;
    let attachedStream: MediaStream | null = null;
    let streamSourceVideo: HTMLVideoElement | null = null;
    let streamReady = false;
    let canvasActive = false;
    let lastDrawnVideo: HTMLVideoElement | null = null;
    let lastDrawnTime = -1;
    let lastDrawnSize = '';
    let disposed = false;

    const setStreamState = (next: boolean) => {
      if (streamReady === next) return;
      streamReady = next;
      setHasStream(next);
    };

    const setCanvasState = (next: boolean) => {
      if (canvasActive === next) return;
      canvasActive = next;
      setHasCanvasFrame(next);
    };

    const clearStream = () => {
      if (attachedStream) {
        for (const track of attachedStream.getTracks()) {
          try {
            track.stop();
          } catch {
            // Ignore track stop failures
          }
        }
        attachedStream = null;
      }
      streamSourceVideo = null;
      const mirror = mirrorVideoRef.current;
      if (mirror && mirror.srcObject) {
        mirror.srcObject = null;
      }
      setStreamState(false);
    };

    const tryAttachStream = (video: HTMLVideoElement): boolean => {
      if (disposed || document.hidden) return false;
      const mirror = mirrorVideoRef.current;
      if (!mirror) return false;
      if (
        video.readyState < 2 ||
        video.videoWidth < 64 ||
        video.videoHeight < 64 ||
        isAudioOnlyMode() ||
        isAdPlaying()
      ) {
        if (streamReady) clearStream();
        return false;
      }

      const liveTracks = attachedStream?.getVideoTracks() ?? [];
      if (
        streamSourceVideo === video &&
        liveTracks.some((t) => t.readyState === 'live') &&
        mirror.srcObject === attachedStream
      ) {
        if (!streamReady && mirror.readyState >= 2) {
          setStreamState(true);
        }
        if (mirror.paused) {
          void mirror.play().catch(() => {});
        }
        return true;
      }

      const src = video as CaptureStreamVideo;
      const captureFn = src.captureStream ?? src.mozCaptureStream;
      if (typeof captureFn !== 'function') return false;

      try {
        clearStream();
        const captured = captureFn.call(video);
        const vTracks = captured.getVideoTracks();
        if (vTracks.length === 0) return false;

        // Only mirror video tracks so audio stays exclusively on the main YTM pipeline
        for (const aTrack of captured.getAudioTracks()) {
          try {
            aTrack.stop();
          } catch {
            // Ignore audio track cleanup errors
          }
        }
        const videoOnly = new MediaStream(vTracks);
        attachedStream = videoOnly;
        streamSourceVideo = video;
        mirror.muted = true;
        mirror.srcObject = videoOnly;
        void mirror.play().catch(() => {});
        return true;
      } catch {
        clearStream();
        return false;
      }
    };

    const drawCanvasFrame = (force = false) => {
      if (disposed || document.hidden) return;
      const canvas = canvasRef.current;
      const video = getVideoElement();
      if (
        !canvas ||
        !video ||
        video.readyState < 2 ||
        video.videoWidth < 64 ||
        video.videoHeight < 64 ||
        isAudioOnlyMode() ||
        isAdPlaying()
      ) {
        lastDrawnTime = -1;
        setCanvasState(false);
        return;
      }

      // When GPU captureStream video is actively playing, skip redundant 2D canvas blits
      if (streamReady && !video.paused && !force) {
        return;
      }

      // Cap fallback 2D canvas at 1x CSS pixels (max 720x405) to stay lightweight
      const targetW = Math.min(720, Math.max(320, Math.round(canvas.clientWidth || 560)));
      const targetH = Math.min(405, Math.max(180, Math.round(canvas.clientHeight || 315)));
      const sizeKey = `${targetW}x${targetH}`;
      if (
        !force &&
        canvasActive &&
        video.paused &&
        video === lastDrawnVideo &&
        video.currentTime === lastDrawnTime &&
        sizeKey === lastDrawnSize
      ) {
        return;
      }

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const scale = Math.max(targetW / vw, targetH / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      const dx = (targetW - dw) / 2;
      const dy = (targetH - dh) / 2;

      try {
        ctx.drawImage(video, dx, dy, dw, dh);
        lastDrawnVideo = video;
        lastDrawnTime = video.currentTime;
        lastDrawnSize = sizeKey;
        setCanvasState(true);
      } catch {
        setCanvasState(false);
      }
    };

    const cancelPending = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (vfcId && vfcVideo?.cancelVideoFrameCallback) {
        vfcVideo.cancelVideoFrameCallback(vfcId);
        vfcId = 0;
      }
    };

    const syncSource = (forceCanvas = false) => {
      if (disposed) return;
      bindVideoIfNeeded();
      const video = boundVideo;
      if (!video) {
        clearStream();
        setCanvasState(false);
        return;
      }
      const hasCapture = tryAttachStream(video);
      if (!hasCapture || forceCanvas || !streamReady || video.paused) {
        drawCanvasFrame(forceCanvas);
      }
    };

    const onVideoEvent = () => {
      syncSource(true);
      cancelPending();
      scheduleNext();
    };

    const onMirrorReady = () => {
      const mirror = mirrorVideoRef.current;
      if (mirror && mirror.videoWidth >= 64 && attachedStream) {
        setStreamState(true);
        cancelPending();
      }
    };

    const detachVideo = () => {
      if (!boundVideo) return;
      boundVideo.removeEventListener('loadedmetadata', onVideoEvent);
      boundVideo.removeEventListener('loadeddata', onVideoEvent);
      boundVideo.removeEventListener('playing', onVideoEvent);
      boundVideo.removeEventListener('resize', onVideoEvent);
      boundVideo.removeEventListener('seeked', onVideoEvent);
      boundVideo.removeEventListener('play', onVideoEvent);
      boundVideo.removeEventListener('pause', onVideoEvent);
      boundVideo.removeEventListener('emptied', onVideoEvent);
      boundVideo = null;
    };

    const bindVideoIfNeeded = () => {
      const nextVideo = getVideoElement();
      if (nextVideo === boundVideo) return;
      detachVideo();
      clearStream();
      if (!nextVideo) return;
      boundVideo = nextVideo;
      boundVideo.addEventListener('loadedmetadata', onVideoEvent);
      boundVideo.addEventListener('loadeddata', onVideoEvent);
      boundVideo.addEventListener('playing', onVideoEvent);
      boundVideo.addEventListener('resize', onVideoEvent);
      boundVideo.addEventListener('seeked', onVideoEvent);
      boundVideo.addEventListener('play', onVideoEvent);
      boundVideo.addEventListener('pause', onVideoEvent);
      boundVideo.addEventListener('emptied', onVideoEvent);
    };

    const scheduleNext = () => {
      if (disposed) return;
      bindVideoIfNeeded();
      const video = boundVideo as CaptureStreamVideo | null;

      // Once GPU captureStream is actively presenting frames on the <video>,
      // stop polling per-frame callbacks completely!
      if (streamReady && video && !video.paused && !video.ended) {
        return;
      }

      if (
        video &&
        !video.paused &&
        !video.ended &&
        video.requestVideoFrameCallback
      ) {
        vfcVideo = video;
        vfcId = video.requestVideoFrameCallback(() => {
          vfcId = 0;
          if (!tryAttachStream(video) || !streamReady) {
            drawCanvasFrame(true);
          }
          scheduleNext();
        });
      } else if (video && !video.paused && !video.ended) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          if (!tryAttachStream(video) || !streamReady) {
            drawCanvasFrame(false);
          }
          scheduleNext();
        });
      }
    };

    const mirrorEl = mirrorVideoRef.current;
    mirrorEl?.addEventListener('loadeddata', onMirrorReady);
    mirrorEl?.addEventListener('canplay', onMirrorReady);
    mirrorEl?.addEventListener('playing', onMirrorReady);

    syncSource(true);
    scheduleNext();

    const healthCheckId = window.setInterval(() => {
      if (disposed || document.hidden) return;
      const v = getVideoElement();
      if (v && !isAudioOnlyMode() && !isAdPlaying() && !streamReady) {
        syncSource(false);
        scheduleNext();
      } else if ((!v || isAudioOnlyMode() || isAdPlaying()) && (streamReady || canvasActive)) {
        clearStream();
        setCanvasState(false);
      }
    }, 1000);

    return () => {
      disposed = true;
      window.clearInterval(healthCheckId);
      mirrorEl?.removeEventListener('loadeddata', onMirrorReady);
      mirrorEl?.removeEventListener('canplay', onMirrorReady);
      mirrorEl?.removeEventListener('playing', onMirrorReady);
      cancelPending();
      clearStream();
      detachVideo();
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className={`sm-stage-video-canvas ${
          hasCanvasFrame && !hasStream ? 'sm-stage-video-canvas--active' : ''
        }`}
        aria-hidden="true"
      />
      <video
        ref={mirrorVideoRef}
        muted
        playsInline
        autoPlay
        className={`sm-stage-video-canvas sm-stage-video-stream ${
          hasStream ? 'sm-stage-video-canvas--active' : ''
        }`}
        aria-hidden="true"
      />
    </>
  );
}

export function MaximizedStage() {
  const audioEngine = useAudioEngine();
  const stageOpen = useSuperMusicStore((s) => s.stageOpen);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);
  const openShareCard = useSuperMusicStore((s) => s.openShareCard);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const palette = useSuperMusicStore((s) => s.palette);
  const lyrics = useSuperMusicStore((s) => s.lyrics);
  const lyricsLoading = useSuperMusicStore((s) => s.lyricsLoading);
  const requestLyricsRetry = useSuperMusicStore((s) => s.requestLyricsRetry);
  const settings = useSuperMusicStore((s) => s.settings);
  const updateStage = useSuperMusicStore((s) => s.updateStage);

  const [rightTab, setRightTab] = useState<RightTab>('lyrics');
  const [showLyrics, setShowLyrics] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [mixerOpen, setMixerOpen] = useState(false);
  const mixerModified = isAudioMixerModified(settings.audio);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [liveTime, setLiveTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(() => getPlaybackVolume());
  const [controlsVisible, setControlsVisible] = useState(true);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [isOsFullscreen, setIsOsFullscreen] = useState(
    () => Boolean(document.fullscreenElement)
  );

  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const artWrapRef = useRef<HTMLDivElement | null>(null);
  const bgArtRef = useRef<HTMLImageElement | null>(null);
  const lyricsScrollRef = useRef<HTMLDivElement | null>(null);
  const lineRefsMap = useRef<Map<number, HTMLButtonElement>>(new Map());
  const userScrollingUntilRef = useRef(0);
  const userScrollTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const activeIndexRef = useRef(-1);
  const endedRef = useRef(false);
  const transitionGuardRef = useRef<{ active: boolean; expiresAt: number }>({
    active: false,
    expiresAt: 0,
  });
  const prevTrackKeyRef = useRef('');
  const prevRightTabRef = useRef<RightTab>('lyrics');
  const needsInstantAlignRef = useRef(true);
  const scrollSpringRef = useRef<{
    rafId: number | null;
    velocity: number;
    target: number;
    lastTs: number;
  }>({
    rafId: null,
    velocity: 0,
    target: 0,
    lastTs: 0,
  });

  const currentTrackKey = makeLyricsTrackKey(
    nowPlaying.title,
    nowPlaying.artist
  );
  const matchedLyrics: LyricsData | null =
    lyrics && (!currentTrackKey || lyrics.trackKey === currentTrackKey)
      ? lyrics
      : null;

  const matchedLyricsRef = useRef<LyricsData | null>(matchedLyrics);
  matchedLyricsRef.current = matchedLyrics;
  const lyricOffsetRef = useRef(settings.stage.lyricOffsetSec);
  lyricOffsetRef.current = settings.stage.lyricOffsetSec;

  const cancelScrollSpring = useCallback(() => {
    const spring = scrollSpringRef.current;
    if (spring.rafId !== null) {
      window.cancelAnimationFrame(spring.rafId);
      spring.rafId = null;
    }
    spring.velocity = 0;
  }, []);

  const animateLyricsScrollTo = useCallback(
    (targetTop: number, instant: boolean) => {
      const container = lyricsScrollRef.current;
      if (!container) return;

      const maxScroll = Math.max(
        0,
        container.scrollHeight - container.clientHeight
      );
      const clampedTarget = Math.max(0, Math.min(maxScroll, targetTop));

      if (instant) {
        cancelScrollSpring();
        container.scrollTop = clampedTarget;
        return;
      }

      const spring = scrollSpringRef.current;
      spring.target = clampedTarget;
      if (spring.rafId !== null) {
        // Seamlessly retarget while preserving current momentum
        return;
      }

      spring.lastTs = performance.now();
      const step = (now: number) => {
        const scroller = lyricsScrollRef.current;
        if (!scroller || endedRef.current) {
          spring.rafId = null;
          spring.velocity = 0;
          return;
        }

        const dtSec = Math.max(0.001, (now - spring.lastTs) / 1000);
        spring.lastTs = now;

        const next = stepCriticallyDampedSpring(
          scroller.scrollTop,
          spring.velocity,
          spring.target,
          dtSec,
          52
        );

        scroller.scrollTop = next.position;
        spring.velocity = next.velocity;

        if (next.settled) {
          spring.rafId = null;
          spring.velocity = 0;
          return;
        }

        spring.rafId = window.requestAnimationFrame(step);
      };

      spring.rafId = window.requestAnimationFrame(step);
    },
    [cancelScrollSpring]
  );

  const alignLyricsToIndex = useCallback(
    (idx: number, instant: boolean) => {
      if (
        !stageOpen ||
        rightTab !== 'lyrics' ||
        endedRef.current ||
        isAdPlaying()
      ) {
        return;
      }
      const container = lyricsScrollRef.current;
      if (!container) return;

      if (idx < 0) {
        if (container.scrollTop > 0.5) {
          animateLyricsScrollTo(0, instant);
        }
        return;
      }

      const lineEl = lineRefsMap.current.get(idx);
      if (!lineEl) return;

      const containerRect = container.getBoundingClientRect();
      const lineRect = lineEl.getBoundingClientRect();
      const lineTopInContent =
        lineRect.top - containerRect.top + container.scrollTop;
      const target = computeTargetLyricScrollTop(
        lineTopInContent,
        lineRect.height,
        container.clientHeight,
        container.scrollHeight,
        0.4
      );

      animateLyricsScrollTo(target, instant);
    },
    [stageOpen, rightTab, animateLyricsScrollTo]
  );

  const markUserScrolling = useCallback(() => {
    cancelScrollSpring();
    userScrollingUntilRef.current = Date.now() + 4500;

    if (userScrollTimerRef.current !== null) {
      window.clearTimeout(userScrollTimerRef.current);
      userScrollTimerRef.current = null;
    }

    const curLyrics = matchedLyricsRef.current;
    if (curLyrics?.synced && !endedRef.current) {
      setIsUserScrolling(true);
      userScrollTimerRef.current = window.setTimeout(() => {
        userScrollTimerRef.current = null;
        userScrollingUntilRef.current = 0;
        setIsUserScrolling(false);
        if (!endedRef.current) {
          alignLyricsToIndex(activeIndexRef.current, false);
        }
      }, 4500);
    }
  }, [cancelScrollSpring, alignLyricsToIndex]);

  useEffect(() => {
    if (!stageOpen) {
      prevTrackKeyRef.current = currentTrackKey;
      return;
    }

    if (prevTrackKeyRef.current === '') {
      needsInstantAlignRef.current = true;
    } else if (prevTrackKeyRef.current !== currentTrackKey) {
      cancelScrollSpring();
      if (lyricsScrollRef.current) {
        lyricsScrollRef.current.scrollTop = 0;
      }
      userScrollingUntilRef.current = 0;
      if (userScrollTimerRef.current !== null) {
        window.clearTimeout(userScrollTimerRef.current);
        userScrollTimerRef.current = null;
      }
      setIsUserScrolling(false);
      activeIndexRef.current = -1;
      setActiveIndex(-1);
      setLiveTime(0);
      endedRef.current = false;
      needsInstantAlignRef.current = true;
      transitionGuardRef.current = {
        active: true,
        expiresAt: performance.now() + 1500,
      };
    }

    prevTrackKeyRef.current = currentTrackKey;
  }, [currentTrackKey, stageOpen, cancelScrollSpring]);

  useEffect(() => {
    if (prevRightTabRef.current !== 'lyrics' && rightTab === 'lyrics') {
      needsInstantAlignRef.current = true;
    }
    prevRightTabRef.current = rightTab;
  }, [rightTab]);

  useEffect(() => {
    if (!stageOpen) {
      setCustomizeOpen(false);
      cancelScrollSpring();
      if (userScrollTimerRef.current !== null) {
        window.clearTimeout(userScrollTimerRef.current);
        userScrollTimerRef.current = null;
      }
      setIsUserScrolling(false);
      return;
    }
    audioEngine?.wake();
    needsInstantAlignRef.current = true;

    let rafId = 0;
    let boundVideo: HTMLVideoElement | null = null;
    let lastUiSyncMs = 0;
    let lastUiTime = -1;
    let lastUiDur = -1;
    let lastUiVol = -1;
    let cachedWordIdx = -1;
    let cachedWordEl: HTMLElement | null = null;
    let cachedWords: Array<{
      el: HTMLElement;
      begin: number;
      dur: number;
      lastPct: string;
      lastActive: boolean;
    }> = [];

    const clearCachedWords = () => {
      for (const item of cachedWords) {
        if (item.lastPct) {
          item.el.style.removeProperty('--sm-word-p');
          item.lastPct = '';
        }
        if (item.lastActive) {
          item.el.removeAttribute('data-word-active');
          item.lastActive = false;
        }
      }
      cachedWords = [];
      cachedWordEl = null;
      cachedWordIdx = -1;
    };

    const pushUiClock = (t: number, dur: number, vol: number, force: boolean) => {
      const nowMs = performance.now();
      const timeChanged =
        Math.abs(t - lastUiTime) >= (force ? 0.02 : 0.18) || t === 0;
      const durChanged = Math.abs(dur - lastUiDur) >= 0.5;
      const volChanged = vol !== lastUiVol;

      if (
        !force &&
        !durChanged &&
        !volChanged &&
        nowMs - lastUiSyncMs < 200 &&
        Math.abs(t - lastUiTime) < 0.8
      ) {
        return;
      }

      lastUiSyncMs = nowMs;
      if (timeChanged) {
        lastUiTime = t;
        setLiveTime(t);
      }
      if (durChanged) {
        lastUiDur = dur;
        setDuration(dur);
      }
      if (volChanged) {
        lastUiVol = vol;
        setVolume(vol);
      }
    };

    const onEnded = () => {
      endedRef.current = true;
      cancelScrollSpring();
      if (boundVideo) {
        const t = Number.isFinite(boundVideo.currentTime)
          ? boundVideo.currentTime
          : 0;
        const d = Number.isFinite(boundVideo.duration)
          ? boundVideo.duration
          : 0;
        const v = Math.round((boundVideo.muted ? 0 : boundVideo.volume) * 100);
        pushUiClock(t, d, v, true);
      }
    };

    const onEmptied = () => {
      cancelScrollSpring();
      endedRef.current = false;
      activeIndexRef.current = -1;
      setActiveIndex(-1);
      lastUiTime = 0;
      setLiveTime(0);
      if (lyricsScrollRef.current) {
        lyricsScrollRef.current.scrollTop = 0;
      }
    };

    const onReadyOrSeek = () => {
      transitionGuardRef.current.active = false;
      if (boundVideo) {
        endedRef.current = Boolean(boundVideo.ended);
        const t = Number.isFinite(boundVideo.currentTime)
          ? boundVideo.currentTime
          : 0;
        const d = Number.isFinite(boundVideo.duration)
          ? boundVideo.duration
          : 0;
        const v = Math.round((boundVideo.muted ? 0 : boundVideo.volume) * 100);
        pushUiClock(t, d, v, true);
      }
    };

    const onPlayStateOrVol = () => {
      if (boundVideo) {
        endedRef.current = Boolean(boundVideo.ended);
        const t = Number.isFinite(boundVideo.currentTime)
          ? boundVideo.currentTime
          : 0;
        const d = Number.isFinite(boundVideo.duration)
          ? boundVideo.duration
          : 0;
        const v = Math.round((boundVideo.muted ? 0 : boundVideo.volume) * 100);
        pushUiClock(t, d, v, true);
      }
    };

    const detachVideo = () => {
      if (!boundVideo) return;
      boundVideo.removeEventListener('ended', onEnded);
      boundVideo.removeEventListener('emptied', onEmptied);
      boundVideo.removeEventListener('loadedmetadata', onReadyOrSeek);
      boundVideo.removeEventListener('loadeddata', onReadyOrSeek);
      boundVideo.removeEventListener('seeked', onReadyOrSeek);
      boundVideo.removeEventListener('play', onPlayStateOrVol);
      boundVideo.removeEventListener('pause', onPlayStateOrVol);
      boundVideo.removeEventListener('volumechange', onPlayStateOrVol);
      boundVideo = null;
    };

    const bindVideoIfNeeded = () => {
      const nextVideo = getVideoElement();
      if (nextVideo === boundVideo) return;
      detachVideo();
      if (!nextVideo) return;
      boundVideo = nextVideo;
      boundVideo.addEventListener('ended', onEnded);
      boundVideo.addEventListener('emptied', onEmptied);
      boundVideo.addEventListener('loadedmetadata', onReadyOrSeek);
      boundVideo.addEventListener('loadeddata', onReadyOrSeek);
      boundVideo.addEventListener('seeked', onReadyOrSeek);
      boundVideo.addEventListener('play', onPlayStateOrVol);
      boundVideo.addEventListener('pause', onPlayStateOrVol);
      boundVideo.addEventListener('volumechange', onPlayStateOrVol);
    };

    const tick = () => {
      bindVideoIfNeeded();
      if (boundVideo && !document.hidden) {
        const rawTime = Number.isFinite(boundVideo.currentTime)
          ? boundVideo.currentTime
          : 0;
        const rawDur = Number.isFinite(boundVideo.duration)
          ? boundVideo.duration
          : 0;
        const vol = Math.round(
          (boundVideo.muted ? 0 : boundVideo.volume) * 100
        );
        const nearTrackEnd =
          boundVideo.paused && rawDur > 0 && rawTime >= rawDur - 0.35;
        const isEnded = Boolean(boundVideo.ended) || nearTrackEnd;
        const adActive = isAdPlaying();

        endedRef.current = isEnded;

        if (isEnded) {
          cancelScrollSpring();
          pushUiClock(rawTime, rawDur, vol, false);
        } else if (adActive) {
          cancelScrollSpring();
        } else {
          let effectiveTime = rawTime;
          if (transitionGuardRef.current.active) {
            if (
              rawTime < 2.5 ||
              performance.now() >= transitionGuardRef.current.expiresAt
            ) {
              transitionGuardRef.current.active = false;
            } else {
              effectiveTime = 0;
            }
          }

          const curLyrics = matchedLyricsRef.current;
          const lyricTime = Math.max(0, effectiveTime + lyricOffsetRef.current);
          const nextIdx =
            curLyrics?.synced && curLyrics.lines.length > 0
              ? findActiveLyricIndex(curLyrics.lines, lyricTime, 0.14)
              : -1;

          if (nextIdx !== activeIndexRef.current) {
            clearCachedWords();
            activeIndexRef.current = nextIdx;
            setActiveIndex(nextIdx);
          }

          if (nextIdx >= 0 && curLyrics?.lines[nextIdx]?.words?.length) {
            const activeEl = lineRefsMap.current.get(nextIdx) ?? null;
            if (activeEl && (nextIdx !== cachedWordIdx || activeEl !== cachedWordEl)) {
              cachedWordIdx = nextIdx;
              cachedWordEl = activeEl;
              cachedWords = Array.from(
                activeEl.querySelectorAll<HTMLElement>('.sm-lyric-word')
              )
                .map((el) => {
                  const begin = Number(el.dataset.begin);
                  const end = Number(el.dataset.end);
                  return {
                    el,
                    begin,
                    dur: Number.isFinite(end) ? end - begin : 0,
                    lastPct: '',
                    lastActive: false,
                  };
                })
                .filter((item) => Number.isFinite(item.begin));
            }
            for (const item of cachedWords) {
              const p =
                item.dur <= 0.01
                  ? lyricTime >= item.begin
                    ? 1
                    : 0
                  : Math.max(0, Math.min(1, (lyricTime - item.begin) / item.dur));
              const nextPct = `${(p * 100).toFixed(1)}%`;
              if (nextPct !== item.lastPct) {
                item.lastPct = nextPct;
                item.el.style.setProperty('--sm-word-p', nextPct);
              }
              const isWordActive = p > 0.001 && p < 0.999;
              if (isWordActive !== item.lastActive) {
                item.lastActive = isWordActive;
                if (isWordActive) {
                  item.el.setAttribute('data-word-active', '1');
                } else {
                  item.el.removeAttribute('data-word-active');
                }
              }
            }
          } else if (cachedWords.length > 0) {
            clearCachedWords();
          }

          pushUiClock(effectiveTime, rawDur, vol, false);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    bindVideoIfNeeded();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      detachVideo();
      cancelScrollSpring();
      if (userScrollTimerRef.current !== null) {
        window.clearTimeout(userScrollTimerRef.current);
        userScrollTimerRef.current = null;
      }
    };
  }, [stageOpen, audioEngine, cancelScrollSpring]);

  useEffect(() => {
    if (!stageOpen || rightTab !== 'lyrics' || !matchedLyrics) {
      cancelScrollSpring();
      return;
    }

    if (endedRef.current || isAdPlaying()) {
      cancelScrollSpring();
      return;
    }

    if (Date.now() < userScrollingUntilRef.current) return;

    if (!matchedLyrics.synced) {
      if (needsInstantAlignRef.current && lyricsScrollRef.current) {
        cancelScrollSpring();
        lyricsScrollRef.current.scrollTop = 0;
        needsInstantAlignRef.current = false;
      }
      return;
    }

    const instant = needsInstantAlignRef.current;
    needsInstantAlignRef.current = false;
    alignLyricsToIndex(activeIndex, instant);
  }, [
    activeIndex,
    stageOpen,
    rightTab,
    matchedLyrics?.trackKey,
    matchedLyrics?.synced,
    alignLyricsToIndex,
    cancelScrollSpring,
  ]);

  useEffect(() => {
    if (!stageOpen) return;
    setQueue(readYtmQueue(60));
  }, [stageOpen, rightTab, nowPlaying.title]);

  useEffect(() => {
    const onFsChange = () =>
      setIsOsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!stageOpen) return;
    if (!settings.stage.autoHideControls || customizeOpen || mixerOpen) {
      setControlsVisible(true);
      return;
    }

    const wake = () => {
      setControlsVisible(true);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 3500);
    };

    wake();
    window.addEventListener('mousemove', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    return () => {
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('keydown', wake);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [stageOpen, settings.stage.autoHideControls, customizeOpen, mixerOpen]);

  useEffect(() => {
    if (stageOpen && settings.stage.mediaView === 'video') {
      syncNativeAvMode('video');
    }
  }, [stageOpen, settings.stage.mediaView, nowPlaying.videoId]);

  if (!stageOpen) return null;

  const stg = settings.stage;
  const hasLyrics = Boolean(matchedLyrics && matchedLyrics.lines.length > 0);
  const centerStage =
    stg.layout === 'centered' ||
    (rightTab === 'lyrics' && !showLyrics) ||
    (rightTab === 'lyrics' &&
      !hasLyrics &&
      !lyricsLoading &&
      stg.autoCenterWithoutLyrics);
  const lyricsPanelVisible = !centerStage && rightTab === 'lyrics';

  const toggleLyrics = () => {
    if (lyricsPanelVisible) {
      setShowLyrics(false);
    } else {
      if (stg.layout === 'centered') {
        updateStage({ layout: 'split' });
      }
      setRightTab('lyrics');
      setShowLyrics(true);
    }
  };

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;
  const glow1 = oklchToCss(0.55, palette.glow1.c, palette.glow1.h, 0.36);
  const glow2 = oklchToCss(0.5, palette.glow2.c, palette.glow2.h, 0.28);
  const lyricFontFamily =
    LYRIC_FONT_META[stg.lyricFont]?.cssFamily ??
    LYRIC_FONT_META.jakarta.cssFamily;

  const toggleOsFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection if user gesture expired
    }
  };

  const handleOpenShareFromStage = () => {
    if (matchedLyrics?.lines.length) {
      const start = Math.max(0, activeIndex >= 0 ? activeIndex : 0);
      openShareCard(
        matchedLyrics.lines.slice(start, start + 3).map((l) => l.text)
      );
    } else {
      openShareCard([nowPlaying.title]);
    }
  };

  const closeStage = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    setCustomizeOpen(false);
    setMixerOpen(false);
    setStageOpen(false);
  };

  const isVideoView = stg.mediaView === 'video';
  const isVinyl = !isVideoView && stg.artworkStyle === 'vinyl';

  const artFrameClasses = [
    'sm-stage-art-frame',
    isVideoView ? 'sm-stage-art-frame--video' : '',
    isVinyl ? 'sm-stage-art-frame--vinyl' : '',
    !isVideoView && stg.artworkStyle === 'minimal'
      ? 'sm-stage-art-frame--minimal'
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const artImgClasses = [
    'sm-stage-art-img',
    isVinyl ? 'sm-stage-art-img--vinyl' : '',
    isVinyl && nowPlaying.isPlaying ? 'sm-stage-art-img--spinning' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={stageRootRef}
      className="sm-stage"
      style={
        {
          '--sm-stage-glow-1': glow1,
          '--sm-stage-glow-2': glow2,
        } as React.CSSProperties
      }
    >
      {/* Full-bleed blurred cover art + live Beat & Heat Canvas */}
      <div className="sm-stage-bg">
        {cover && stg.backgroundMode !== 'oled-void' && (
          <img
            ref={bgArtRef}
            src={cover}
            alt=""
            className="sm-stage-bg-art"
            aria-hidden="true"
          />
        )}
        <StageBackgroundCanvas artWrapRef={artWrapRef} bgArtRef={bgArtRef} />
      </div>

      {/* Top Bar */}
      <header
        className={`sm-stage-topbar ${
          !controlsVisible ? 'sm-stage-topbar--hidden' : ''
        }`}
      >
        <div className="sm-stage-brand">
          <SuperMusicLogo size={18} />
          <span>SuperMusic Stage</span>
        </div>

        <div className="sm-stage-pill-tabs" role="toolbar" aria-label="Stage controls">
          <button
            type="button"
            className={`sm-stage-pill-tab ${
              lyricsPanelVisible ? 'sm-stage-pill-tab--active' : ''
            }`}
            aria-pressed={lyricsPanelVisible}
            title={lyricsPanelVisible ? 'Hide Lyrics' : 'Show Lyrics'}
            onClick={toggleLyrics}
          >
            <Music2 size={13} />
            Lyrics
          </button>
          <button
            type="button"
            className={`sm-stage-pill-tab ${
              !centerStage && rightTab === 'queue'
                ? 'sm-stage-pill-tab--active'
                : ''
            }`}
            aria-pressed={!centerStage && rightTab === 'queue'}
            onClick={() => {
              if (stg.layout === 'centered') {
                updateStage({ layout: 'split' });
              }
              setRightTab('queue');
            }}
          >
            <ListMusic size={13} />
            Up Next {queue.length > 0 ? `(${queue.length})` : ''}
          </button>
          <span className="sm-stage-pill-sep" aria-hidden="true" />
          <button
            type="button"
            className={`sm-stage-pill-tab ${
              customizeOpen ? 'sm-stage-pill-tab--active' : ''
            }`}
            aria-pressed={customizeOpen}
            title="Customize Stage (Scene, Lyrics, Visuals, Layout)"
            onClick={() => {
              setCustomizeOpen((v) => !v);
              setMixerOpen(false);
            }}
          >
            <SlidersHorizontal size={13} />
            Customize
          </button>
          <button
            type="button"
            className={`sm-stage-pill-tab ${
              mixerOpen ? 'sm-stage-pill-tab--active' : ''
            }`}
            aria-pressed={mixerOpen}
            title="Audio Mixer (Pitch, Speed, Reverb, 10-Band EQ)"
            onClick={() => {
              setMixerOpen((v) => !v);
              setCustomizeOpen(false);
            }}
          >
            <AudioLines size={13} />
            Mixer
            {mixerModified && (
              <span
                aria-hidden="true"
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  background: 'var(--sm-accent, #e2e8f0)',
                  marginLeft: 1,
                }}
              />
            )}
          </button>
          <button
            type="button"
            className="sm-stage-pill-tab"
            title="Create Lyric Share Card"
            onClick={handleOpenShareFromStage}
          >
            <Share2 size={13} />
            Share
          </button>
        </div>

        <div className="sm-stage-actions">
          <button
            type="button"
            className="sm-stage-btn sm-stage-btn--icon"
            title={`Mini Floating Window${getShortcutHint(settings.utilities.keybinds, 'togglePip')}`}
            onClick={() => setPipOpen(true)}
          >
            <PictureInPicture2 size={14} />
          </button>

          <button
            type="button"
            className="sm-stage-btn sm-stage-btn--icon"
            title="Toggle OS Fullscreen"
            onClick={() => void toggleOsFullscreen()}
          >
            {isOsFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
          </button>

          <button
            type="button"
            className="sm-stage-btn sm-stage-btn--icon"
            title="Exit Stage (Esc)"
            onClick={closeStage}
          >
            <X size={15} />
          </button>
        </div>
      </header>

      {/* Main Split Stage */}
      <main
        className={[
          'sm-stage-main',
          centerStage ? 'sm-stage-main--centered' : '',
          !centerStage && stg.layout === 'flipped'
            ? 'sm-stage-main--flipped'
            : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Artwork + Visualizer + Metadata */}
        <section className="sm-stage-left">
          <div
            className={`sm-stage-media-switch ${
              !controlsVisible ? 'sm-stage-media-switch--hidden' : ''
            }`}
            role="group"
            aria-label="Stage media view"
          >
            <button
              type="button"
              className={`sm-stage-pill-tab ${
                !isVideoView ? 'sm-stage-pill-tab--active' : ''
              }`}
              onClick={() => updateStage({ mediaView: 'cover' })}
            >
              <Music2 size={12} />
              <span>Cover</span>
            </button>
            <button
              type="button"
              className={`sm-stage-pill-tab ${
                isVideoView ? 'sm-stage-pill-tab--active' : ''
              }`}
              onClick={() => {
                updateStage({ mediaView: 'video' });
                syncNativeAvMode('video');
              }}
            >
              <Film size={12} />
              <span>Video</span>
            </button>
          </div>

          <div ref={artWrapRef} className="sm-stage-art-wrap">
            <div
              className="sm-stage-energy-ring"
              style={isVinyl ? { borderRadius: '9999px' } : undefined}
            />
            <div className={artFrameClasses}>
              {cover ? (
                <img
                  src={cover}
                  alt={nowPlaying.title}
                  className={artImgClasses}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'rgb(255 255 255 / 0.3)',
                  }}
                >
                  <Sparkles size={56} />
                </div>
              )}
              {isVideoView && <StageVideoCanvas />}
              {isVinyl && (
                <>
                  <div className="sm-vinyl-grooves" />
                  <div className="sm-vinyl-spindle" />
                </>
              )}
              <StageVisualizer />
            </div>
          </div>

          <div className="sm-stage-meta">
            <div className="sm-stage-title">{nowPlaying.title}</div>
            <div className="sm-stage-artist">{nowPlaying.artist}</div>
            {nowPlaying.album && (
              <div className="sm-stage-album">{nowPlaying.album}</div>
            )}

            <div className="sm-stage-meta-badges">
              <button
                type="button"
                className={`sm-stage-chip ${
                  nowPlaying.isLiked ? 'sm-stage-chip--liked' : ''
                }`}
                onClick={() => executePlayerCommand('like')}
              >
                <Heart
                  size={12}
                  fill={nowPlaying.isLiked ? 'currentColor' : 'none'}
                />
                {nowPlaying.isLiked ? 'Liked' : 'Like'}
              </button>

              {settings.audio.vibeMode !== 'normal' && (
                <span className="sm-stage-chip">
                  {VIBE_PRESETS[settings.audio.vibeMode].label}
                </span>
              )}

              {settings.audio.eqEnabled && (
                <span className="sm-stage-chip">
                  EQ: {settings.audio.preset}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Synced Lyrics or Up-Next Queue */}
        {!centerStage && (
          <section className="sm-stage-right">
            {rightTab === 'lyrics' ? (
              <>
                {matchedLyrics && matchedLyrics.lines.length > 0 && (
                  <div className="sm-lyrics-source">
                    <span>
                      {matchedLyrics.source === 'lrcred'
                        ? matchedLyrics.lines.some((l) =>
                            Boolean(l.words?.length)
                          )
                          ? 'Word Synced • lrc.red'
                          : 'Synced • lrc.red'
                        : `${matchedLyrics.synced ? 'Synced' : 'Plain'} • ${
                            matchedLyrics.source === 'lrclib'
                              ? 'LRCLIB'
                              : 'YouTube Music'
                          }`}
                    </span>
                  </div>
                )}

                {lyricsLoading ? (
                  <div className="sm-lyrics-empty">
                    <Sparkles size={28} />
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>
                      Fetching synced lyrics…
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        marginTop: '4px',
                      }}
                    >
                      <button
                        type="button"
                        className="sm-stage-btn"
                        onClick={() => requestLyricsRetry()}
                      >
                        <RefreshCw size={13} />
                        Retry
                      </button>
                      <button
                        type="button"
                        className="sm-stage-btn"
                        onClick={() => setRightTab('queue')}
                      >
                        <ListMusic size={14} />
                        Show Queue
                      </button>
                    </div>
                  </div>
                ) : hasLyrics ? (
                  <>
                    <div
                      key={matchedLyrics?.trackKey ?? 'no-lyrics'}
                      ref={lyricsScrollRef}
                      className="sm-lyrics-scroll"
                      onWheel={markUserScrolling}
                      onTouchMove={markUserScrolling}
                      onPointerDown={markUserScrolling}
                    >
                      {matchedLyrics!.lines.map((line, idx) => {
                        const syncedReady =
                          matchedLyrics!.synced && activeIndex >= 0;
                        const dist = syncedReady
                          ? Math.abs(idx - activeIndex)
                          : 0;
                        const isActive = syncedReady && dist === 0;
                        const isNear = syncedReady && dist === 1;
                        const isMid = syncedReady && dist === 2;
                        const isFar = syncedReady && dist >= 3;
                        const isPast = syncedReady && idx < activeIndex;
                        const isFuture = syncedReady && idx > activeIndex;
                        const isFutureBlur = isFuture && stg.blurInactiveLyrics;
                        const isRtl = isRtlLyricText(line.text);

                        return (
                          <button
                            key={`${idx}-${line.timeSec ?? 'p'}`}
                            ref={(el) => {
                              if (el) lineRefsMap.current.set(idx, el);
                              else lineRefsMap.current.delete(idx);
                            }}
                            type="button"
                            dir={isRtl ? 'rtl' : undefined}
                            onClick={(e) => {
                              if (e.shiftKey) {
                                openShareCard(
                                  matchedLyrics!.lines
                                    .slice(idx, idx + 3)
                                    .map((l) => l.text)
                                );
                                return;
                              }
                              if (line.timeSec !== null) {
                                userScrollingUntilRef.current = 0;
                                if (userScrollTimerRef.current !== null) {
                                  window.clearTimeout(
                                    userScrollTimerRef.current
                                  );
                                  userScrollTimerRef.current = null;
                                }
                                setIsUserScrolling(false);
                                endedRef.current = false;
                                transitionGuardRef.current.active = false;
                                seekVideo(
                                  Math.max(0, line.timeSec - stg.lyricOffsetSec)
                                );
                              }
                            }}
                            title={
                              line.timeSec !== null
                                ? `Click to jump to ${formatSec(line.timeSec)} • Shift+Click to share`
                                : 'Shift+Click to share line'
                            }
                            style={{
                              fontSize: `${stg.lyricFontSize}px`,
                              fontFamily: lyricFontFamily,
                            }}
                            className={[
                              'sm-lyric-line',
                              stg.lyricAlign === 'center'
                                ? 'sm-lyric-line--center'
                                : '',
                              stg.lyricSpacing === 'compact'
                                ? 'sm-lyric-line--compact'
                                : stg.lyricSpacing === 'airy'
                                  ? 'sm-lyric-line--airy'
                                  : '',
                              !syncedReady ? 'sm-lyric-line--idle' : '',
                              isActive ? 'sm-lyric-line--active' : '',
                              isNear ? 'sm-lyric-line--near' : '',
                              isMid ? 'sm-lyric-line--mid' : '',
                              isFar ? 'sm-lyric-line--far' : '',
                              isPast ? 'sm-lyric-line--past' : '',
                              isFutureBlur ? 'sm-lyric-line--future-blur' : '',
                              isActive && stg.lyricGlow
                                ? 'sm-lyric-line--glow'
                                : '',
                              isRtl ? 'sm-lyric-line--rtl' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {line.words && line.words.length > 0
                              ? line.words.map((word, wIdx) => (
                                  <Fragment key={wIdx}>
                                    <span
                                      className="sm-lyric-word"
                                      data-begin={word.timeSec}
                                      data-end={word.endSec}
                                    >
                                      {word.text}
                                    </span>
                                    {!word.joinNext &&
                                    wIdx < line.words!.length - 1
                                      ? ' '
                                      : null}
                                  </Fragment>
                                ))
                              : line.text}
                          </button>
                        );
                      })}
                    </div>

                    {isUserScrolling &&
                      matchedLyrics?.synced &&
                      activeIndex >= 0 &&
                      !endedRef.current && (
                        <button
                          type="button"
                          className="sm-lyrics-resync-btn"
                          onClick={() => {
                            userScrollingUntilRef.current = 0;
                            if (userScrollTimerRef.current !== null) {
                              window.clearTimeout(userScrollTimerRef.current);
                              userScrollTimerRef.current = null;
                            }
                            setIsUserScrolling(false);
                            alignLyricsToIndex(activeIndexRef.current, false);
                          }}
                        >
                          <LocateFixed size={13} />
                          Sync to current line
                        </button>
                      )}
                  </>
                ) : (
                  <div className="sm-lyrics-empty">
                    <Music2 size={32} />
                    <div
                      style={{ fontSize: '16px', fontWeight: 700, color: '#fff' }}
                    >
                      No lyrics found for this track
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <button
                        type="button"
                        className="sm-stage-btn"
                        onClick={() => requestLyricsRetry()}
                      >
                        <RefreshCw size={13} />
                        Retry Lyrics
                      </button>
                      <button
                        type="button"
                        className="sm-stage-btn"
                        onClick={() => setRightTab('queue')}
                      >
                        <ListMusic size={14} />
                        View Up Next Queue
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="sm-queue-list">
                {queue.length === 0 ? (
                  <div className="sm-lyrics-empty">
                    <ListMusic size={28} />
                    <div>
                      Queue is empty — start a radio or playlist in YouTube Music
                    </div>
                  </div>
                ) : (
                  queue.map((item) => (
                    <button
                      key={`${item.index}-${item.title}`}
                      type="button"
                      className={`sm-queue-item ${
                        item.isPlaying ? 'sm-queue-item--active' : ''
                      }`}
                      onClick={() => {
                        playQueueItemAt(item.index);
                        window.setTimeout(
                          () => setQueue(readYtmQueue(60)),
                          350
                        );
                      }}
                    >
                      {item.artworkUrl ? (
                        <img
                          src={item.artworkUrl}
                          alt=""
                          className="sm-queue-thumb"
                        />
                      ) : (
                        <div className="sm-queue-thumb" />
                      )}
                      <div className="sm-queue-info">
                        <div className="sm-queue-title">{item.title}</div>
                        <div className="sm-queue-artist">{item.artist}</div>
                      </div>
                      <span className="sm-queue-dur">{item.duration}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Slide-out Stage Studio Customizer */}
      {customizeOpen && (
        <StageCustomizePanel onClose={() => setCustomizeOpen(false)} />
      )}

      {/* Compact Stage Audio Mixer */}
      {mixerOpen && (
        <AudioMixerPanel
          variant="dock"
          onClose={() => setMixerOpen(false)}
          onWakeAudio={() => audioEngine?.wake()}
        />
      )}

      {/* Auto-hiding Bottom Transport Bar */}
      <footer
        className={`sm-transport ${
          !controlsVisible ? 'sm-transport--hidden' : ''
        }`}
      >
        <div className="sm-scrubber-row">
          <span className="sm-time">{formatSec(liveTime)}</span>
          <input
            type="range"
            className="sm-scrubber"
            min={0}
            max={Math.max(1, duration)}
            step={0.25}
            value={Math.min(liveTime, Math.max(1, duration))}
            onChange={(e) => {
              const target = Number(e.target.value);
              userScrollingUntilRef.current = 0;
              if (userScrollTimerRef.current !== null) {
                window.clearTimeout(userScrollTimerRef.current);
                userScrollTimerRef.current = null;
              }
              setIsUserScrolling(false);
              endedRef.current = false;
              transitionGuardRef.current.active = false;
              setLiveTime(target);
              seekVideo(target);
            }}
          />
          <span className="sm-time sm-time--right">{formatSec(duration)}</span>
        </div>

        <div className="sm-transport-controls">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="sm-tbtn"
              title="Shuffle"
              onClick={() => executePlayerCommand('shuffle')}
            >
              <Shuffle size={16} />
            </button>
            <button
              type="button"
              className="sm-tbtn"
              title="Repeat"
              onClick={() => executePlayerCommand('repeat')}
            >
              <Repeat size={16} />
            </button>
          </div>

          <div className="sm-transport-center">
            <button
              type="button"
              className="sm-tbtn"
              title="Previous"
              onClick={() => executePlayerCommand('previous')}
            >
              <SkipBack size={20} />
            </button>
            <button
              type="button"
              className="sm-tbtn sm-tbtn--play"
              title={nowPlaying.isPlaying ? 'Pause' : 'Play'}
              onClick={() => executePlayerCommand('playpause')}
            >
              {nowPlaying.isPlaying ? (
                <Pause size={21} fill="currentColor" />
              ) : (
                <Play
                  size={21}
                  fill="currentColor"
                  style={{ marginLeft: '2px' }}
                />
              )}
            </button>
            <button
              type="button"
              className="sm-tbtn"
              title="Next"
              onClick={() => executePlayerCommand('next')}
            >
              <SkipForward size={20} />
            </button>
          </div>

          <div className="sm-volume-box">
            <button
              type="button"
              className="sm-tbtn"
              title={volume === 0 ? 'Unmute' : 'Mute'}
              onClick={() => {
                const next = volume === 0 ? 80 : 0;
                setVolume(next);
                executePlayerCommand('volume', next);
              }}
            >
              {volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              className="sm-volume-range"
              min={0}
              max={100}
              step={1}
              value={volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                executePlayerCommand('volume', next);
              }}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
