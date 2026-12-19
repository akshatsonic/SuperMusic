import type {
  LrcRedFetchPayload,
  LyricsLine,
  LyricsWord,
} from '../../shared/types';
import { cleanTrackTitle } from './lrcParser';

export interface LrcRedSearchHit {
  isrc?: string;
  title?: string;
  artist?: string;
  album?: string;
  duration?: number;
  score?: number;
}

interface LrcRedSyllable {
  begin?: number;
  end?: number;
  text?: string;
}

interface LrcRedSongLine {
  begin?: number;
  end?: number;
  text?: string;
  timed?: boolean;
  words?: LrcRedSyllable[][];
}

interface LrcRedSongPayload {
  lyrics?: {
    sync?: string;
    lines?: LrcRedSongLine[];
  };
}

const ISRC_RE = /^[A-Z0-9]{12}$/i;
const MAX_DURATION_DELTA_SEC = 5.5;
const RTL_RE = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;

function normalizeText(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/\p{Mn}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitArtists(raw: string): string[] {
  return raw
    .replace(/\s*-\s*topic$/i, '')
    .split(/\s*(?:,|&|\/|\band\b|\bx\b|\bwith\b|\bfeat\.?|\bft\.?|\bfeaturing\b)\s*/i)
    .map((part) => normalizeText(part))
    .filter((part) => part.length > 0);
}

function scoreTitleMatch(wantedRaw: string, candidateRaw: string): number {
  const wanted = normalizeText(cleanTrackTitle(wantedRaw));
  const candidate = normalizeText(cleanTrackTitle(candidateRaw));
  if (!wanted || !candidate) return 0;
  if (wanted === candidate) return 3;

  const wantedWords = wanted.split(' ').filter(Boolean);
  const candSet = new Set(candidate.split(' ').filter(Boolean));
  const candWords = candidate.split(' ').filter(Boolean);
  if (
    wantedWords.length > 0 &&
    wantedWords.every((w) => candSet.has(w)) &&
    candWords.length <= wantedWords.length + 2
  ) {
    return 2;
  }

  // Fallback for "Song (Remix)" or minor punctuation differences only if wanted covers most words
  const hits = wantedWords.filter((w) => candSet.has(w)).length;
  if (wantedWords.length >= 2 && hits === wantedWords.length) {
    return 1;
  }
  return 0;
}

function artistOverlaps(wantedArtist: string, candidateArtist: string): boolean {
  const wantedList = splitArtists(wantedArtist);
  const candNorm = normalizeText(candidateArtist);
  const candList = splitArtists(candidateArtist);
  if (wantedList.length === 0 || candList.length === 0) return false;

  return wantedList.some((w) =>
    candList.some((c) => c === w || candNorm.includes(w) || w.includes(c))
  );
}

/**
 * Selects the best verified ISRC match from `lrc.red` search/match hits,
 * enforcing title, artist overlap, and strict track duration tolerance.
 */
export function pickBestLrcRedHit(
  hits: LrcRedSearchHit[],
  wantedTitle: string,
  wantedArtist: string,
  wantedDurationSec: number
): LrcRedSearchHit | null {
  if (!Array.isArray(hits) || hits.length === 0) return null;

  let bestHit: LrcRedSearchHit | null = null;
  let bestRank = -Infinity;

  for (const hit of hits) {
    const isrc = typeof hit.isrc === 'string' ? hit.isrc.trim() : '';
    if (!ISRC_RE.test(isrc)) continue;

    const titleScore = scoreTitleMatch(wantedTitle, hit.title ?? '');
    if (titleScore === 0) continue;

    if (!artistOverlaps(wantedArtist, hit.artist ?? '')) continue;

    const candDur =
      typeof hit.duration === 'number' && Number.isFinite(hit.duration)
        ? hit.duration
        : null;
    const durationDelta =
      wantedDurationSec > 0 && candDur !== null && candDur > 0
        ? Math.abs(candDur - wantedDurationSec)
        : null;
    if (durationDelta !== null && durationDelta > MAX_DURATION_DELTA_SEC) {
      continue;
    }

    const durBonus = durationDelta !== null ? (MAX_DURATION_DELTA_SEC - durationDelta) * 0.4 : 0;
    const apiScore =
      typeof hit.score === 'number' && Number.isFinite(hit.score) ? hit.score * 0.05 : 0;
    const rank = titleScore * 10 + durBonus + apiScore;

    if (rank > bestRank) {
      bestRank = rank;
      bestHit = { ...hit, isrc };
    }
  }

  return bestHit;
}

function toSec(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0
    ? Number(val.toFixed(3))
    : fallback;
}

/**
 * Parses `https://lrc.red/s/{isrc}.song.json` into word-synced (or line-synced)
 * `LyricsLine[]` entries ready for progressive karaoke highlighting.
 */
export function parseLrcRedSongJson(payload: unknown): LrcRedFetchPayload | null {
  if (!payload || typeof payload !== 'object') return null;
  const lyrics = (payload as LrcRedSongPayload).lyrics;
  if (!lyrics || !Array.isArray(lyrics.lines) || lyrics.lines.length === 0) {
    return null;
  }

  const isWordMode = lyrics.sync === 'word';
  const parsedLines: LyricsLine[] = [];
  let anyWordTokens = false;

  for (const rawLine of lyrics.lines) {
    if (!rawLine || typeof rawLine.text !== 'string') continue;
    const text = rawLine.text.trim();
    if (!text) continue;
    if (typeof rawLine.begin !== 'number' || !Number.isFinite(rawLine.begin)) {
      continue;
    }

    const timeSec = toSec(rawLine.begin, 0);
    const endSec = toSec(rawLine.end, timeSec);
    let words: LyricsWord[] | undefined;

    if (isWordMode && Array.isArray(rawLine.words) && rawLine.words.length > 0) {
      const tokens: LyricsWord[] = [];
      const validGroups = rawLine.words.filter(
        (group) =>
          Array.isArray(group) &&
          group.some((syl) => typeof syl?.text === 'string' && syl.text.length > 0)
      );

      for (const rawGroup of validGroups) {
        if (!Array.isArray(rawGroup)) continue;
        const group = rawGroup.filter(
          (syl): syl is LrcRedSyllable & { text: string } =>
            Boolean(syl && typeof syl.text === 'string' && syl.text.length > 0)
        );
        for (let sIdx = 0; sIdx < group.length; sIdx++) {
          const syl = group[sIdx];
          if (!syl) continue;
          const wStart = toSec(syl.begin, timeSec);
          const wEnd = Math.max(wStart, toSec(syl.end, endSec));
          const isMidSyllable = sIdx < group.length - 1;
          tokens.push({
            timeSec: wStart,
            endSec: wEnd,
            text: syl.text,
            ...(isMidSyllable ? { joinNext: true } : {}),
          });
        }
      }

      if (tokens.length > 0) {
        words = tokens;
        anyWordTokens = true;
      }
    }

    parsedLines.push({
      timeSec,
      endSec,
      text,
      ...(words ? { words } : {}),
    });
  }

  if (parsedLines.length === 0) return null;
  parsedLines.sort((a, b) => (a.timeSec ?? 0) - (b.timeSec ?? 0));

  return {
    wordSynced: anyWordTokens,
    lines: parsedLines,
  };
}

/**
 * Returns true if the text contains RTL characters (Arabic, Hebrew, etc.)
 * so word-level karaoke fill sweeps from right to left.
 */
export function isRtlLyricText(text: string): boolean {
  return RTL_RE.test(text);
}
