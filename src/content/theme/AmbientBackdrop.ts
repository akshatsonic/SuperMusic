import { oklchToCss } from '../../lib/color/oklch';
import type { ExtractedPalette, SuperMusicSettings } from '../../shared/types';

const BACKDROP_ID = 'sm-ambient-backdrop';
const CANVAS_W = 320;
const CANVAS_H = 180;

function resolveBackdropSize(targetFps: number): { w: number; h: number } {
  if (targetFps >= 58) return { w: 640, h: 360 };
  if (targetFps >= 28) return { w: 320, h: 180 };
  return { w: 160, h: 90 };
}

interface LerpColors {
  domH: number;
  domC: number;
  h1: number;
  c1: number;
  h2: number;
  c2: number;
  h3: number;
  c3: number;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = ((((b - a) % 360) + 540) % 360) - 180;
  return (((a + diff * t) % 360) + 360) % 360;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function resolveIsLight(settings: SuperMusicSettings): boolean {
  if (settings.theme.active === 'oled') return false;
  if (settings.theme.active === 'frosted') return true;
  if (settings.theme.appearance === 'light') return true;
  if (settings.theme.appearance === 'dark') return false;
  return !window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export class AmbientBackdrop {
  private canvas: HTMLCanvasElement | null = null;
  private rafId: number | null = null;
  private lastTs = performance.now();
  private lastDrawMs = 0;
  private morphUntilMs = 0;
  private scrollPausedUntil = 0;
  private onScroll: (() => void) | null = null;
  private phase = 0;

  private currentSettings: SuperMusicSettings | null = null;
  private targetPalette: ExtractedPalette | null = null;
  private stageOpen = false;
  private currentColors: LerpColors | null = null;

  update(
    settings: SuperMusicSettings,
    palette: ExtractedPalette,
    stageOpen = false
  ): void {
    const enabled = settings.theme.active !== 'off';

    if (!enabled) {
      this.unmount();
      return;
    }

    this.currentSettings = settings;
    if (this.targetPalette !== palette) {
      this.morphUntilMs = performance.now() + 550;
    }
    this.targetPalette = palette;
    this.stageOpen = stageOpen;

    if (!this.currentColors) {
      this.currentColors = {
        domH: palette.dominant.h,
        domC: palette.dominant.c,
        h1: palette.glow1.h,
        c1: palette.glow1.c,
        h2: palette.glow2.h,
        c2: palette.glow2.c,
        h3: palette.accent.h,
        c3: palette.accent.c,
      };
    }

    this.ensureMounted();
    this.renderFrame(0.016);
    this.syncLoop();
  }

  destroy(): void {
    this.unmount();
  }

  private shouldAnimate(): boolean {
    if (!this.currentSettings || !this.canvas) return false;
    return (
      this.currentSettings.theme.ambientMotion &&
      !this.stageOpen &&
      !document.hidden
    );
  }

  private syncLoop(): void {
    if (!this.shouldAnimate()) {
      this.stopLoop();
      return;
    }
    if (this.rafId === null) {
      this.lastTs = performance.now();
      this.lastDrawMs = 0;
      if (!this.onScroll) {
        this.onScroll = () => {
          this.scrollPausedUntil = performance.now() + 160;
        };
        window.addEventListener('scroll', this.onScroll, { passive: true });
      }
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.onScroll) {
      window.removeEventListener('scroll', this.onScroll);
      this.onScroll = null;
    }
  }

  private tick = (nowMs: number): void => {
    if (!this.shouldAnimate()) {
      this.rafId = null;
      return;
    }

    const targetFps = Math.max(
      10,
      Math.min(60, this.currentSettings?.theme.targetFps ?? 30)
    );
    // Run steady background drift AND track morphs at the exact chosen FPS
    const frameInterval = targetFps >= 58 ? 0 : 1000 / targetFps;

    if (
      nowMs < this.scrollPausedUntil ||
      nowMs - this.lastDrawMs < frameInterval
    ) {
      this.rafId = window.requestAnimationFrame(this.tick);
      return;
    }

    const dtSec = Math.max(0.004, Math.min(0.1, (nowMs - this.lastTs) / 1000));
    this.lastTs = nowMs;
    this.lastDrawMs = nowMs;

    this.renderFrame(dtSec);
    this.rafId = window.requestAnimationFrame(this.tick);
  };

  private renderFrame(dtSec: number): void {
    const canvas = this.canvas;
    const settings = this.currentSettings;
    const target = this.targetPalette;
    const cur = this.currentColors;
    if (!canvas || !settings || !target || !cur) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Keep canvas morph aligned with CSS transition (~320-500ms) so UI and backdrop shift together
    const colorLerp = Math.min(1, 1 - Math.exp(-dtSec * 7.5));
    cur.domH = lerpAngle(cur.domH, target.dominant.h, colorLerp);
    cur.domC = lerpNum(cur.domC, target.dominant.c, colorLerp);
    cur.h1 = lerpAngle(cur.h1, target.glow1.h, colorLerp);
    cur.c1 = lerpNum(cur.c1, target.glow1.c, colorLerp);
    cur.h2 = lerpAngle(cur.h2, target.glow2.h, colorLerp);
    cur.c2 = lerpNum(cur.c2, target.glow2.c, colorLerp);
    cur.h3 = lerpAngle(cur.h3, target.accent.h, colorLerp);
    cur.c3 = lerpNum(cur.c3, target.accent.c, colorLerp);

    if (settings.theme.ambientMotion && !this.stageOpen) {
      this.phase += dtSec * 0.65;
    }

    const isOled = settings.theme.active === 'oled';
    const isLight = resolveIsLight(settings);
    const isMono = cur.c1 < 0.03 && cur.c2 < 0.03;
    const vib = Math.max(0.25, Math.min(1.6, settings.theme.vibrancy));
    const bri = Math.max(0.6, Math.min(1.4, settings.theme.brightness));
    const isDynamic = settings.theme.active === 'dynamic';

    const targetFps = Math.max(10, Math.min(60, settings.theme.targetFps ?? 30));
    const { w: W, h: H } = resolveBackdropSize(targetFps);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    // 1. Continuous full-viewport base wash
    if (isOled) {
      ctx.fillStyle = '#000000';
    } else if (isLight) {
      ctx.fillStyle = oklchToCss(
        0.94,
        isMono ? 0.008 : Math.min(0.06, Math.max(0.02, cur.domC * vib * 0.3)),
        cur.domH
      );
    } else {
      const baseL = isDynamic
        ? Math.min(0.22, Math.max(0.11, 0.15 * bri))
        : Math.min(0.18, Math.max(0.085, 0.115 * bri));
      ctx.fillStyle = oklchToCss(
        baseL,
        isMono
          ? 0.012
          : Math.min(
              0.22,
              Math.max(0.04, cur.domC * vib * (isDynamic ? 0.65 : 0.45))
            ),
        cur.domH
      );
    }
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = isLight ? 'multiply' : 'screen';

    const darkChroma = (c: number) =>
      isMono
        ? 0.014
        : Math.min(0.32, Math.max(0.09, c * 1.18) * vib);
    const lightChroma = (c: number) =>
      isMono
        ? 0.008
        : Math.min(0.19, Math.max(0.055, c * 0.65) * vib);

    // Stay faithful to the cover's extracted hues cleanly
    const hueDiff12 = Math.min(
      Math.abs(cur.h1 - cur.h2),
      360 - Math.abs(cur.h1 - cur.h2)
    );
    const h1 = cur.h1;
    const h2 = hueDiff12 < 24 ? (cur.h1 + 28) % 360 : cur.h2;
    const h3 = cur.h3;
    const h4 = lerpAngle(h1, h2, 0.5);

    // 2. 4 wide-sweeping Lissajous OKLCH plasma clouds across full viewport
    const p = this.phase;
    const orbAlpha1 = isLight ? 0.48 : isOled ? 0.48 : isDynamic ? 0.74 : 0.68;
    const orbAlpha2 = isLight ? 0.44 : isOled ? 0.42 : isDynamic ? 0.68 : 0.62;
    const orbAlpha3 = isLight ? 0.4 : isOled ? 0.38 : 0.6;
    const orbAlpha4 = isLight ? 0.36 : isOled ? 0.36 : 0.56;

    const orbs = [
      {
        x: W * (0.5 + Math.sin(p * 0.78) * 0.42),
        y: H * (0.45 + Math.cos(p * 0.62) * 0.37),
        r: W * 0.68,
        h: h1,
        c: isLight ? lightChroma(cur.c1) : darkChroma(cur.c1),
        l: isLight ? 0.79 : isOled ? 0.46 : Math.min(0.62, 0.51 * bri),
        a: orbAlpha1,
      },
      {
        x: W * (0.5 + Math.cos(p * 0.67 + 1.1) * 0.42),
        y: H * (0.52 + Math.sin(p * 0.88 + 0.5) * 0.38),
        r: W * 0.62,
        h: h2,
        c: isLight ? lightChroma(cur.c2) : darkChroma(cur.c2),
        l: isLight ? 0.81 : isOled ? 0.44 : Math.min(0.6, 0.49 * bri),
        a: orbAlpha2,
      },
      {
        x: W * (0.5 + Math.sin(p * 1.05 + 2.4) * 0.4),
        y: H * (0.48 + Math.cos(p * 0.82 + 2.1) * 0.38),
        r: W * 0.55,
        h: h3,
        c: isLight ? lightChroma(cur.c3) : darkChroma(cur.c3),
        l: isLight ? 0.83 : isOled ? 0.46 : Math.min(0.62, 0.52 * bri),
        a: orbAlpha3,
      },
      {
        x: W * (0.5 + Math.cos(p * 0.55 + 3.8) * 0.38),
        y: H * (0.55 + Math.sin(p * 0.72 + 1.6) * 0.36),
        r: W * 0.52,
        h: h4,
        c: isLight ? lightChroma(cur.c1) : darkChroma(cur.c1),
        l: isLight ? 0.82 : isOled ? 0.42 : Math.min(0.58, 0.47 * bri),
        a: orbAlpha4,
      },
    ];

    for (const orb of orbs) {
      const g = ctx.createRadialGradient(orb.x, orb.y, 4, orb.x, orb.y, orb.r);
      g.addColorStop(0, oklchToCss(orb.l, orb.c, orb.h, orb.a));
      g.addColorStop(0.45, oklchToCss(orb.l, orb.c * 0.85, orb.h, orb.a * 0.48));
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Slow-flowing Stage-style aurora silk ribbons across the full viewport
    const waveCount = isLight || isOled ? 2 : 3;
    const waveHues = [h1, h2, h3];
    for (let wave = 0; wave < waveCount; wave++) {
      const baseY = H * (0.24 + wave * 0.25);
      const hue = waveHues[wave % waveHues.length] ?? h1;
      const amp = H * (0.14 + wave * 0.03);

      ctx.beginPath();
      ctx.moveTo(0, H);
      const segments = targetFps >= 58 ? 48 : targetFps >= 28 ? 32 : 20;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y =
          baseY +
          Math.sin(t * 4.5 + p * (1.1 + wave * 0.35)) * amp +
          Math.cos(t * 7.5 - p * 0.75) * (amp * 0.45);
        ctx.lineTo(t * W, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();

      const waveAlpha = isLight
        ? 0.24
        : isOled
          ? 0.22 - wave * 0.08
          : 0.34 - wave * 0.06;

      const wGrad = ctx.createLinearGradient(0, baseY - amp, 0, H);
      wGrad.addColorStop(
        0,
        oklchToCss(
          isLight ? 0.84 : isOled ? 0.44 : Math.min(0.62, 0.5 * bri),
          isLight ? lightChroma(cur.c2) : darkChroma(cur.c2),
          hue,
          waveAlpha
        )
      );
      wGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = wGrad;
      ctx.fill();
    }

    ctx.restore();
  }

  private ensureMounted(): void {
    if (!this.canvas || !this.canvas.isConnected) {
      const existing = document.getElementById(
        BACKDROP_ID
      ) as HTMLCanvasElement | null;
      if (existing) {
        this.canvas = existing;
      } else {
        const canvas = document.createElement('canvas');
        canvas.id = BACKDROP_ID;
        canvas.width = CANVAS_W;
        canvas.height = CANVAS_H;
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText =
          'position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;display:block;opacity:1;';
        document.body.prepend(canvas);
        this.canvas = canvas;
      }
    } else if (document.body.firstElementChild !== this.canvas) {
      document.body.prepend(this.canvas);
    }
    this.canvas.style.display = 'block';
    this.canvas.style.visibility = 'visible';
    this.canvas.style.opacity = '1';
  }

  private unmount(): void {
    this.stopLoop();
    this.canvas?.remove();
    this.canvas = null;
  }
}
