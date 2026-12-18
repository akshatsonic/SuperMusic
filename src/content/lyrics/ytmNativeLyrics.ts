import { parsePlainLyrics } from '../../lib/lyrics/lrcParser';
import {
  extractLyricsBrowseIdFromNext,
  extractLyricsFromBrowseResponse,
  isLikelyNonLyricsShelf,
} from '../../lib/lyrics/ytmLyricsParser';
import type { LyricsData, LyricsLine } from '../../shared/types';

export type YtmNativeLyricsResult =
  | { status: 'found'; synced: boolean; lines: LyricsLine[] }
  | { status: 'unavailable' }
  | { status: 'error' };

export interface ScrapedDomRecord {
  trackKey: string;
  text: string;
}

interface InnertubeConfig {
  apiKey: string | null;
  clientVersion: string;
}

const DEFAULT_CLIENT_VERSION = '1.20250101.01.00';
let cachedInnertubeConfig: InnertubeConfig | null = null;

function readInnertubeClientConfig(): InnertubeConfig {
  if (cachedInnertubeConfig) return cachedInnertubeConfig;

  let apiKey: string | null = null;
  let clientVersion = DEFAULT_CLIENT_VERSION;

  try {
    for (const script of Array.from(document.scripts)) {
      const text = script.textContent;
      if (!text || !text.includes('INNERTUBE')) continue;

      if (!apiKey) {
        const keyMatch = text.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/);
        if (keyMatch?.[1]) apiKey = keyMatch[1];
      }
      const verMatch = text.match(
        /"INNERTUBE_CLIENT_VERSION"\s*:\s*"([^"]+)"/
      );
      if (verMatch?.[1]) clientVersion = verMatch[1];

      if (apiKey && clientVersion !== DEFAULT_CLIENT_VERSION) break;
    }
  } catch {
    // Ignore script inspection failures and fall back to defaults
  }

  cachedInnertubeConfig = { apiKey, clientVersion };
  return cachedInnertubeConfig;
}

async function postInnertube(
  endpoint: 'next' | 'browse',
  payload: Record<string, unknown>
): Promise<unknown> {
  const { apiKey, clientVersion } = readInnertubeClientConfig();
  const qs = apiKey
    ? `?key=${encodeURIComponent(apiKey)}&prettyPrint=false`
    : '?prettyPrint=false';
  const url = `${window.location.origin}/youtubei/v1/${endpoint}${qs}`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB_REMIX',
            clientVersion,
          },
        },
        ...payload,
      }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Fetches YouTube Music's own native lyrics strictly for the given `videoId`
 * via the same-origin `/youtubei/v1/next` -> `/youtubei/v1/browse` flow.
 * Never returns artist bios or stale previous-song lyrics.
 */
export async function fetchYtmLyricsByVideoId(
  videoId: string
): Promise<YtmNativeLyricsResult> {
  if (!videoId) return { status: 'error' };

  try {
    const nextData = await postInnertube('next', { videoId });
    const browseId = extractLyricsBrowseIdFromNext(nextData);
    if (!browseId) {
      // Definitive: YouTube Music's Lyrics tab is disabled/absent for this track
      return { status: 'unavailable' };
    }

    const browseData = await postInnertube('browse', { browseId });
    const parsed = extractLyricsFromBrowseResponse(browseData);
    if (!parsed || parsed.lines.length === 0) {
      return { status: 'unavailable' };
    }

    return {
      status: 'found',
      synced: parsed.synced,
      lines: parsed.lines,
    };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Strictly scoped DOM fallback used ONLY when `videoId` is unavailable or the
 * Innertube request fails. Never reads Browse pages, Related-tab artist bios,
 * disabled Lyrics tabs, or stale previous-song text.
 */
export function scrapeStrictYtmLyricsDom(
  trackKey: string,
  previousRecord: ScrapedDomRecord | null
): { lyrics: LyricsData; rawText: string } | null {
  const playerPage = document.querySelector<HTMLElement>('ytmusic-player-page');
  if (!playerPage) return null;

  const tabs = Array.from(
    playerPage.querySelectorAll<HTMLElement>(
      'tp-yt-paper-tabs.ytmusic-player-page tp-yt-paper-tab'
    )
  );
  const lyricsTab = tabs[1];
  if (!lyricsTab) return null;

  const isDisabled =
    lyricsTab.hasAttribute('disabled') ||
    lyricsTab.getAttribute('aria-disabled') === 'true';
  if (isDisabled) return null;

  // Only read DOM lyrics when YouTube Music's Lyrics tab itself is actively selected
  // (inactive tab panels retain previous-song DOM nodes in Polymer).
  if (!lyricsTab.classList.contains('iron-selected')) return null;

  const sidePanel = playerPage.querySelector<HTMLElement>('#side-panel');
  if (!sidePanel) return null;

  let lyricsScope = sidePanel.querySelector<HTMLElement>(
    'ytmusic-tab-renderer[page-type="MUSIC_PAGE_TYPE_TRACK_LYRICS"]'
  );
  if (!lyricsScope) {
    const candidate = sidePanel.querySelector<HTMLElement>(
      '#tab-renderer.ytmusic-player-page, ytmusic-tab-renderer'
    );
    const pageType = candidate?.getAttribute('page-type') || '';
    if (
      candidate &&
      pageType !== 'MUSIC_PAGE_TYPE_TRACK_RELATED' &&
      !candidate.querySelector('ytmusic-player-queue')
    ) {
      lyricsScope = candidate;
    }
  }
  if (!lyricsScope || lyricsScope.offsetParent === null) return null;

  // 1. Synced lyrics renderer inside Lyrics tab
  const syncedNodes = Array.from(
    lyricsScope.querySelectorAll<HTMLElement>(
      'ytmusic-synced-lyrics-renderer .lyrics-line'
    )
  );
  if (syncedNodes.length > 0) {
    const lines = syncedNodes
      .map((node) => ({
        timeSec: null,
        text: node.textContent?.trim() || '',
      }))
      .filter((l) => l.text.length > 0);
    const rawText = lines.map((l) => l.text).join('\n');
    if (
      lines.length > 0 &&
      !(
        previousRecord &&
        previousRecord.trackKey !== trackKey &&
        previousRecord.text === rawText
      )
    ) {
      return {
        rawText,
        lyrics: {
          trackKey,
          synced: false,
          lines,
          source: 'ytm',
          fetchedAt: Date.now(),
        },
      };
    }
  }

  // 2. Plain lyrics shelf inside Lyrics tab (never Related / Browse bios)
  const shelf = lyricsScope.querySelector<HTMLElement>(
    'ytmusic-description-shelf-renderer'
  );
  if (!shelf) return null;

  const rawText =
    shelf.querySelector<HTMLElement>('.description')?.textContent?.trim() || '';
  const headerText =
    shelf.querySelector<HTMLElement>('.header')?.textContent?.trim() || '';
  const footerText =
    shelf.querySelector<HTMLElement>('.footer')?.textContent?.trim() || '';

  if (isLikelyNonLyricsShelf(rawText, headerText, footerText)) {
    return null;
  }

  if (
    previousRecord &&
    previousRecord.trackKey !== trackKey &&
    previousRecord.text === rawText
  ) {
    return null;
  }

  const lines = parsePlainLyrics(rawText);
  if (lines.length === 0) return null;

  return {
    rawText,
    lyrics: {
      trackKey,
      synced: false,
      lines,
      source: 'ytm',
      fetchedAt: Date.now(),
    },
  };
}
