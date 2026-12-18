export interface TrackFadeParams {
  currentTime: number;
  duration: number;
  fadeDurationSec: number;
  enabled: boolean;
  isAd: boolean;
}

/**
 * Computes a silky cosine S-curve gain multiplier in [0.001, 1.0] for smooth
 * track fade-in (start of song) and fade-out (end of song) without touching
 * the user's volume slider.
 */
export function computeTrackFadeGain(params: TrackFadeParams): number {
  const { currentTime, duration, fadeDurationSec, enabled, isAd } = params;

  if (
    !enabled ||
    isAd ||
    !Number.isFinite(currentTime) ||
    !Number.isFinite(duration) ||
    duration <= 2 ||
    fadeDurationSec <= 0.05
  ) {
    return 1;
  }

  // Cap effective fade so very short interludes still reach full loudness cleanly
  const effFade = Math.min(Math.max(0.5, fadeDurationSec), duration * 0.25);

  const clampedTime = Math.max(0, Math.min(duration, currentTime));
  const remaining = duration - clampedTime;

  let factor = 1;
  if (clampedTime < effFade) {
    const t = clampedTime / effFade;
    // Equal-power cosine S-curve: smooth bloom from silence without feeling sluggish
    factor = 0.5 - 0.5 * Math.cos(t * Math.PI);
  } else if (remaining < effFade) {
    const t = remaining / effFade;
    factor = 0.5 - 0.5 * Math.cos(t * Math.PI);
  }

  // Avoid exact 0 so exponential/target Web Audio ramps stay numerically clean
  return Math.max(0.001, Math.min(1, factor));
}
