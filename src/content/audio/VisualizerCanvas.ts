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
  private lastPalette: ExtractedPalette | null = null;
  private targetVizPalette: VisualizerPalette | null = null;
  private currentVizPalette: VisualizerPalette | null = null;
  private unsubStore: (() => void) | null = null;
  private onVisibilityChange: (() => void) | null = null;
  private pollId: number | null = null;

  constructor(private readonly audioEngine: AudioEngine) {}

  start(): void {
    this.syncLoop();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.settings.visualizer !== prevState.settings.visualizer ||
        state.playerUiState !== prevState.playerUiState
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
    const { settings, playerUiState } = useSuperMusicStore.getState();
    const visibleState =
      playerUiState === 'PLAYER_PAGE_OPEN' || playerUiState === 'FULLSCREEN';
    return settings.visualizer.enabled && visibleState && !document.hidden;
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
    }
  }

  private draw = (nowMs: number): void => {
    const dtSec = Math.max(0.004, Math.min(0.08, (nowMs - this.lastTs) / 1000));
    this.lastTs = nowMs;

    if (!this.shouldRender() || !this.canvas) {
      this.rafId = null;
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const targetW = Math.max(1, Math.floor(rect.width * dpr));
    const targetH = Math.max(1, Math.floor(rect.height * dpr));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const ctx = this.canvas.getContext('2d');
    if (ctx && rect.width > 0 && rect.height > 0) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const binCount = this.audioEngine.getFrequencyBinCount();
      if (this.freqData.length !== binCount) {
        this.freqData = new Uint8Array(new ArrayBuffer(binCount));
      }

      const hasFreq = this.audioEngine.getFrequencyData(this.freqData);
      const hasTime = this.audioEngine.getTimeDomainData(this.timeData);

      if (hasFreq && hasTime) {
        const { settings, palette } = useSuperMusicStore.getState();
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
          width: rect.width,
          height: rect.height,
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
