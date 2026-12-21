import { DEFAULT_NOW_PLAYING, DEFAULT_SETTINGS } from '../shared/defaults';
import { cleanTrackTitle } from '../lib/lyrics/lrcParser';
import {
  type LrcRedSearchHit,
  parseLrcRedSongJson,
  pickBestLrcRedHit,
} from '../lib/lyrics/lrcRedParser';
import {
  GITHUB_RELEASES_LATEST_API,
  UPDATE_CHECK_INTERVAL_MS,
  hasPendingUpdate,
  sanitizeReleaseUrl,
} from '../lib/update/versionCheck';
import { STORAGE_KEYS } from '../shared/store';
import type {
  FetchImageResponse,
  FetchLyricsResponse,
  LrcRedFetchPayload,
  NowPlayingState,
  PlayerCommand,
  RuntimeMessage,
  UpdateInfo,
} from '../shared/types';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode(...slice));
  }
  return btoa(parts.join(''));
}

async function findBestYtmTab(): Promise<chrome.tabs.Tab | undefined> {
  const tabs = await chrome.tabs.query({ url: 'https://music.youtube.com/*' });
  if (tabs.length === 0) return undefined;
  return (
    tabs.find((t) => t.audible) ??
    tabs.find((t) => t.active) ??
    tabs[tabs.length - 1]
  );
}

async function dispatchPlayerCommand(
  command: PlayerCommand,
  value?: number
): Promise<boolean> {
  const tab = await findBestYtmTab();
  if (!tab?.id) return false;
  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: 'PLAYER_COMMAND',
      command,
      value,
    } satisfies RuntimeMessage);
    return true;
  } catch {
    return false;
  }
}

interface LrcLibRecord {
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  duration?: number;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timerId);
  }
}

async function queryLrcLib(
  title: string,
  artist: string,
  album: string,
  duration: number
): Promise<FetchLyricsResponse> {
  const cleanTitle = title.trim();
  const cleanArtist = artist.replace(/\s*-\s*topic$/i, '').trim();
  if (!cleanTitle) {
    return { ok: true, syncedLyrics: null, plainLyrics: null };
  }

  const headers = {
    Accept: 'application/json',
  };

  try {
    const getParams = new URLSearchParams({
      track_name: cleanTitle,
      artist_name: cleanArtist,
    });
    if (album) getParams.set('album_name', album);
    if (duration > 0) getParams.set('duration', String(Math.round(duration)));

    const getRes = await fetchWithTimeout(
      `https://lrclib.net/api/get?${getParams.toString()}`,
      { headers },
      4000
    );
    if (getRes.ok) {
      const data = (await getRes.json()) as LrcLibRecord;
      if (data.syncedLyrics || data.plainLyrics) {
        return {
          ok: true,
          syncedLyrics: data.syncedLyrics ?? null,
          plainLyrics: data.plainLyrics ?? null,
        };
      }
    }

    // Fallback: broader search endpoint
    const searchParams = new URLSearchParams({
      track_name: cleanTitle,
      artist_name: cleanArtist,
    });
    const searchRes = await fetchWithTimeout(
      `https://lrclib.net/api/search?${searchParams.toString()}`,
      { headers },
      4500
    );
    if (!searchRes.ok) {
      return { ok: false, error: `HTTP ${searchRes.status}` };
    }

    const candidates = (await searchRes.json()) as LrcLibRecord[];
    if (!Array.isArray(candidates) || candidates.length === 0) {
      return { ok: true, syncedLyrics: null, plainLyrics: null };
    }

    const withSynced = candidates.filter((c) => Boolean(c.syncedLyrics));
    let best: LrcLibRecord | undefined;

    if (withSynced.length > 0) {
      if (duration > 0) {
        best = withSynced
          .filter(
            (c) =>
              typeof c.duration === 'number' &&
              Math.abs(c.duration - duration) <= 20
          )
          .sort(
            (a, b) =>
              Math.abs((a.duration ?? duration) - duration) -
              Math.abs((b.duration ?? duration) - duration)
          )[0];
      }
      best ??= withSynced[0];
    } else {
      best = candidates.find((c) => Boolean(c.plainLyrics)) ?? candidates[0];
    }

    return {
      ok: true,
      syncedLyrics: best?.syncedLyrics ?? null,
      plainLyrics: best?.plainLyrics ?? null,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Lyrics fetch failed',
    };
  }
}

