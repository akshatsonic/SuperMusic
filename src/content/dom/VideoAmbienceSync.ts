import { extractPaletteFromUrl } from '../../lib/color/extractPalette';
import {
  extractPaletteFromVideoFrame,
  lerpExtractedPalette,
  paletteOklabDistance,
} from '../../lib/color/videoFramePalette';
import { useSuperMusicStore } from '../../shared/store';
import type { ExtractedPalette } from '../../shared/types';
import { getPlayerElement, getVideoElement, isAdPlaying } from './ytmSelectors';

const SAMPLE_W = 48;
const SAMPLE_H = 27;
const SAMPLE_INTERVAL_MS = 750;
const STORAGE_PERSIST_MS = 2500;
const COMMIT_DELTA_THRESHOLD = 0.028;

function isAudioOnlyMode(): boolean {
  const avToggle = document.querySelector<HTMLElement>('ytmusic-av-toggle');
  if (avToggle?.getAttribute('playback-mode') === 'ATV_PREFERRED') {
    return true;
  }
  const player = getPlayerElement();
  if (player?.getAttribute('playback-mode') === 'ATV_PREFERRED') {
    return true;
  }
  return false;
}

/**
 * Samples live `<video>` frames while a YouTube Music video is playing and
 * smoothly morphs the global OKLCH palette so the background, ambient video glow,
 * navigation bars, Stage, and visualizers all match the current video scene.
 */
export class VideoAmbienceSync {
  private timerId: number | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private smoothed: ExtractedPalette | null = null;
  private lastCommitted: ExtractedPalette | null = null;
  private lastTrackSig = '';
  private lastPersistAt = 0;
  private wasUsingVideo = false;
  private taintedForTrack = false;
  private unsubStore: (() => void) | null = null;
  private destroyed = false;

  start(): void {
    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      const currSig = `${state.nowPlaying.title}::${state.nowPlaying.artworkUrl}`;
      if (currSig !== this.lastTrackSig) {
        this.lastTrackSig = currSig;
        this.resetTrackState();
      }

      if (
        prevState.settings.theme.liveVideoColors &&
        !state.settings.theme.liveVideoColors
      ) {
        this.resetTrackState();
        void this.restoreCoverPalette();
      }
    });

    this.timerId = window.setInterval(() => {
      this.sampleTick();
    }, SAMPLE_INTERVAL_MS);
  }

  destroy(): void {
    this.destroyed = true;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.unsubStore?.();
    this.canvas = null;
    this.ctx = null;
  }

  private resetTrackState(): void {
    this.smoothed = null;
    this.lastCommitted = null;
    this.taintedForTrack = false;
    this.wasUsingVideo = false;
  }

  private ensureCanvas(): CanvasRenderingContext2D | null {
    if (this.ctx) return this.ctx;
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_W;
    canvas.height = SAMPLE_H;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { willReadFrequently: true });
    return this.ctx;
  }

  private async restoreCoverPalette(): Promise<void> {
    if (this.destroyed) return;
    const { nowPlaying } = useSuperMusicStore.getState();
    const url = nowPlaying.artworkUrl || nowPlaying.hiResArtworkUrl;
    if (!url) return;
    const coverPalette = await extractPaletteFromUrl(url);
    if (!this.destroyed) {
      useSuperMusicStore.getState().setPalette(coverPalette);
    }
  }

  private sampleTick(): void {
    if (this.destroyed || document.hidden) return;

    const { settings, nowPlaying, palette } = useSuperMusicStore.getState();
    if (
      settings.theme.active === 'off' ||
      !settings.theme.liveVideoColors ||
      this.taintedForTrack ||
      isAdPlaying()
    ) {
      return;
    }

    if (isAudioOnlyMode()) {
      if (this.wasUsingVideo) {
        this.wasUsingVideo = false;
        this.smoothed = null;
        this.lastCommitted = null;
        void this.restoreCoverPalette();
      }
      return;
    }

    const video = getVideoElement();
    if (
      !video ||
      video.paused ||
      video.ended ||
      video.readyState < 2 ||
      video.videoWidth < 64 ||
      video.videoHeight < 64
    ) {
      return;
    }

    const ctx = this.ensureCanvas();
    if (!ctx) return;

    let imageData: ImageData;
    try {
      ctx.drawImage(video, 0, 0, SAMPLE_W, SAMPLE_H);
      imageData = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H);
    } catch {
      // DRM / cross-origin protected video: fall back cleanly to album art palette
      this.taintedForTrack = true;
      return;
    }

    const rawFramePalette = extractPaletteFromVideoFrame(
      imageData.data,
      `video-frame:${nowPlaying.videoId ?? nowPlaying.title}`
    );
    if (!rawFramePalette) {
      // Dark cut or audio-only black frame: hold current palette smoothly
      return;
    }

    this.wasUsingVideo = true;

    const base = this.smoothed ?? palette;
    const nextSmoothed = this.smoothed
      ? lerpExtractedPalette(base, rawFramePalette, 0.36)
      : lerpExtractedPalette(base, rawFramePalette, 0.55);
    this.smoothed = nextSmoothed;

    if (
      !this.lastCommitted ||
      paletteOklabDistance(this.lastCommitted, nextSmoothed) >=
        COMMIT_DELTA_THRESHOLD
    ) {
      this.lastCommitted = nextSmoothed;
      const now = Date.now();
      const shouldPersist = now - this.lastPersistAt >= STORAGE_PERSIST_MS;
      if (shouldPersist) {
        this.lastPersistAt = now;
      }
      useSuperMusicStore.getState().setPalette(nextSmoothed, shouldPersist);
    }
  }
}
