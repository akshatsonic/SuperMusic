import {
  cleanTrackTitle,
  makeLyricsTrackKey,
  parseLrc,
  parsePlainLyrics,
} from '../../lib/lyrics/lrcParser';
import {
  STORAGE_KEYS,
  sendRuntimeMessage,
  useSuperMusicStore,
} from '../../shared/store';
import type { FetchLyricsResponse, LyricsData } from '../../shared/types';
import { getVideoIdFromPage } from '../dom/ytmSelectors';
import {
  type ScrapedDomRecord,
  type YtmNativeLyricsResult,
  fetchYtmLyricsByVideoId,
  scrapeStrictYtmLyricsDom,
} from './ytmNativeLyrics';

const MAX_CACHE_ENTRIES = 120;
const LYRICS_MESSAGE_TIMEOUT_MS = 6500;
const LOADING_WATCHDOG_MS = 12000;

function cleanArtistForLookup(raw: string): string {
  return raw
    .replace(/\s*-\s*topic$/i, '')
    .replace(/\s*(feat\.|ft\.|featuring)\s+.+$/i, '')
    .trim();
}

export class LyricsService {
  private debounceId: ReturnType<typeof setTimeout> | null = null;
  private watchdogId: ReturnType<typeof setTimeout> | null = null;
  private requestSeq = 0;
  private lastTrackKey = '';
  private lastLoadedVideoId: string | null = null;
  private prevTrackVideoId: string | null = null;
  private retriedLateVideoIdForKey = '';
  private bypassNextCache = false;
  private lastDomRecord: ScrapedDomRecord | null = null;
  private unsubStore: (() => void) | null = null;
  private destroyed = false;