async function queryLrcRed(
  title: string,
  artist: string,
  album: string,
  duration: number
): Promise<LrcRedFetchPayload | null> {
  const cleanedTitle = cleanTrackTitle(title);
  const cleanedArtist = artist.replace(/\s*-\s*topic$/i, '').trim();
  if (!cleanedTitle || !cleanedArtist) return null;

  const headers = {
    Accept: 'application/json',
  };

  try {
    const matchParams = new URLSearchParams({
      track: cleanedTitle,
      artist: cleanedArtist,
    });
    if (album) matchParams.set('album', album);
    if (duration > 0) matchParams.set('duration', String(Math.round(duration)));

    let bestHit: LrcRedSearchHit | null = null;
    try {
      const matchRes = await fetchWithTimeout(
        `https://lrc.red/match.json?${matchParams.toString()}`,
        { headers },
        2500
      );
      if (matchRes.ok) {
        const payload = (await matchRes.json()) as { hits?: LrcRedSearchHit[] };
        if (Array.isArray(payload?.hits)) {
          bestHit = pickBestLrcRedHit(
            payload.hits,
            cleanedTitle,
            cleanedArtist,
            duration
          );
        }
      }
    } catch {
      // Fall through to search endpoint on match timeout/network failure
    }

    if (!bestHit?.isrc) {
      const searchParams = new URLSearchParams({
        q: `${cleanedTitle} ${cleanedArtist}`,
      });
      const searchRes = await fetchWithTimeout(
        `https://lrc.red/search.json?${searchParams.toString()}`,
        { headers },
        2500
      );
      if (searchRes.ok) {
        const payload = (await searchRes.json()) as {
          hits?: LrcRedSearchHit[];
        };
        if (Array.isArray(payload?.hits)) {
          bestHit = pickBestLrcRedHit(
            payload.hits,
            cleanedTitle,
            cleanedArtist,
            duration
          );
        }
      }
    }

    if (!bestHit?.isrc) return null;

    const songRes = await fetchWithTimeout(
      `https://lrc.red/s/${encodeURIComponent(bestHit.isrc)}.song.json`,
      { headers },
      2800
    );
    if (!songRes.ok) return null;

    const songJson = (await songRes.json()) as unknown;
    return parseLrcRedSongJson(songJson);
  } catch {
    return null;
  }
}

async function fetchCombinedLyrics(
  title: string,
  artist: string,
  album: string,
  duration: number
): Promise<FetchLyricsResponse> {
  const cappedLrcRed = new Promise<LrcRedFetchPayload | null>((resolve) => {
    const timerId = setTimeout(() => resolve(null), 4300);
    void queryLrcRed(title, artist, album, duration)
      .then((res) => {
        clearTimeout(timerId);
        resolve(res);
      })
      .catch(() => {
        clearTimeout(timerId);
        resolve(null);
      });
  });

  const [lrcLibSettled, lrcRedSettled] = await Promise.allSettled([
    queryLrcLib(title, artist, album, duration),
    cappedLrcRed,
  ]);

  const lrcLibRes: FetchLyricsResponse =
    lrcLibSettled.status === 'fulfilled'
      ? lrcLibSettled.value
      : { ok: false, error: 'LRCLIB request failed' };
  const lrcRed =
    lrcRedSettled.status === 'fulfilled' ? lrcRedSettled.value : null;

  if (lrcLibRes.ok) {
    return lrcRed ? { ...lrcLibRes, lrcRed } : lrcLibRes;
  }
  if (lrcRed) {
    return {
      ok: true,
      syncedLyrics: null,
      plainLyrics: null,
      lrcRed,
    };
  }
  return lrcLibRes;
}

