import type { LyricsLine } from '../../shared/types';

/**
 * Strips common YouTube video noise suffixes from track titles so LRCLIB
 * matches accurately (e.g. "(Official Music Video)", "[Lyrics]", "(HD)").
 */
export function cleanTrackTitle(raw: string): string {
  return raw
    .replace(
      /\s*[\(\[]\s*(official\s*(music\s*)?(video|audio|lyric\s*video|visualizer)|lyrics?|audio|hd|4k|hq|explicit|remastered(\s*\d{4})?)\s*[\)\]]/gi,
      ''
    )
    .replace(/\s+-\s+(official\s*(music\s*)?(video|audio)|lyrics?)$/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const TIMESTAMP_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

/**
 * Parses standard LRC synced lyrics (including multi-timestamp lines) into a
 * sorted array of LyricsLine entries.
 */
export function parseLrc(lrcText: string): LyricsLine[] {
  if (!lrcText.trim()) return [];
  const parsed: LyricsLine[] = [];

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const timestamps: number[] = [];
    TIMESTAMP_REGEX.lastIndex = 0;

    let match: RegExpExecArray | null;
    while ((match = TIMESTAMP_REGEX.exec(rawLine)) !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fracRaw = match[3] ?? '0';
      const frac =
        fracRaw.length === 3
          ? Number(fracRaw) / 1000
          : fracRaw.length === 2
            ? Number(fracRaw) / 100
            : Number(fracRaw) / 10;
      timestamps.push(Number((minutes * 60 + seconds + frac).toFixed(3)));
    }

    if (timestamps.length === 0) continue;

    const text = rawLine.replace(TIMESTAMP_REGEX, '').trim();
    if (!text) continue;

    for (const timeSec of timestamps) {
      parsed.push({ timeSec, text });
    }
  }

  return parsed.sort((a, b) => (a.timeSec ?? 0) - (b.timeSec ?? 0));
}

export function parsePlainLyrics(text: string): LyricsLine[] {
  if (!text.trim()) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => ({ timeSec: null, text: line }));
}

/**
 * Binary-searches sorted synced lyrics to return the active line index for
 * `currentTimeSec` (with slight positive lead compensation so highlights feel snappy).
 */
export function findActiveLyricIndex(
  lines: LyricsLine[],
  currentTimeSec: number,
  leadSec = 0.15
): number {
  if (lines.length === 0) return -1;
  const firstTime = lines[0]?.timeSec;
  if (firstTime === null || firstTime === undefined) return -1;

  const target = currentTimeSec + leadSec;
  if (target < firstTime) return -1;

  let lo = 0;
  let hi = lines.length - 1;
  let best = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const t = lines[mid]?.timeSec;
    if (t === null || t === undefined) {
      hi = mid - 1;
      continue;
    }
    if (t <= target) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return best;
}

/**
 * Normalizes track title + artist into a canonical lookup/match key.
 */
export function makeLyricsTrackKey(title: string, artist: string): string {
  const t = cleanTrackTitle(title).toLowerCase();
  const a = artist.trim().toLowerCase();
  if (!t || t === 'ready for music') return '';
  return `${t}::${a}`;
}

/**
 * Computes the clamped scrollTop needed to position a lyric line comfortably
 * around `anchorRatio` (default 40%) of the viewport height.
 */
export function computeTargetLyricScrollTop(
  lineTopInContent: number,
  lineHeight: number,
  containerHeight: number,
  scrollHeight: number,
  anchorRatio = 0.4
): number {
  if (
    !Number.isFinite(lineTopInContent) ||
    !Number.isFinite(lineHeight) ||
    !Number.isFinite(containerHeight) ||
    !Number.isFinite(scrollHeight) ||
    containerHeight <= 0 ||
    scrollHeight <= containerHeight
  ) {
    return 0;
  }

  const maxScroll = Math.max(0, scrollHeight - containerHeight);
  const rawTarget =
    lineTopInContent + lineHeight / 2 - containerHeight * anchorRatio;
  return Math.max(0, Math.min(maxScroll, rawTarget));
}

/**
 * Exact closed-form critically damped harmonic spring step (zero overshoot,
 * unconditionally stable across refresh rates) for smooth lyric scrolling.
 */
export function stepCriticallyDampedSpring(
  current: number,
  velocity: number,
  target: number,
  dtSec: number,
  stiffness = 52
): { position: number; velocity: number; settled: boolean } {
  const dt = Math.max(0, Math.min(0.05, Number.isFinite(dtSec) ? dtSec : 0));
  const omega = Math.sqrt(Math.max(1, stiffness));
  const x0 = current - target;
  const decay = Math.exp(-omega * dt);
  const c2 = velocity + omega * x0;
  const nextOffset = decay * (x0 + c2 * dt);
  const nextVelocity = decay * (velocity - omega * c2 * dt);

  if (Math.abs(nextOffset) < 0.35 && Math.abs(nextVelocity) < 1.5) {
    return { position: target, velocity: 0, settled: true };
  }

  return {
    position: target + nextOffset,
    velocity: nextVelocity,
    settled: false,
  };
}
