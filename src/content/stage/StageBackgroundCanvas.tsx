import { useEffect, useRef, type RefObject } from 'react';
import {
  analyzeAudioFrame,
  computeHeatShift,
  INITIAL_BEAT_HEAT,
  type BeatHeatState,
} from '../../lib/audio/beatHeatAnalyzer';
import { oklchToCss } from '../../lib/color/oklch';
import { lerpToneOklab } from '../../lib/color/visualizerPalette';
import { useSuperMusicStore } from '../../shared/store';
import { getVideoElement } from '../dom/ytmSelectors';
import { useAudioEngine } from '../overlay/AudioEngineContext';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface ShockwaveRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  hue: number;
  chroma: number;
  lineWidth: number;
}

export function StageBackgroundCanvas({
  artWrapRef,
  bgArtRef,
}: {
  artWrapRef: RefObject<HTMLDivElement | null>;
  bgArtRef: RefObject<HTMLImageElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioEngine = useAudioEngine();

  const stageOpen = useSuperMusicStore((s) => s.stageOpen);
  const backgroundMode = useSuperMusicStore(
    (s) => s.settings.stage.backgroundMode
  );
  const beatReactivity = useSuperMusicStore(
    (s) => s.settings.stage.beatReactivity
  );
  const heatSensitivity = useSuperMusicStore(
    (s) => s.settings.stage.heatSensitivity
  );
  const backgroundDim = useSuperMusicStore(
    (s) => s.settings.stage.backgroundDim
  );
  const artworkBeatBounce = useSuperMusicStore(
    (s) => s.settings.stage.artworkBeatBounce
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !stageOpen) return;

    audioEngine?.wake();

    let rafId = 0;
    let lastTs = performance.now();
    let lastCanvasDrawMs = 0;
    let phase = 0;
    let lastShockwaveMs = 0;
    let smoothScale = 1;
    let beatHeat: BeatHeatState = { ...INITIAL_BEAT_HEAT };
    let freqData = new Uint8Array(new ArrayBuffer(512));
    let timeData = new Uint8Array(new ArrayBuffer(1024));
    let lastCssSlowSyncMs = 0;
    let rawW = canvas.clientWidth || window.innerWidth || 1280;
    let rawH = canvas.clientHeight || window.innerHeight || 720;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const entry = entries[0];
            if (entry) {
              rawW = entry.contentRect.width || window.innerWidth || rawW;
              rawH = entry.contentRect.height || window.innerHeight || rawH;
            }
          })
        : null;
    resizeObserver?.observe(canvas);

    const shockwaves: ShockwaveRing[] = [];
    const embers: EmberParticle[] = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.05,
      vy: -(0.04 + Math.random() * 0.1),
      r: 1.8 + Math.random() * 4.2,
      alpha: 0.3 + Math.random() * 0.65,
    }));

    const draw = (nowMs: number) => {
      const dtSec = Math.max(0.004, Math.min(0.08, (nowMs - lastTs) / 1000));
      lastTs = nowMs;

      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      const { palette, settings } = useSuperMusicStore.getState();
      const stg = settings.stage;
      const targetFps = Math.max(10, Math.min(60, settings.theme.targetFps ?? 30));

      // Scale render sharpness directly with the chosen FPS / performance profile
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const renderScale =
        targetFps >= 58
          ? dpr
          : targetFps >= 28
            ? Math.min(1, 1440 / Math.max(1, rawW))
            : Math.min(0.6, 960 / Math.max(1, rawW));
      const targetW = Math.max(1, Math.floor(rawW * renderScale));
      const targetH = Math.max(1, Math.floor(rawH * renderScale));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const video = getVideoElement();
      const isPlaying = Boolean(video && !video.paused && !video.ended);

      if (isPlaying && audioEngine && audioEngine.isActive()) {
        const bins = audioEngine.getBeatBinCount();
        if (freqData.length !== bins) {
          freqData = new Uint8Array(new ArrayBuffer(bins));
        }
        if (timeData.length !== bins * 2) {
          timeData = new Uint8Array(new ArrayBuffer(bins * 2));
        }
        if (audioEngine.getBeatFrequencyData(freqData)) {
          audioEngine.getBeatTimeDomainData(timeData);
          beatHeat = analyzeAudioFrame(
            freqData,
            audioEngine.getSampleRate(),
            beatHeat,
            dtSec,
            timeData
          );
        }
      } else {
        beatHeat = {
          ...beatHeat,
          beat: beatHeat.beat * Math.exp(-dtSec * 6),
          thump: beatHeat.thump * Math.exp(-dtSec * 5),
          heat: beatHeat.heat * Math.exp(-dtSec * 2),
        };
      }

      const shift = computeHeatShift(
        palette.vibrant.h,
        beatHeat.heat,
        beatHeat.beat,
        beatHeat.thump,
        stg.heatSensitivity,
        stg.beatReactivity
      );

      const isMonoCover = palette.vibrant.c < 0.03;
      const artTone = lerpToneOklab(
        palette.vibrant,
        palette.accent,
        Math.min(1, beatHeat.heat * 0.6 + beatHeat.beat * 0.4)
      );
      const artGlowChroma = isMonoCover
        ? 0.012
        : Math.min(0.3, artTone.c + shift.chromaBoost * 0.55);

      const clampStageChroma = (baseC: number, boostScale = 1): number =>
        isMonoCover
          ? Math.min(0.02, Math.max(0.004, baseC))
          : Math.min(0.35, baseC + shift.chromaBoost * boostScale);

      // Spawn expanding shockwave ring on kick hits (when Beat Rings are enabled)
      if (
        isPlaying &&
        stg.showBeatRings !== false &&
        beatHeat.beat * stg.beatReactivity > 0.45 &&
        nowMs - lastShockwaveMs > 180
      ) {
        lastShockwaveMs = nowMs;
        const W = rawW;
        const H = rawH;
        shockwaves.push({
          radius: Math.min(W, H) * 0.16,
          maxRadius: Math.max(W, H) * 0.65,
          alpha: Math.min(0.65, 0.34 * stg.beatReactivity),
          hue: isMonoCover ? artTone.h : shift.shiftedHue,
          chroma: clampStageChroma(palette.vibrant.c, 0.9),
          lineWidth: 2.5 + beatHeat.beat * 4.5,
        });
        if (shockwaves.length > 6) shockwaves.shift();
      }

      const artWrapEl = artWrapRef.current;
      const bgArtEl = bgArtRef.current;
      const targetScale = stg.artworkBeatBounce ? shift.scalePulse : 1;
      // Smooth rate-independent follower so 30 fps (Balanced) and 60 fps (High) feel equally fluid
      const scaleRate = targetScale > smoothScale ? 18 : 7.5;
      const scaleAlpha = 1 - Math.exp(-dtSec * scaleRate);
      smoothScale = stg.artworkBeatBounce
        ? smoothScale + (targetScale - smoothScale) * scaleAlpha
        : 1;
      const pulse = Math.abs(smoothScale - 1) < 0.0004 ? 1 : smoothScale;

      // Scope fast GPU compositor-only transform variables strictly to the artwork & bg nodes
      // (never on the root .sm-stage container, avoiding 60fps style recalcs across 500+ lyric spans)
      if (artWrapEl) {
        artWrapEl.style.setProperty('--sm-beat-scale', pulse.toFixed(4));
        artWrapEl.style.setProperty('--sm-beat-tilt', '0deg');
        artWrapEl.style.setProperty(
          '--sm-beat-glow-alpha',
          shift.glowAlpha.toFixed(3)
        );
        if (nowMs - lastCssSlowSyncMs >= 80) {
          lastCssSlowSyncMs = nowMs;
          artWrapEl.style.setProperty(
            '--sm-beat-hue',
            `${shift.shiftedHue.toFixed(1)}`
          );
          artWrapEl.style.setProperty('--sm-art-hue', `${artTone.h.toFixed(1)}`);
          artWrapEl.style.setProperty(
            '--sm-art-glow-chroma',
            `${artGlowChroma.toFixed(3)}`
          );
          artWrapEl.style.setProperty(
            '--sm-art-border-color',
            oklchToCss(
              isMonoCover ? 0.85 : 0.76,
              isMonoCover ? 0.008 : Math.min(0.24, artTone.c * 0.9),
              artTone.h,
              0.32
            )
          );
        }
      }
      if (bgArtEl) {
        bgArtEl.style.setProperty('--sm-bg-scale', shift.bgScale.toFixed(4));
      }

      phase += dtSec * (0.34 * shift.speedMult);

      // Respect user target FPS (60 = native monitor rate; 15/24/30 = throttled for cooler laptops)
      const frameInterval = targetFps >= 58 ? 0 : 1000 / targetFps;
      if (nowMs - lastCanvasDrawMs < frameInterval) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }
      lastCanvasDrawMs = nowMs;

      const ctx = canvas.getContext('2d');
      if (ctx && rawW > 0 && rawH > 0) {
        const W = rawW;
        const H = rawH;
        ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
        ctx.clearRect(0, 0, W, H);

        const artCenterX =
          stg.layout === 'centered'
            ? W * 0.5
            : stg.layout === 'flipped'
              ? W * 0.74
              : W * 0.26;
        const artCenterY = H * 0.46;

        // 1. Base dim UNDERNEATH bright beat glow so energy never gets washed out
        if (stg.backgroundMode === 'oled-void') {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, W, H);
        } else if (stg.backgroundDim > 0) {
          ctx.fillStyle = `rgba(6, 6, 12, ${Math.max(
            0,
            Math.min(0.88, stg.backgroundDim)
          )})`;
          ctx.fillRect(0, 0, W, H);
        }

        // 2. Additive / screen luminous energy modes
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        if (stg.backgroundMode === 'oled-void') {
          const auraR =
            Math.min(W, H) *
            (0.38 + beatHeat.thump * 0.22 * stg.beatReactivity);
          const aura = ctx.createRadialGradient(
            artCenterX,
            artCenterY,
            10,
            artCenterX,
            artCenterY,
            auraR
          );
          aura.addColorStop(
            0,
            oklchToCss(
              0.52 + shift.lightBoost * 0.6,
              clampStageChroma(palette.vibrant.c, 1),
              shift.shiftedHue,
              Math.min(0.75, 0.24 + beatHeat.thump * 0.42 * stg.beatReactivity)
            )
          );
          aura.addColorStop(1, 'transparent');
          ctx.fillStyle = aura;
          ctx.fillRect(0, 0, W, H);
        } else if (stg.backgroundMode === 'beat-heat') {
          const orbs = [
            {
              x: artCenterX + Math.sin(phase * 0.9) * W * 0.08,
              y: artCenterY + Math.cos(phase * 0.7) * H * 0.08,
              r:
                Math.max(W, H) *
                (0.42 + beatHeat.thump * 0.16 * stg.beatReactivity),
              h: shift.shiftedHue,
              l: 0.48 + shift.lightBoost,
              c: clampStageChroma(palette.vibrant.c, 1),
              a: Math.min(0.85, 0.42 + beatHeat.beat * 0.36 * stg.beatReactivity),
            },
            {
              x: W * (0.72 + Math.cos(phase * 0.8) * 0.15),
              y: H * (0.64 + Math.sin(phase * 1.1) * 0.16),
              r:
                Math.max(W, H) *
                (0.42 + beatHeat.heat * 0.14 * stg.heatSensitivity),
              h: (palette.glow2.h + shift.hueShiftDeg * 0.9) % 360,
              l: 0.46 + shift.lightBoost * 0.95,
              c: clampStageChroma(palette.glow2.c, 1),
              a: Math.min(0.78, 0.36 + beatHeat.heat * 0.34),
            },
            {
              x: W * (0.5 + Math.sin(phase * 1.3 + 1.5) * 0.22),
              y: H * (0.42 + Math.cos(phase * 1.05 + 2) * 0.2),
              r:
                Math.max(W, H) *
                (0.34 + beatHeat.beat * 0.16 * stg.beatReactivity),
              h: (palette.accent.h + shift.hueShiftDeg * 1.25) % 360,
              l: 0.52 + shift.lightBoost,
              c: clampStageChroma(palette.accent.c, 1),
              a: Math.min(0.72, 0.28 + beatHeat.beat * 0.38 * stg.beatReactivity),
            },
          ];

          for (const orb of orbs) {
            const g = ctx.createRadialGradient(
              orb.x,
              orb.y,
              8,
              orb.x,
              orb.y,
              orb.r
            );
            g.addColorStop(0, oklchToCss(orb.l, orb.c, orb.h, orb.a));
            g.addColorStop(
              0.42,
              oklchToCss(orb.l * 0.78, orb.c * 0.85, orb.h, orb.a * 0.45)
            );
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
          }
        } else if (stg.backgroundMode === 'aurora-pulse') {
          for (let ribbon = 0; ribbon < 3; ribbon++) {
            const baseY = H * (0.26 + ribbon * 0.22);
            const hue = (shift.shiftedHue + ribbon * 44) % 360;
            const amp =
              H *
              (0.11 +
                beatHeat.heat * 0.12 * stg.heatSensitivity +
                beatHeat.beat * 0.11 * stg.beatReactivity);

            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let i = 0; i <= 26; i++) {
              const t = i / 26;
              const y =
                baseY +
                Math.sin(t * 5.2 + phase * (1.3 + ribbon * 0.4)) * amp +
                Math.cos(t * 9 - phase * 0.85) * (amp * 0.48);
              ctx.lineTo(t * W, y);
            }
            ctx.lineTo(W, H);
            ctx.closePath();

            const grad = ctx.createLinearGradient(0, baseY - amp, 0, H);
            grad.addColorStop(
              0,
              oklchToCss(
                0.58 + shift.lightBoost,
                clampStageChroma(palette.vibrant.c, 1),
                hue,
                Math.min(0.75, 0.3 + beatHeat.beat * 0.34 - ribbon * 0.05)
              )
            );
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.fill();
          }
        } else if (stg.backgroundMode === 'album-blur') {
          // Subtle beat & heat glow wash over the blurred album art
          const blurAuraAlpha = Math.min(
            0.55,
            beatHeat.heat * 0.22 * stg.heatSensitivity +
              beatHeat.beat * 0.24 * stg.beatReactivity
          );
          if (blurAuraAlpha > 0.02) {
            const blurAura = ctx.createRadialGradient(
              artCenterX,
              artCenterY,
              12,
              artCenterX,
              artCenterY,
              Math.max(W, H) * (0.4 + beatHeat.thump * 0.14 * stg.beatReactivity)
            );
            blurAura.addColorStop(
              0,
              oklchToCss(
                0.56 + shift.lightBoost * 0.7,
                clampStageChroma(palette.vibrant.c, 0.8),
                shift.shiftedHue,
                blurAuraAlpha
              )
            );
            blurAura.addColorStop(1, 'transparent');
            ctx.fillStyle = blurAura;
            ctx.fillRect(0, 0, W, H);
          }
        } else if (stg.backgroundMode === 'vinyl-ember') {
          if (stg.showParticles !== false) {
            const speedScale = 0.7 + beatHeat.heat * 2.5 * stg.heatSensitivity;
            const beatBoost = 1 + beatHeat.beat * 1.75 * stg.beatReactivity;

            for (const p of embers) {
              p.x += p.vx * dtSec * speedScale;
              p.y += p.vy * dtSec * speedScale;
              if (p.y < -0.05) {
                p.y = 1.05;
                p.x = Math.random();
              }
              if (p.x < 0) p.x = 1;
              if (p.x > 1) p.x = 0;

              const px = p.x * W;
              const py = p.y * H;
              const radius = p.r * beatBoost;
              const g = ctx.createRadialGradient(px, py, 0, px, py, radius * 4.5);
              g.addColorStop(
                0,
                oklchToCss(
                  0.8 + shift.lightBoost * 0.45,
                  clampStageChroma(palette.accent.c, 1),
                  shift.shiftedHue,
                  Math.min(1, p.alpha * (0.65 + beatHeat.heat * 0.5))
                )
              );
              g.addColorStop(1, 'transparent');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(px, py, radius * 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // 3. Draw & advance expanding beat shockwaves centered on the cover art
        if (stg.showBeatRings !== false) {
          for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i]!;
            sw.radius += dtSec * Math.max(W, H) * 0.55;
            sw.alpha *= Math.exp(-dtSec * 3.4);
            if (sw.alpha < 0.015 || sw.radius > sw.maxRadius) {
              shockwaves.splice(i, 1);
              continue;
            }
            ctx.strokeStyle = oklchToCss(0.76, sw.chroma, sw.hue, sw.alpha);
            ctx.lineWidth = sw.lineWidth;
            ctx.beginPath();
            ctx.arc(artCenterX, artCenterY, sw.radius, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (shockwaves.length > 0) {
          shockwaves.length = 0;
        }

        // 4. Screen-edge bass flash vignette on heavy kicks
        if (beatHeat.beat * stg.beatReactivity > 0.25) {
          const edgeAlpha = Math.min(
            0.34,
            (beatHeat.beat * stg.beatReactivity - 0.25) * 0.28
          );
          const edgeGrad = ctx.createRadialGradient(
            W * 0.5,
            H * 0.5,
            Math.min(W, H) * 0.35,
            W * 0.5,
            H * 0.5,
            Math.max(W, H) * 0.78
          );
          edgeGrad.addColorStop(0, 'transparent');
          edgeGrad.addColorStop(
            1,
            oklchToCss(
              0.62,
              clampStageChroma(palette.vibrant.c, 1),
              shift.shiftedHue,
              edgeAlpha
            )
          );
          ctx.fillStyle = edgeGrad;
          ctx.fillRect(0, 0, W, H);
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
    };
  }, [
    audioEngine,
    stageOpen,
    backgroundMode,
    beatReactivity,
    heatSensitivity,
    backgroundDim,
    artworkBeatBounce,
    artWrapRef,
    bgArtRef,
  ]);

  return <canvas ref={canvasRef} className="sm-stage-bg-canvas" />;
}