async function syncAdBlockRuleset(enabled: boolean): Promise<void> {
  try {
    if (!chrome.declarativeNetRequest?.updateEnabledRulesets) return;
    await chrome.declarativeNetRequest.updateEnabledRulesets(
      enabled
        ? { enableRulesetIds: ['adblock_rules'] }
        : { disableRulesetIds: ['adblock_rules'] }
    );
  } catch {
    // Ignore if ruleset API unavailable
  }
}

async function injectIslandIntoTab(tabId: number, url?: string): Promise<void> {
  if (!url || !chrome.scripting?.executeScript) return;
  const eligible =
    (url.startsWith('http://') || url.startsWith('https://')) &&
    !url.startsWith('https://music.youtube.com/') &&
    !url.startsWith('https://chrome.google.com/webstore') &&
    !url.startsWith('https://chromewebstore.google.com');
  if (!eligible) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content-scripts/island.js'],
    });
  } catch {
    // Ignore tabs where scripting is disallowed (e.g. restricted URLs or file:// without permission)
  }
}

async function injectIslandIntoAllOpenTabs(): Promise<void> {
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (tab.id !== undefined && tab.url) {
        void injectIslandIntoTab(tab.id, tab.url);
      }
    }
  } catch {
    // Ignore tab query errors
  }
}

function postNowPlayingToIsland(payload: unknown): void {
  if (!payload) return;
  fetch('http://127.0.0.1:47393/now-playing', {
    method: 'POST',
    body: JSON.stringify(payload),
  }).catch(() => {});
}

function hasRealTrackTitle(title?: string): boolean {
  const clean = title?.trim().toLowerCase() ?? '';
  return clean.length > 0 && clean !== 'ready for music';
}

function isYtmTabUrl(url?: string): boolean {
  return Boolean(url && url.startsWith('https://music.youtube.com/'));
}

let updateCheckInFlight: Promise<UpdateInfo | null> | null = null;

async function checkForAppUpdate(force = false): Promise<UpdateInfo | null> {
  if (updateCheckInFlight) return updateCheckInFlight;

  const task = (async (): Promise<UpdateInfo | null> => {
    const currentVersion = chrome.runtime?.getManifest?.()?.version ?? '2.5.2';
    const stored = await chrome.storage.local
      .get([STORAGE_KEYS.UPDATE_INFO])
      .catch(() => ({} as Record<string, unknown>));
    const cached = stored[STORAGE_KEYS.UPDATE_INFO] as UpdateInfo | undefined;

    if (
      !force &&
      cached &&
      cached.currentVersion === currentVersion &&
      Date.now() - (cached.checkedAt ?? 0) < UPDATE_CHECK_INTERVAL_MS
    ) {
      return cached;
    }

    try {
      const res = await fetchWithTimeout(
        GITHUB_RELEASES_LATEST_API,
        { headers: { Accept: 'application/vnd.github+json' } },
        5000
      );
      if (!res.ok) return cached ?? null;
      const data = (await res.json()) as {
        tag_name?: string;
        html_url?: string;
      };
      const rawTag = typeof data?.tag_name === 'string' ? data.tag_name : '';
      const latestVersion = rawTag.trim().replace(/^v/i, '');
      if (!latestVersion) return cached ?? null;

      const info: UpdateInfo = {
        latestVersion,
        currentVersion,
        url: sanitizeReleaseUrl(data.html_url),
        checkedAt: Date.now(),
      };
      await chrome.storage.local
        .set({ [STORAGE_KEYS.UPDATE_INFO]: info })
        .catch(() => {});
      return info;
    } catch {
      return cached ?? null;
    }
  })();

  updateCheckInFlight = task;
  try {
    return await task;
  } finally {
    if (updateCheckInFlight === task) {
      updateCheckInFlight = null;
    }
  }
}

let sessionSyncSeq = 0;

