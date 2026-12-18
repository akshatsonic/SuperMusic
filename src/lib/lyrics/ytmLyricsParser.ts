import type { LyricsLine } from '../../shared/types';
import { parsePlainLyrics } from './lrcParser';

const BIO_HEADER_RE = /^(about\b|biography\b|artist\b|overview\b)/i;
const UNAVAILABLE_RE =
  /^(lyrics?\s+(are\s+)?(not\s+available|unavailable)|no\s+lyrics?\s+(available|found)|couldn'?t\s+load\s+lyrics)/i;

/**
 * Detects obvious artist biography / non-lyrics shelf headers or footers so
 * Related-tab descriptions are never mistaken for song lyrics.
 */
export function isLikelyNonLyricsShelf(
  text: string,
  headerText = '',
  footerText = ''
): boolean {
  const cleanText = text.trim();
  if (!cleanText) return true;
  if (UNAVAILABLE_RE.test(cleanText)) return true;

  const cleanHeader = headerText.trim();
  if (cleanHeader && BIO_HEADER_RE.test(cleanHeader)) return true;

  const cleanFooter = footerText.trim();
  if (cleanFooter && /wikipedia/i.test(cleanFooter)) return true;

  return false;
}

/**
 * Extracts the exact Lyrics tab browseId (`MPLYt...`) from a YouTube Music
 * `/youtubei/v1/next` response. Returns `null` if the track has no selectable
 * Lyrics tab (never falls back to Related `MPTRt...`).
 */
export function extractLyricsBrowseIdFromNext(
  nextResponse: unknown
): string | null {
  if (!nextResponse || typeof nextResponse !== 'object') return null;

  const root = nextResponse as Record<string, unknown>;
  const contents = root.contents as Record<string, unknown> | undefined;
  const watchNext = contents?.singleColumnMusicWatchNextResultsRenderer as
    | Record<string, unknown>
    | undefined;
  const tabbed = watchNext?.tabbedRenderer as
    | Record<string, unknown>
    | undefined;
  const watchTabs = tabbed?.watchNextTabbedResultsRenderer as
    | Record<string, unknown>
    | undefined;
  const tabs = watchTabs?.tabs;

  if (!Array.isArray(tabs)) return null;

  for (const item of tabs) {
    if (!item || typeof item !== 'object') continue;
    const tab = (item as Record<string, unknown>).tabRenderer as
      | Record<string, unknown>
      | undefined;
    if (!tab) continue;
    if (tab.unselectable === true) continue;

    const endpoint = tab.endpoint as Record<string, unknown> | undefined;
    const browseEndpoint = endpoint?.browseEndpoint as
      | Record<string, unknown>
      | undefined;
    const browseId = browseEndpoint?.browseId;

    if (typeof browseId === 'string' && browseId.startsWith('MPLYt')) {
      return browseId;
    }
  }

  return null;
}

/**
 * Extracts text from a YouTube Music `{ runs: [{ text }] }` or `{ simpleText }` node.
 */
function readYtText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as Record<string, unknown>;
  if (typeof obj.simpleText === 'string') return obj.simpleText;
  if (Array.isArray(obj.runs)) {
    return obj.runs
      .map((r) =>
        r && typeof r === 'object' && typeof (r as Record<string, unknown>).text === 'string'
          ? ((r as Record<string, unknown>).text as string)
          : ''
      )
      .join('');
  }
  return '';
}

function findTimedLyricsArray(
  node: unknown,
  depth = 0
): Array<Record<string, unknown>> | null {
  if (!node || typeof node !== 'object' || depth > 12) return null;

  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findTimedLyricsArray(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  const obj = node as Record<string, unknown>;
  if (Array.isArray(obj.timedLyricsData) && obj.timedLyricsData.length > 0) {
    return obj.timedLyricsData as Array<Record<string, unknown>>;
  }

  for (const key of Object.keys(obj)) {
    const found = findTimedLyricsArray(obj[key], depth + 1);
    if (found) return found;
  }
  return null;
}

function findMusicDescriptionShelf(
  node: unknown,
  depth = 0
): Record<string, unknown> | null {
  if (!node || typeof node !== 'object' || depth > 12) return null;

  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findMusicDescriptionShelf(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  const obj = node as Record<string, unknown>;
  if (
    obj.musicDescriptionShelfRenderer &&
    typeof obj.musicDescriptionShelfRenderer === 'object'
  ) {
    return obj.musicDescriptionShelfRenderer as Record<string, unknown>;
  }

  for (const key of Object.keys(obj)) {
    const found = findMusicDescriptionShelf(obj[key], depth + 1);
    if (found) return found;
  }
  return null;
}

/**
 * Parses a YouTube Music `/youtubei/v1/browse` lyrics response (requested with
 * an `MPLYt...` browseId). Supports both timed (synced) lyrics and plain lyrics.
 */
export function extractLyricsFromBrowseResponse(
  browseResponse: unknown
): { synced: boolean; lines: LyricsLine[] } | null {
  if (!browseResponse || typeof browseResponse !== 'object') return null;

  // 1. Prefer timed (synced) YouTube Music lyrics if present
  const timedArr = findTimedLyricsArray(browseResponse);
  if (timedArr) {
    const lines: LyricsLine[] = [];
    for (const entry of timedArr) {
      const text =
        typeof entry.lyricLine === 'string' ? entry.lyricLine.trim() : '';
      if (!text) continue;
      const cueRange = entry.cueRange as Record<string, unknown> | undefined;
      const startMsRaw = cueRange?.startTimeMilliseconds;
      const startMs =
        typeof startMsRaw === 'number'
          ? startMsRaw
          : typeof startMsRaw === 'string'
            ? Number(startMsRaw)
            : Number.NaN;
      lines.push({
        timeSec: Number.isFinite(startMs) && startMs >= 0 ? startMs / 1000 : null,
        text,
      });
    }
    if (lines.length > 0) {
      const hasTimes = lines.some((l) => l.timeSec !== null);
      if (hasTimes) {
        lines.sort((a, b) => (a.timeSec ?? 0) - (b.timeSec ?? 0));
      }
      return { synced: hasTimes, lines };
    }
  }

  // 2. Plain lyrics inside musicDescriptionShelfRenderer
  const shelf = findMusicDescriptionShelf(browseResponse);
  if (!shelf) return null;

  const text = readYtText(shelf.description).trim();
  const headerText = readYtText(shelf.header).trim();
  const footerText = readYtText(shelf.footer).trim();

  if (isLikelyNonLyricsShelf(text, headerText, footerText)) {
    return null;
  }

  const lines = parsePlainLyrics(text);
  if (lines.length === 0) return null;

  return { synced: false, lines };
}
