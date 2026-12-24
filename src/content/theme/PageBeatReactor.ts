import {
  analyzeAudioFrame,
  computeHeatShift,
  INITIAL_BEAT_HEAT,
  type BeatHeatState,
} from '../../lib/audio/beatHeatAnalyzer';
import { useSuperMusicStore } from '../../shared/store';
import type { AudioEngine } from '../audio/AudioEngine';
import { getPlayerElement, getVideoElement } from '../dom/ytmSelectors';

export class PageBeatReactor {
  private rafId: number | null = null;
  private beatHeat: BeatHeatState = { ...INITIAL_BEAT_HEAT };
  private freqData = new Uint8Array(new ArrayBuffer(512));
  private timeData = new Uint8Array(new ArrayBuffer(1024));
  private lastTs = 0;
  private lastWriteMs = 0;
  private smoothScale = 1;
  private unsubStore: (() => void) | null = null;
  private onVisibilityChange: (() => void) | null = null;

  constructor(private readonly audioEngine: AudioEngine) {}

  start(): void {
    this.syncLoop();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.stageOpen !== prevState.stageOpen ||
        state.playerUiState !== prevState.playerUiState ||
        state.nowPlaying.isPlaying !== prevState.nowPlaying.isPlaying ||
        state.settings.polish.cinemaMode !==
          prevState.settings.polish.cinemaMode ||
        state.settings.theme.beatReactive !==
          prevState.settings.theme.beatReactive ||
        state.settings.theme.active !== prevState.settings.theme.active
      ) {
        this.syncLoop();
      }
    });

    this.onVisibilityChange = () => this.syncLoop();
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  destroy(): void {
    this.stopLoop();
    this.resetVars();
    this.unsubStore?.();
    if (this.onVisibilityChange) {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  private shouldRun(): boolean {
    const state = useSuperMusicStore.getState();
    // In Cinema Mode, keep the top video/cover box and Cover|Video switcher rock-steady
    // (preventing beat scale transforms from breaking hardware-video rounded corners)
    const cinemaActive =
      state.settings.polish.cinemaMode &&
      state.playerUiState === 'PLAYER_PAGE_OPEN';
    const playerVisible =
      state.playerUiState === 'PLAYER_PAGE_OPEN' ||
      state.playerUiState === 'MINIPLAYER';
    return (
      !state.stageOpen &&
      !cinemaActive &&
      playerVisible &&
      state.nowPlaying.isPlaying &&
      state.settings.theme.beatReactive &&
      state.settings.theme.active !== 'off' &&
      !document.hidden
    );
  }

  private syncLoop(): void {
    if (!this.shouldRun()) {
      this.stopLoop();
      this.resetVars();
      return;
    }

    if (this.rafId === null) {
      this.lastTs = performance.now();
      this.lastWriteMs = 0;
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private resetVars(): void {
    this.smoothScale = 1;
    const playerEl = getPlayerElement();
    if (playerEl) {
      playerEl.style.removeProperty('--sm-page-art-scale');
    }
  }

  private tick = (nowMs: number): void => {
    if (!this.shouldRun()) {
      this.rafId = null;
      this.resetVars();
      return;
    }

    const targetFps = Math.max(
      10,
      Math.min(60, useSuperMusicStore.getState().settings.theme.targetFps ?? 30)
    );
    const frameInterval = targetFps >= 58 ? 0 : 1000 / targetFps;
    if (nowMs - this.lastWriteMs < frameInterval) {
      this.rafId = window.requestAnimationFrame(this.tick);
      return;
    }

    const dtSec = Math.max(0.004, Math.min(0.08, (nowMs - this.lastTs) / 1000));
    this.lastTs = nowMs;
    this.lastWriteMs = nowMs;

    const { settings, palette } = useSuperMusicStore.getState();
    const video = getVideoElement();
    const isPlaying = Boolean(video && !video.paused && !video.ended);

    if (isPlaying && this.audioEngine.isActive()) {
      const bins = this.audioEngine.getBeatBinCount();
      if (this.freqData.length !== bins) {
        this.freqData = new Uint8Array(new ArrayBuffer(bins));
      }
      if (this.timeData.length !== bins * 2) {
        this.timeData = new Uint8Array(new ArrayBuffer(bins * 2));
      }

      if (this.audioEngine.getBeatFrequencyData(this.freqData)) {
        this.audioEngine.getBeatTimeDomainData(this.timeData);
        this.beatHeat = analyzeAudioFrame(
          this.freqData,
          this.audioEngine.getSampleRate(),
          this.beatHeat,
          dtSec,
          this.timeData
        );
      }
    } else {
      this.beatHeat = {
        ...this.beatHeat,
        beat: this.beatHeat.beat * Math.exp(-dtSec * 6),
        thump: this.beatHeat.thump * Math.exp(-dtSec * 5),
        heat: this.beatHeat.heat * Math.exp(-dtSec * 2),
      };
    }

    const intensity = Math.max(0.2, Math.min(2.0, settings.theme.beatIntensity));
    const shift = computeHeatShift(
      palette.vibrant.h,
      this.beatHeat.heat,
      this.beatHeat.beat,
      this.beatHeat.thump,
      intensity,
      intensity
    );

    const targetArtScale = Math.min(1.028, 1 + (shift.scalePulse - 1) * 0.34);
    const scaleRate = targetArtScale > this.smoothScale ? 18 : 7.5;
    const scaleAlpha = 1 - Math.exp(-dtSec * scaleRate);
    this.smoothScale += (targetArtScale - this.smoothScale) * scaleAlpha;
    const artScale =
      Math.abs(this.smoothScale - 1) < 0.0004 ? 1 : this.smoothScale;

    // Scope CSS custom property strictly to <ytmusic-player> (compositor-only scale, zero box-shadow re-rasterization!)
    const playerEl = getPlayerElement();
    if (playerEl) {
      playerEl.style.setProperty('--sm-page-art-scale', artScale.toFixed(4));
    }

    this.rafId = window.requestAnimationFrame(this.tick);
  };
}