async function syncYtmSessionAndBridge(options?: {
  candidateMeta?: NowPlayingState;
  excludedTabId?: number;
  forceYtmOpen?: boolean;
  resetSession?: boolean;
}): Promise<{ active: boolean; nowPlaying: NowPlayingState }> {
  const seq = ++sessionSyncSeq;
  let ytmTabs: chrome.tabs.Tab[] = [];
  try {
    ytmTabs = await chrome.tabs.query({ url: 'https://music.youtube.com/*' });
  } catch {
    ytmTabs = [];
  }
  if (seq !== sessionSyncSeq) {
    const latest = await chrome.storage.local
      .get([STORAGE_KEYS.ISLAND_ACTIVE, STORAGE_KEYS.NOW_PLAYING])
      .catch(() => ({} as Record<string, unknown>));
    return {
      active: Boolean(latest[STORAGE_KEYS.ISLAND_ACTIVE]),
      nowPlaying:
        (latest[STORAGE_KEYS.NOW_PLAYING] as NowPlayingState | undefined) ??
        DEFAULT_NOW_PLAYING,
    };
  }

  if (options?.excludedTabId !== undefined) {
    ytmTabs = ytmTabs.filter((t) => t.id !== options.excludedTabId);
  }

  const ytmOpen = Boolean(options?.forceYtmOpen) || ytmTabs.length > 0;
  const stored = await chrome.storage.local
    .get([
      STORAGE_KEYS.NOW_PLAYING,
      STORAGE_KEYS.ISLAND_ACTIVE,
      STORAGE_KEYS.UPDATE_INFO,
    ])
    .catch(() => ({} as Record<string, unknown>));
  if (seq !== sessionSyncSeq) {
    return {
      active: Boolean(stored[STORAGE_KEYS.ISLAND_ACTIVE]),
      nowPlaying:
        (stored[STORAGE_KEYS.NOW_PLAYING] as NowPlayingState | undefined) ??
        DEFAULT_NOW_PLAYING,
    };
  }

  const prevActive = Boolean(stored[STORAGE_KEYS.ISLAND_ACTIVE]);
  const prevNp = stored[STORAGE_KEYS.NOW_PLAYING] as NowPlayingState | undefined;
  const cachedUpdate = stored[STORAGE_KEYS.UPDATE_INFO] as UpdateInfo | undefined;
  const currentVersion = chrome.runtime?.getManifest?.()?.version ?? '';
  const mergedUpdate =
    cachedUpdate && currentVersion
      ? { ...cachedUpdate, currentVersion }
      : cachedUpdate;
  const pendingUpdate = hasPendingUpdate(mergedUpdate) ? mergedUpdate : null;
  const updateBridgeFields = {
    updateVersion: pendingUpdate?.latestVersion ?? '',
    updateUrl: pendingUpdate?.url ?? '',
  };

  if (!ytmOpen || options?.resetSession) {
    if (
      prevActive ||
      stored[STORAGE_KEYS.ISLAND_ACTIVE] !== false ||
      hasRealTrackTitle(prevNp?.title)
    ) {
      await chrome.storage.local
        .set({
          [STORAGE_KEYS.ISLAND_ACTIVE]: false,
          [STORAGE_KEYS.NOW_PLAYING]: DEFAULT_NOW_PLAYING,
        })
        .catch(() => {});
    }
    postNowPlayingToIsland({
      ...DEFAULT_NOW_PLAYING,
      ...updateBridgeFields,
      ytmOpen,
      sessionActive: false,
    });
    return { active: false, nowPlaying: DEFAULT_NOW_PLAYING };
  }

  const np = options?.candidateMeta ?? prevNp;
  const hasTrack = hasRealTrackTitle(np?.title);
  const sessionActive =
    hasTrack && (Boolean(np?.isPlaying) || prevActive);

  if (sessionActive !== prevActive || stored[STORAGE_KEYS.ISLAND_ACTIVE] === undefined) {
    await chrome.storage.local
      .set({ [STORAGE_KEYS.ISLAND_ACTIVE]: sessionActive })
      .catch(() => {});
  }

  if (np && hasTrack) {
    postNowPlayingToIsland({
      ...np,
      ...updateBridgeFields,
      ytmOpen: true,
      sessionActive,
    });
    return { active: sessionActive, nowPlaying: np };
  }
  postNowPlayingToIsland({
    ...DEFAULT_NOW_PLAYING,
    ...updateBridgeFields,
    ytmOpen: true,
    sessionActive: false,
  });
  return { active: false, nowPlaying: DEFAULT_NOW_PLAYING };
}

