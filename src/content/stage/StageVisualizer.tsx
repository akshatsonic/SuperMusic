import { useEffect, useRef } from 'react';
import {
  buildVisualizerPalette,
  lerpVisualizerPalette,
  type VisualizerPalette,
} from '../../lib/color/visualizerPalette';
import { useSuperMusicStore } from '../../shared/store';
import type { ExtractedPalette } from '../../shared/types';
import {
  renderAmbientPulse,
  renderOrbitalRings,
  renderSilkWave,
  renderSpectrumBars,
} from '../audio/renderers';
import { useAudioEngine } from '../overlay/AudioEngineContext';

export function StageVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioEngine = useAudioEngine();
  const stageOpen = useSuperMusicStore((s) => s.stageOpen);
  const vizSettings = useSuperMusicStore((s) => s.settings.visualizer);
  const showInStage = useSuperMusicStore(
    (s) => s.settings.stage.showVisualizerInStage
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      !audioEngine ||
      !stageOpen ||
      !vizSettings.enabled ||
      !showInStage
    ) {
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    let lastPalette: ExtractedPalette | null = null;
    let targetVizPalette: VisualizerPalette | null = null;
    let currentVizPalette: VisualizerPalette | null = null;
    let freqData = new Uint8Array(new ArrayBuffer(1024));
    const timeData = new Uint8Array(new ArrayBuffer(2048));
    const peaks = new Float32Array(64);

    const draw = (nowMs: number) => {
      const dtSec = Math.max(0.004, Math.min(0.08, (nowMs - lastTs) / 1000));
      lastTs = nowMs;

      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (ctx && rect.width > 0 && rect.height > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);

        const bins = audioEngine.getFrequencyBinCount();
        if (freqData.length !== bins) {
          freqData = new Uint8Array(new ArrayBuffer(bins));
        }

        if (
          audioEngine.getFrequencyData(freqData) &&
          audioEngine.getTimeDomainData(timeData)
        ) {
          const { palette, settings } = useSuperMusicStore.getState();
          if (palette !== lastPalette || !targetVizPalette) {
            lastPalette = palette;
            targetVizPalette = buildVisualizerPalette(palette);
          }
          if (!currentVizPalette) {
            currentVizPalette = targetVizPalette;
          } else {
            currentVizPalette = lerpVisualizerPalette(
              currentVizPalette,
              targetVizPalette,
              1 - Math.exp(-dtSec * 5.0)
            );
          }

          const rc = {
            ctx,
            width: rect.width,
            height: rect.height,
            freqData,
            timeData,
            palette,
            vizPalette: currentVizPalette,
            settings: settings.visualizer,
            timeSec: nowMs / 1000,
            peaks,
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

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [audioEngine, stageOpen, vizSettings.enabled, vizSettings.active, showInStage]);

  if (!vizSettings.enabled || !showInStage) return null;

  return <canvas ref={canvasRef} className="sm-stage-viz-canvas" />;
}
