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
  fetchYtmLyricsByVideoId,
  scrapeStrictYtmLyricsDom,
} from './ytmNativeLyrics';

const MAX_CACHE_ENTRIES = 120;

export class LyricsService {
  private debounceId: number | null = null;
  private lastTrackKey = '';
  private lastLoadedVideoId: string | null = null;
  private prevTrackVideoId: string | null = null;
  private retriedLateVideoIdForKey = '';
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

      if (currKey !== prevKey) {
        if (this.debounceId !== null) {
          window.clearTimeout(this.debounceId);
          this.debounceId = null;
        }
        if (prevKey) {
          this.prevTrackVideoId =
            prevState.nowPlaying.videoId || this.lastLoadedVideoId;
        }
        this.lastTrackKey = '';
        this.retriedLateVideoIdForKey = '';
        const store = useSuperMusicStore.getState();
        store.setLyrics(null);
        if (currKey) {
          store.setLyricsLoading(true);
          this.scheduleFetch();
        } else {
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
    if (this.debounceId !== null) {
      window.clearTimeout(this.debounceId);
      this.debounceId = null;
    }
    this.unsubStore?.();
  }

  private scheduleFetch(): void {
    if (this.debounceId !== null) {
      window.clearTimeout(this.debounceId);
    }
    this.debounceId = window.setTimeout(() => {
      void this.loadForCurrentTrack();
    }, 340);
  }

  private async readCache(key: string): Promise<LyricsData | null> {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return null;
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEYS.LYRICS_CACHE], (res) => {
        const cache = res[STORAGE_KEYS.LYRICS_CACHE] as
          | Record<string, LyricsData>
          | undefined;
        resolve(cache?.[key] ?? null);
      });
    });
  }

  private async writeCache(entry: LyricsData): Promise<void> {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    chrome.storage.local.get([STORAGE_KEYS.LYRICS_CACHE], (res) => {
      const cache =
        (res[STORAGE_KEYS.LYRICS_CACHE] as Record<string, LyricsData>) ?? {};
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
      void chrome.storage.local.set({ [STORAGE_KEYS.LYRICS_CACHE]: next });
    });
  }

  private isStillCurrentTrack(trackKey: string): boolean {
    if (this.destroyed) return false;
    const latest = useSuperMusicStore.getState().nowPlaying;
    return makeLyricsTrackKey(latest.title, latest.artist) === trackKey;
  }

  private async resolveFreshVideoId(trackKey: string): Promise<string | null> {
    let vid =
      getVideoIdFromPage() || useSuperMusicStore.getState().nowPlaying.videoId;

    // Guard against reading the previous song's videoId right after track switch
    if (vid && this.prevTrackVideoId && vid === this.prevTrackVideoId) {
      await new Promise((r) => window.setTimeout(r, 420));
      if (!this.isStillCurrentTrack(trackKey)) return null;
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

  private async loadForCurrentTrack(): Promise<void> {
    if (this.destroyed) return;
    const { nowPlaying } = useSuperMusicStore.getState();
    const cleanTitle = cleanTrackTitle(nowPlaying.title);
    const artist = nowPlaying.artist.trim();
    const trackKey = makeLyricsTrackKey(nowPlaying.title, artist);

    if (!trackKey || trackKey === this.lastTrackKey) return;
    this.lastTrackKey = trackKey;

    const store = useSuperMusicStore.getState();
    store.setLyricsLoading(true);

    const cached = await this.readCache(trackKey);
    if (!this.isStillCurrentTrack(trackKey)) return;

    if (cached && cached.lines.length > 0) {
      store.setLyrics(cached);
      store.setLyricsLoading(false);
      return;
    }

    // 1. Primary: LRCLIB (synced LRC preferred, then plain)
    const response = await sendRuntimeMessage<FetchLyricsResponse>({
      type: 'FETCH_LYRICS',
      title: cleanTitle,
      artist,
      album: nowPlaying.album,
      duration: nowPlaying.duration,
    });

    if (!this.isStillCurrentTrack(trackKey)) return;

    let result: LyricsData | null = null;

    if (response?.ok) {
      if (response.syncedLyrics) {
        const lines = parseLrc(response.syncedLyrics);
        if (lines.length > 0) {
          result = {
            trackKey,
            synced: true,
            lines,
            source: 'lrclib',
            fetchedAt: Date.now(),
          };
        }
      }
      if (!result && response.plainLyrics) {
        const lines = parsePlainLyrics(response.plainLyrics);
        if (lines.length > 0) {
          result = {
            trackKey,
            synced: false,
            lines,
            source: 'lrclib',
            fetchedAt: Date.now(),
          };
        }
      }
    }

    // 2. Fallback: YouTube Music's own native lyrics strictly for THIS track's videoId
    if (!result) {
      const videoId = await this.resolveFreshVideoId(trackKey);
      if (!this.isStillCurrentTrack(trackKey)) return;

      let shouldTryDomFallback = false;

      if (videoId) {
        const nativeRes = await fetchYtmLyricsByVideoId(videoId);
        if (!this.isStillCurrentTrack(trackKey)) return;

        if (nativeRes.status === 'found') {
          result = {
            trackKey,
            synced: nativeRes.synced,
            lines: nativeRes.lines,
            source: 'ytm',
            fetchedAt: Date.now(),
          };
        } else if (nativeRes.status === 'error') {
          // Only try strict DOM fallback when Innertube errored (never when YTM confirmed unavailable)
          shouldTryDomFallback = true;
        }
      } else {
        shouldTryDomFallback = true;
      }

      if (!result && shouldTryDomFallback) {
        const scraped = scrapeStrictYtmLyricsDom(trackKey, this.lastDomRecord);
        if (scraped) {
          this.lastDomRecord = { trackKey, text: scraped.rawText };
          result = scraped.lyrics;
        }
      }
    }

    if (!this.isStillCurrentTrack(trackKey)) return;

    const finalLyrics: LyricsData = result ?? {
      trackKey,
      synced: false,
      lines: [],
      source: 'none',
      fetchedAt: Date.now(),
    };

    if (finalLyrics.lines.length > 0) {
      void this.writeCache(finalLyrics);
    }

    useSuperMusicStore.getState().setLyrics(finalLyrics);
    useSuperMusicStore.getState().setLyricsLoading(false);
  }
}