export default defineBackground(() => {
  // Inject HyperOS Top Island into all already-open tabs & open Welcome guide on fresh install
  chrome.runtime.onInstalled.addListener((details) => {
    void injectIslandIntoAllOpenTabs();
    void syncYtmSessionAndBridge();
    void checkForAppUpdate(false);
    if (details.reason === 'install') {
      try {
        const welcomeUrl = chrome.runtime.getURL('/welcome.html');
        void chrome.tabs.create({ url: welcomeUrl });
      } catch {
        // Ignore if tabs API unavailable
      }
    }
  });
  chrome.runtime.onStartup.addListener(() => {
    void injectIslandIntoAllOpenTabs();
    // Always start a new browser session hidden until YTM actually starts playing
    void syncYtmSessionAndBridge({ resetSession: true });
    void checkForAppUpdate(false);
  });
  chrome.tabs.onActivated.addListener(({ tabId }) => {
    void chrome.tabs
      .get(tabId)
      .then((tab) => injectIslandIntoTab(tabId, tab.url))
      .catch(() => {});
    void syncYtmSessionAndBridge();
  });
  chrome.tabs.onRemoved.addListener((tabId) => {
    void syncYtmSessionAndBridge({ excludedTabId: tabId });
    globalThis.setTimeout(() => {
      void syncYtmSessionAndBridge();
    }, 250);
  });
  chrome.windows?.onRemoved?.addListener(() => {
    void syncYtmSessionAndBridge();
  });
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url !== undefined || changeInfo.status === 'complete') {
      const url = changeInfo.url ?? tab.url;
      if (url && (changeInfo.status === 'complete' || tab.status === 'complete')) {
        void injectIslandIntoTab(tabId, url);
      }
      void syncYtmSessionAndBridge();
    }
  });
  void injectIslandIntoAllOpenTabs();
  void syncYtmSessionAndBridge();
  void checkForAppUpdate(false);

  // Sync MV3 declarativeNetRequest adblock ruleset & push initial nowPlaying to bridge
  chrome.storage.local.get([STORAGE_KEYS.SETTINGS], (res) => {
    const raw = res[STORAGE_KEYS.SETTINGS] as
      | { polish?: { adBlocker?: boolean } }
      | undefined;
    const enabled = raw?.polish?.adBlocker ?? DEFAULT_SETTINGS.polish.adBlocker;
    void syncAdBlockRuleset(enabled);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    const nowPlayingChange = changes[STORAGE_KEYS.NOW_PLAYING];
    if (nowPlayingChange?.newValue) {
      const nextNp = nowPlayingChange.newValue as NowPlayingState;
      if (hasRealTrackTitle(nextNp.title)) {
        void syncYtmSessionAndBridge({ candidateMeta: nextNp });
      }
    }
    const change = changes[STORAGE_KEYS.SETTINGS];
    if (!change) return;
    const next = change.newValue as
      | { polish?: { adBlocker?: boolean } }
      | undefined;
    if (typeof next?.polish?.adBlocker === 'boolean') {
      void syncAdBlockRuleset(next.polish.adBlocker);
    }
  });

  chrome.notifications?.onButtonClicked?.addListener(
    (notificationId, buttonIndex) => {
      if (buttonIndex === 0) {
        void dispatchPlayerCommand('next');
        chrome.notifications?.clear(notificationId);
      }
    }
  );

  chrome.runtime.onMessage.addListener(
    (
      message: RuntimeMessage,
      sender,
      sendResponse: (response?: unknown) => void
    ) => {
      if (!message || typeof message !== 'object' || !('type' in message)) {
        return false;
      }

      switch (message.type) {
        case 'SYNC_ISLAND_META': {
          void syncYtmSessionAndBridge({
            candidateMeta: message.nowPlaying,
            forceYtmOpen: isYtmTabUrl(sender.tab?.url),
          });
          return false;
        }

        case 'CHECK_FOR_UPDATE': {
          void checkForAppUpdate(Boolean(message.force))
            .then((info) => {
              try {
                sendResponse(info);
              } catch {
                // Ignore if sender closed
              }
            })
            .catch(() => {
              try {
                sendResponse(null);
              } catch {
                // Ignore
              }
            });
          return true;
        }

        case 'CHECK_ISLAND_SESSION': {
          void syncYtmSessionAndBridge()
            .then((res) => {
              try {
                sendResponse(res);
              } catch {
                // Ignore if sender tab closed before reply arrived
              }
            })
            .catch(() => {
              try {
                sendResponse({ active: false });
              } catch {
                // Ignore
              }
            });
          return true;
        }

        case 'FETCH_IMAGE_DATA_URL': {
          (async () => {
            try {
              const res = await fetch(message.url);
              if (!res.ok) {
                sendResponse({
                  ok: false,
                  error: `HTTP ${res.status}`,
                } satisfies FetchImageResponse);
                return;
              }
              const contentType =
                res.headers.get('content-type') || 'image/jpeg';
              const buf = await res.arrayBuffer();
              const base64 = arrayBufferToBase64(buf);
              sendResponse({
                ok: true,
                dataUrl: `data:${contentType};base64,${base64}`,
              } satisfies FetchImageResponse);
            } catch (err) {
              sendResponse({
                ok: false,
                error: err instanceof Error ? err.message : 'Fetch failed',
              } satisfies FetchImageResponse);
            }
          })();
          return true;
        }

        case 'FETCH_LYRICS': {
          void fetchCombinedLyrics(
            message.title,
            message.artist,
            message.album,
            message.duration
          )
            .then((res) => {
              try {
                sendResponse(res);
              } catch {
                // Ignore if sender tab closed before reply arrived
              }
            })
            .catch((err) => {
              try {
                sendResponse({
                  ok: false,
                  error:
                    err instanceof Error ? err.message : 'Lyrics fetch failed',
                } satisfies FetchLyricsResponse);
              } catch {
                // Ignore if channel closed
              }
            });
          return true;
        }

        case 'FOCUS_YTM_TAB': {
          (async () => {
            const tab = await findBestYtmTab();
            if (tab?.id !== undefined) {
              await chrome.windows.update(tab.windowId, { focused: true });
              await chrome.tabs.update(tab.id, { active: true });
              sendResponse({ ok: true });
            } else {
              await chrome.tabs.create({ url: 'https://music.youtube.com' });
              sendResponse({ ok: false });
            }
          })();
          return true;
        }

        case 'OPEN_WELCOME_PAGE': {
          (async () => {
            try {
              const welcomeUrl = chrome.runtime.getURL('/welcome.html');
              const existing = await chrome.tabs.query({ url: welcomeUrl });
              const first = existing[0];
              if (first?.id !== undefined) {
                await chrome.windows.update(first.windowId, { focused: true });
                await chrome.tabs.update(first.id, { active: true });
              } else {
                await chrome.tabs.create({ url: welcomeUrl });
              }
              sendResponse({ ok: true });
            } catch {
              sendResponse({ ok: false });
            }
          })();
          return true;
        }

        case 'START_TOUR': {
          (async () => {
            const tab = await findBestYtmTab();
            if (tab?.id !== undefined) {
              await chrome.windows.update(tab.windowId, { focused: true });
              await chrome.tabs.update(tab.id, { active: true });
              try {
                await chrome.tabs.sendMessage(tab.id, {
                  type: 'START_TOUR',
                } satisfies RuntimeMessage);
              } catch {
                // Ignore if content script not ready
              }
              sendResponse({ ok: true });
            } else {
              await chrome.tabs.create({ url: 'https://music.youtube.com' });
              sendResponse({ ok: true });
            }
          })();
          return true;
        }

        case 'OPEN_STAGE':
        case 'OPEN_SETTINGS_PAGE':
        case 'OPEN_STATS_PAGE': {
          const msgType = message.type;
          (async () => {
            const tab = await findBestYtmTab();
            if (tab?.id !== undefined) {
              await chrome.windows.update(tab.windowId, { focused: true });
              await chrome.tabs.update(tab.id, { active: true });
              try {
                await chrome.tabs.sendMessage(tab.id, {
                  type: msgType,
                } satisfies RuntimeMessage);
              } catch {
                // Ignore if content script not ready
              }
              sendResponse({ ok: true });
            } else {
              await chrome.tabs.create({ url: 'https://music.youtube.com' });
              sendResponse({ ok: false });
            }
          })();
          return true;
        }

        case 'NOTIFY_TRACK': {
          try {
            const baseOptions: chrome.notifications.NotificationCreateOptions = {
              type: 'basic',
              iconUrl:
                message.artworkUrl || chrome.runtime.getURL('icon/128.png'),
              title: message.title || 'Now Playing',
              message: message.artist || 'YouTube Music',
              silent: true,
            };
            const onCreated = (notificationId: string) => {
              if (chrome.runtime.lastError || !notificationId) return;
              setTimeout(() => {
                chrome.notifications.clear(notificationId);
              }, 10000);
            };

            try {
              chrome.notifications.create(
                `sm-track-${Date.now()}`,
                { ...baseOptions, buttons: [{ title: 'Skip Track' }] },
                onCreated
              );
            } catch {
              // Firefox throws when `buttons` are passed to notifications.create
              chrome.notifications.create(
                `sm-track-${Date.now()}`,
                baseOptions,
                onCreated
              );
            }
          } catch {
            // Ignore notification failures when OS permissions are disabled
          }
          return false;
        }

        case 'SEARCH_LYRICS': {
          const url = `https://www.google.com/search?q=${encodeURIComponent(
            `${message.query} lyrics`
          )}`;
          void chrome.tabs.create({ url });
          return false;
        }

        case 'OPEN_IN_YOUTUBE': {
          const url = `https://www.youtube.com/watch?v=${encodeURIComponent(
            message.videoId
          )}`;
          void chrome.tabs.create({ url });
          return false;
        }

        case 'PLAY_YTM_ENDPOINT': {
          (async () => {
            const tabId = sender.tab?.id ?? (await findBestYtmTab())?.id;
            if (tabId === undefined || !chrome.scripting?.executeScript) {
              sendResponse({ ok: false });
              return;
            }
            try {
              await chrome.scripting.executeScript({
                target: { tabId },
                world: 'MAIN',
                args: [
                  message.videoId ?? null,
                  message.playlistId ?? null,
                  message.browseId ?? null,
                ],
                func: (
                  videoId: string | null,
                  playlistId: string | null,
                  browseId: string | null
                ) => {
                  const app = document.querySelector('ytmusic-app') as
                    | (HTMLElement & {
                        navigate?: (endpoint: unknown) => void;
                      })
                    | null;
                  if (!app) return;

                  let endpoint: Record<string, unknown> | null = null;
                  if (videoId) {
                    endpoint = {
                      watchEndpoint: playlistId
                        ? { videoId, playlistId }
                        : { videoId },
                    };
                  } else if (playlistId) {
                    endpoint = {
                      watchPlaylistEndpoint: { playlistId },
                    };
                  } else if (browseId) {
                    endpoint = {
                      browseEndpoint: { browseId },
                    };
                  }
                  if (!endpoint) return;

                  // Dispatch native YouTube Music SPA navigation (zero reload, stays in Cinema Mode)
                  app.dispatchEvent(
                    new CustomEvent('yt-navigate', {
                      bubbles: true,
                      composed: true,
                      detail: { endpoint },
                    })
                  );
                },
              });
              sendResponse({ ok: true });
            } catch {
              sendResponse({ ok: false });
            }
          })();
          return true;
        }

        case 'PLAYER_COMMAND': {
          void dispatchPlayerCommand(message.command, message.value).then(
            (ok) => {
              sendResponse({ ok });
            }
          );
          return true;
        }

        case 'RESET_SETTINGS': {
          void chrome.storage.local
            .set({ [STORAGE_KEYS.SETTINGS]: structuredClone(DEFAULT_SETTINGS) })
            .then(() => sendResponse({ ok: true }));
          return true;
        }

        default:
          return false;
      }
    }
  );
});
