import {
  buildVisualizerPalette,
  lerpVisualizerPalette,
  type VisualizerPalette,
} from '../../lib/color/visualizerPalette';
import { useSuperMusicStore } from '../../shared/store';
import type { ExtractedPalette } from '../../shared/types';
import { getPlayerElement } from '../dom/ytmSelectors';
import type { AudioEngine } from './AudioEngine';
import {
  renderAmbientPulse,
  renderOrbitalRings,
  renderSilkWave,
  renderSpectrumBars,
} from './renderers';

const CANVAS_ID = 'sm-visualizer-canvas';

export class VisualizerCanvas {
  private canvas: HTMLCanvasElement | null = null;
  private rafId: number | null = null;
  private freqData = new Uint8Array(new ArrayBuffer(1024));
  private timeData = new Uint8Array(new ArrayBuffer(2048));
  private peaks = new Float32Array(64);
  private lastTs = performance.now();
  private lastDrawMs = 0;
  private lastPalette: ExtractedPalette | null = null;
  private targetVizPalette: VisualizerPalette | null = null;
  private currentVizPalette: VisualizerPalette | null = null;
  private unsubStore: (() => void) | null = null;
  private onVisibilityChange: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private boxW = 0;
  private boxH = 0;
  private pollId: number | null = null;

  constructor(private readonly audioEngine: AudioEngine) {}

  start(): void {
    this.syncLoop();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.settings.visualizer !== prevState.settings.visualizer ||
        state.playerUiState !== prevState.playerUiState ||
        state.stageOpen !== prevState.stageOpen
      ) {
        this.syncLoop();
      }
    });

    this.onVisibilityChange = () => this.syncLoop();
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.pollId = window.setInterval(() => {
      if (this.shouldRender() && !this.canvas?.isConnected) {
        this.syncLoop();
      }
    }, 2000);
  }

  destroy(): void {
    this.stopLoop();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.unsubStore?.();
    if (this.onVisibilityChange) {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
    }
    this.canvas?.remove();
    this.canvas = null;
  }

  private shouldRender(): boolean {
    const { settings, playerUiState, stageOpen } = useSuperMusicStore.getState();
    const visibleState =
      playerUiState === 'PLAYER_PAGE_OPEN' || playerUiState === 'FULLSCREEN';
    return !stageOpen && settings.visualizer.enabled && visibleState && !document.hidden;
  }

  private syncLoop(): void {
    if (!this.shouldRender()) {
      this.stopLoop();
      if (this.canvas) {
        this.canvas.style.display = 'none';
      }
      return;
    }

    this.ensureMounted();
    if (!this.canvas) return;
    this.canvas.style.display = 'block';

    if (this.rafId === null) {
      this.lastTs = performance.now();
      this.rafId = window.requestAnimationFrame(this.draw);
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private ensureMounted(): void {
    const player = getPlayerElement();
    if (!player) return;

    if (!this.canvas || !this.canvas.isConnected) {
      const existing = document.getElementById(
        CANVAS_ID
      ) as HTMLCanvasElement | null;
      if (existing) {
        this.canvas = existing;
      } else {
        const canvas = document.createElement('canvas');
        canvas.id = CANVAS_ID;
        canvas.style.cssText =
          'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;border-radius:inherit;';
        if (getComputedStyle(player).position === 'static') {
          player.style.position = 'relative';
        }
        player.appendChild(canvas);
        this.canvas = canvas;
      }
      this.boxW = this.canvas.clientWidth || player.clientWidth || 320;
      this.boxH = this.canvas.clientHeight || player.clientHeight || 320;
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver?.disconnect();
        this.resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (entry) {
            this.boxW = entry.contentRect.width || this.boxW;
            this.boxH = entry.contentRect.height || this.boxH;
          }
        });
        this.resizeObserver.observe(this.canvas);
      }
    }
  }

  private draw = (nowMs: number): void => {
    if (!this.shouldRender() || !this.canvas) {
      this.rafId = null;
      return;
    }

    const { settings, palette } = useSuperMusicStore.getState();
    const targetFps = Math.max(10, Math.min(60, settings.theme.targetFps ?? 30));
    const frameInterval = targetFps >= 58 ? 0 : 1000 / targetFps;
    if (nowMs - this.lastDrawMs < frameInterval) {
      this.rafId = window.requestAnimationFrame(this.draw);
      return;
    }
    this.lastDrawMs = nowMs;

    const dtSec = Math.max(0.004, Math.min(0.08, (nowMs - this.lastTs) / 1000));
    this.lastTs = nowMs;

    const dpr =
      targetFps >= 58
        ? Math.min(window.devicePixelRatio || 1, 2)
        : targetFps >= 28
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : 1;
    const w = this.boxW || this.canvas.clientWidth;
    const h = this.boxH || this.canvas.clientHeight;
    const targetW = Math.max(1, Math.floor(w * dpr));
    const targetH = Math.max(1, Math.floor(h * dpr));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const ctx = this.canvas.getContext('2d');
    if (ctx && w > 0 && h > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const binCount = this.audioEngine.getFrequencyBinCount();
      if (this.freqData.length !== binCount) {
        this.freqData = new Uint8Array(new ArrayBuffer(binCount));
      }

      const hasFreq = this.audioEngine.getFrequencyData(this.freqData);
      const hasTime = this.audioEngine.getTimeDomainData(this.timeData);

      if (hasFreq && hasTime) {
        if (palette !== this.lastPalette || !this.targetVizPalette) {
          this.lastPalette = palette;
          this.targetVizPalette = buildVisualizerPalette(palette);
        }
        if (!this.currentVizPalette) {
          this.currentVizPalette = this.targetVizPalette;
        } else {
          this.currentVizPalette = lerpVisualizerPalette(
            this.currentVizPalette,
            this.targetVizPalette,
            1 - Math.exp(-dtSec * 5.0)
          );
        }

        const rc = {
          ctx,
          width: w,
          height: h,
          freqData: this.freqData,
          timeData: this.timeData,
          palette,
          vizPalette: this.currentVizPalette,
          settings: settings.visualizer,
          timeSec: nowMs / 1000,
          peaks: this.peaks,
        };

        switch (settings.visualizer.active) {
          case 'ambient-pulse':
            renderAmbientPulse(rc);
            break;
          case 'spectrum-bars':
            renderSpectrumBars(rc);
            break;
          case 'silk-wave':
            renderSilkWave(rc);
            break;
          case 'orbital-rings':
            renderOrbitalRings(rc);
            break;
        }
      }
    }

    this.rafId = window.requestAnimationFrame(this.draw);
  };
}