  start(): void {
    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      const currKey = makeLyricsTrackKey(
        state.nowPlaying.title,
        state.nowPlaying.artist
      );
      const prevKey = makeLyricsTrackKey(
        prevState.nowPlaying.title,
        prevState.nowPlaying.artist
      );

      if (state.lyricsRetryNonce !== prevState.lyricsRetryNonce && currKey) {
        this.lastTrackKey = '';
        this.bypassNextCache = true;
        this.retriedLateVideoIdForKey = currKey;
        const store = useSuperMusicStore.getState();
        store.setLyrics(null);
        store.setLyricsLoading(true);
        this.armWatchdog(this.requestSeq + 1);
        this.scheduleFetch(60);
        return;
      }

      if (currKey !== prevKey) {
        this.clearDebounce();
        if (prevKey) {
          this.prevTrackVideoId =
            prevState.nowPlaying.videoId || this.lastLoadedVideoId;
        }
        this.requestSeq++;
        this.lastTrackKey = '';
        this.retriedLateVideoIdForKey = '';
        const store = useSuperMusicStore.getState();
        store.setLyrics(null);
        if (currKey) {
          store.setLyricsLoading(true);
          this.armWatchdog(this.requestSeq);
          this.scheduleFetch();
        } else {
          this.clearWatchdog();
          store.setLyricsLoading(false);
        }
      } else if (
        currKey &&
        state.nowPlaying.videoId &&
        state.nowPlaying.videoId !== prevState.nowPlaying.videoId &&
        state.lyrics?.source === 'none' &&
        !state.lyricsLoading &&
        this.retriedLateVideoIdForKey !== currKey
      ) {
        // VideoId arrived slightly after track title — retry once so we don't miss YTM native lyrics
        this.retriedLateVideoIdForKey = currKey;
        this.lastTrackKey = '';
        this.scheduleFetch();
      } else if (
        currKey &&
        !this.lastTrackKey &&
        !state.lyrics &&
        !state.lyricsLoading
      ) {
        this.scheduleFetch();
      }
    });

    this.scheduleFetch();
  }

  destroy(): void {
    this.destroyed = true;
    this.requestSeq++;
    this.clearDebounce();
    this.clearWatchdog();
    this.unsubStore?.();
  }

  private clearDebounce(): void {
    if (this.debounceId !== null) {
      globalThis.clearTimeout(this.debounceId);
      this.debounceId = null;
    }
  }

  private clearWatchdog(): void {
    if (this.watchdogId !== null) {
      globalThis.clearTimeout(this.watchdogId);
      this.watchdogId = null;
    }
  }

  private armWatchdog(seq: number): void {
    this.clearWatchdog();
    this.watchdogId = globalThis.setTimeout(() => {
      if (this.destroyed || this.requestSeq !== seq) return;
      const store = useSuperMusicStore.getState();
      if (store.lyricsLoading) {
        store.setLyricsLoading(false);
      }
    }, LOADING_WATCHDOG_MS);
  }

  private scheduleFetch(delayMs = 340): void {
    this.clearDebounce();
    this.debounceId = globalThis.setTimeout(() => {
      this.debounceId = null;
      void this.loadForCurrentTrack();
    }, delayMs);
  }

  private async readCache(key: string): Promise<LyricsData | null> {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return null;
    return new Promise((resolve) => {
      let settled = false;
      const finish = (entry: LyricsData | null) => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timerId);
        resolve(entry);
      };
      const timerId = globalThis.setTimeout(() => finish(null), 1500);

      try {
        chrome.storage.local.get([STORAGE_KEYS.LYRICS_CACHE], (res) => {
          if (chrome.runtime?.lastError || !res) {
            finish(null);
            return;
          }
          const cache = res[STORAGE_KEYS.LYRICS_CACHE] as
            | Record<string, LyricsData>
            | undefined;
          finish(cache?.[key] ?? null);
        });
      } catch {
        finish(null);
      }
    });
  }

  private writeCache(entry: LyricsData): void {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    try {
      chrome.storage.local.get([STORAGE_KEYS.LYRICS_CACHE], (res) => {
        if (chrome.runtime?.lastError) return;
        const cache =
          (res?.[STORAGE_KEYS.LYRICS_CACHE] as Record<string, LyricsData>) ??
          {};
        const next: Record<string, LyricsData> = {
          ...cache,
          [entry.trackKey]: entry,
        };
        const keys = Object.keys(next);
        if (keys.length > MAX_CACHE_ENTRIES) {
          keys
            .sort(
              (a, b) => (next[a]?.fetchedAt ?? 0) - (next[b]?.fetchedAt ?? 0)
            )
            .slice(0, keys.length - MAX_CACHE_ENTRIES)
            .forEach((oldKey) => {
              delete next[oldKey];
            });
        }
        try {
          void chrome.storage.local.set({ [STORAGE_KEYS.LYRICS_CACHE]: next });
        } catch {
          // Ignore quota / context invalidation write failures
        }
      });
    } catch {
      // Ignore storage read failures
    }
  }

  private isCurrentRequest(trackKey: string, seq: number): boolean {
    if (this.destroyed || this.requestSeq !== seq) return false;
    const latest = useSuperMusicStore.getState().nowPlaying;
    return makeLyricsTrackKey(latest.title, latest.artist) === trackKey;
  }

  private async resolveFreshVideoId(
    trackKey: string,
    seq: number
  ): Promise<string | null> {
    let vid =
      getVideoIdFromPage() || useSuperMusicStore.getState().nowPlaying.videoId;

    // Guard against reading the previous song's videoId right after track switch
    if (vid && this.prevTrackVideoId && vid === this.prevTrackVideoId) {
      await new Promise((r) => globalThis.setTimeout(r, 420));
      if (!this.isCurrentRequest(trackKey, seq)) return null;
      vid =
        getVideoIdFromPage() ||
        useSuperMusicStore.getState().nowPlaying.videoId;
      if (vid === this.prevTrackVideoId) {
        return null;
      }
    }

    if (vid) {
      this.lastLoadedVideoId = vid;
    }
    return vid ?? null;
  }

  private parseBackendLyricsResponse(
    trackKey: string,
    response: FetchLyricsResponse | undefined
  ): {
    wordSynced: LyricsData | null;
    lrcRedSynced: LyricsData | null;
    synced: LyricsData | null;
    plain: LyricsData | null;
  } {
    if (!response?.ok) {
      return {
        wordSynced: null,
        lrcRedSynced: null,
        synced: null,
        plain: null,
      };
    }

    const now = Date.now();
    let wordSynced: LyricsData | null = null;
    let lrcRedSynced: LyricsData | null = null;
    let synced: LyricsData | null = null;
    let plain: LyricsData | null = null;

    if (response.lrcRed && response.lrcRed.lines.length > 0) {
      if (response.lrcRed.wordSynced) {
        wordSynced = {
          trackKey,
          synced: true,
          lines: response.lrcRed.lines,
          source: 'lrcred',
          fetchedAt: now,
        };
      } else {
        lrcRedSynced = {
          trackKey,
          synced: true,
          lines: response.lrcRed.lines,
          source: 'lrcred',
          fetchedAt: now,
        };
      }
    }

    if (response.syncedLyrics) {
      const lines = parseLrc(response.syncedLyrics);
      if (lines.length > 0) {
        synced = {
          trackKey,
          synced: true,
          lines,
          source: 'lrclib',
          fetchedAt: now,
        };
      }
    }
    if (!synced && response.plainLyrics) {
      const lines = parsePlainLyrics(response.plainLyrics);
      if (lines.length > 0) {
        plain = {
          trackKey,
          synced: false,
          lines,
          source: 'lrclib',
          fetchedAt: now,
        };
      }
    }

    return { wordSynced, lrcRedSynced, synced, plain };
  }

  private async loadForCurrentTrack(): Promise<void> {
    if (this.destroyed) return;
    const { nowPlaying } = useSuperMusicStore.getState();
    const cleanTitle = cleanTrackTitle(nowPlaying.title);
    const artist = cleanArtistForLookup(nowPlaying.artist);
    const trackKey = makeLyricsTrackKey(nowPlaying.title, nowPlaying.artist);

    if (!trackKey) {
      useSuperMusicStore.getState().setLyricsLoading(false);
      return;
    }
    if (trackKey === this.lastTrackKey) {
      // Ensure stale loading spinners cannot persist on repeated invocations
      if (useSuperMusicStore.getState().lyricsLoading) {
        useSuperMusicStore.getState().setLyricsLoading(false);
      }
      return;
    }

    this.lastTrackKey = trackKey;
    const seq = ++this.requestSeq;
    const store = useSuperMusicStore.getState();
    store.setLyricsLoading(true);
    this.armWatchdog(seq);

    const skipCache = this.bypassNextCache;
    this.bypassNextCache = false;

    try {
      const cached = skipCache ? null : await this.readCache(trackKey);
      if (!this.isCurrentRequest(trackKey, seq)) return;

      if (cached && cached.lines.length > 0) {
        store.setLyrics(cached);
        return;
      }

      // Fetch lrc.red + LRCLIB (via background) and YTM native lyrics in parallel
      // so slow external requests never stall instant same-origin YTM lyrics.
      const lrcPromise = sendRuntimeMessage<FetchLyricsResponse>(
        {
          type: 'FETCH_LYRICS',
          title: cleanTitle,
          artist,
          album: nowPlaying.album,
          duration: nowPlaying.duration,
        },
        LYRICS_MESSAGE_TIMEOUT_MS
      );

      const ytmPromise = (async (): Promise<{
        videoId: string | null;
        res: YtmNativeLyricsResult | null;
      }> => {
        const videoId = await this.resolveFreshVideoId(trackKey, seq);
        if (!videoId || !this.isCurrentRequest(trackKey, seq)) {
          return { videoId: null, res: null };
        }
        const res = await fetchYtmLyricsByVideoId(videoId);
        return { videoId, res };
      })();

      const [lrcSettled, ytmSettled] = await Promise.allSettled([
        lrcPromise,
        ytmPromise,
      ]);

      if (!this.isCurrentRequest(trackKey, seq)) return;

      const parsed =
        lrcSettled.status === 'fulfilled'
          ? this.parseBackendLyricsResponse(trackKey, lrcSettled.value)
          : {
              wordSynced: null,
              lrcRedSynced: null,
              synced: null,
              plain: null,
            };

      const ytmValue =
        ytmSettled.status === 'fulfilled'
          ? ytmSettled.value
          : { videoId: null, res: null };
      const ytmRes = ytmValue.res;
      const ytmLyrics: LyricsData | null =
        ytmRes?.status === 'found' && ytmRes.lines.length > 0
          ? {
              trackKey,
              synced: ytmRes.synced,
              lines: ytmRes.lines,
              source: 'ytm',
              fetchedAt: Date.now(),
            }
          : null;

      let result: LyricsData | null =
        parsed.wordSynced ??
        parsed.synced ??
        parsed.lrcRedSynced ??
        (ytmLyrics?.synced ? ytmLyrics : null) ??
        parsed.plain ??
        ytmLyrics;

      // Strict DOM fallback ONLY if no online/Innertube source succeeded and YTM wasn't definitively absent
      const shouldTryDomFallback =
        !result && (!ytmValue.videoId || ytmRes?.status === 'error');
      if (shouldTryDomFallback) {
        const scraped = scrapeStrictYtmLyricsDom(trackKey, this.lastDomRecord);
        if (scraped) {
          this.lastDomRecord = { trackKey, text: scraped.rawText };
          result = scraped.lyrics;
        }
      }

      if (!this.isCurrentRequest(trackKey, seq)) return;

      const finalLyrics: LyricsData = result ?? {
        trackKey,
        synced: false,
        lines: [],
        source: 'none',
        fetchedAt: Date.now(),
      };

      if (finalLyrics.lines.length > 0) {
        this.writeCache(finalLyrics);
      }

      useSuperMusicStore.getState().setLyrics(finalLyrics);
    } catch {
      if (!this.destroyed && this.requestSeq === seq) {
        useSuperMusicStore.getState().setLyrics({
          trackKey,
          synced: false,
          lines: [],
          source: 'none',
          fetchedAt: Date.now(),
        });
      }
    } finally {
      if (!this.destroyed && this.requestSeq === seq) {
        this.clearWatchdog();
        useSuperMusicStore.getState().setLyricsLoading(false);
      }
    }
  }
}
