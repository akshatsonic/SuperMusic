import type { PlayerCommand, PlayerUiState } from '../../shared/types';

/**
 * Single source of truth for YouTube Music DOM selectors.
 * When YouTube Music updates element tags or classes, update them here.
 */
export const YTM_SELECTORS = {
  video: 'video',
  moviePlayer: '#movie_player',
  player: 'ytmusic-player',
  playerBar: 'ytmusic-player-bar',
  playerPage: 'ytmusic-player-page',
  cinemaPlayerBox: '#player.ytmusic-player-page',
  cinemaMainPanel: '#main-panel.ytmusic-player-page',
  sidePanel: '#side-panel',
  adShowing:
    '#movie_player.ad-showing, #movie_player.ad-interrupting, ytmusic-player.ad-showing',
  adSkipButtons:
    '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, button.ytp-ad-skip-button-modern',
  repeatButton: 'ytmusic-player-bar .repeat',
  playerBarImg:
    '.middle-controls .thumbnail-image-wrapper img, ytmusic-player-bar img.image, .ytmusicTrackInfoThumbnail',
  songImageImg: '#song-image img#img',
  titleEl: 'ytmusic-player-bar .title, .ytmusicTrackInfoTitle',
  bylineEl: 'ytmusic-player-bar .byline, ytmusic-player-bar .subtitle',
  likeButton:
    'ytmusic-player-bar #button-shape-like button, .middle-controls-buttons #button-shape-like button',
  playPauseButton: 'ytmusic-player-bar #play-pause-button',
  nextButton: 'ytmusic-player-bar .next-button',
  prevButton: 'ytmusic-player-bar .previous-button',
  togglePlayerPageButton: 'ytmusic-player-bar .toggle-player-page-button',
  playerTitleLink:
    '#movie_player a.ytp-title-link[href*="v="], ytmusic-player a.ytp-title-link[href*="v="]',
  playerBarTrackLink: 'ytmusic-player-bar a.yt-simple-endpoint[href*="watch?v="]',
  selectedQueueImg: 'ytmusic-player-queue-item[selected] img',
  avToggle: 'ytmusic-av-toggle',
  avToggleVideoButton: '.video-button',
  appLayout: 'ytmusic-app-layout',
  navRightContent: 'ytmusic-nav-bar .right-content',
  playerBarRightControls: [
    'ytmusic-player-bar .right-controls-buttons',
    'ytmusic-player-bar .middle-controls-buttons',
    '.ytMusicMiniPlayerRightSection',
  ],
  guideFirstSectionItems:
    'ytmusic-guide-renderer ytmusic-guide-section-renderer:first-child #items',
  guidePlaylistSection:
    'ytmusic-guide-renderer ytmusic-guide-section-renderer:nth-child(2)',
  guidePlaylistEntries:
    'ytmusic-guide-renderer ytmusic-guide-section-renderer:nth-child(2) #items ytmusic-guide-entry-renderer',
  playlistShelves:
    'ytmusic-playlist-shelf-renderer, ytmusic-two-column-browse-results-renderer ytmusic-shelf-renderer',
  playlistRowItem: 'ytmusic-responsive-list-item-renderer',
  queueContainer: '#queue ytmusic-player-queue, ytmusic-player-queue',
  queueItems: '#queue ytmusic-player-queue-item, ytmusic-player-queue ytmusic-player-queue-item',
  playerPageTabs: 'tp-yt-paper-tabs.ytmusic-player-page tp-yt-paper-tab',
  lyricsTabRenderer: 'ytmusic-tab-renderer[page-type="MUSIC_PAGE_TYPE_TRACK_LYRICS"]',
  lyricsTabFallbackRenderer: '#tab-renderer.ytmusic-player-page, ytmusic-tab-renderer',
  syncedLyricsLines: 'ytmusic-synced-lyrics-renderer .lyrics-line',
  descriptionShelf: 'ytmusic-description-shelf-renderer',
} as const;

export function getVideoElement(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>(YTM_SELECTORS.video);
}

export function isAdPlaying(): boolean {
  return Boolean(document.querySelector(YTM_SELECTORS.adShowing));
}

export function isRepeatOneActive(): boolean {
  const repeatBtn = document.querySelector<HTMLElement>(YTM_SELECTORS.repeatButton);
  if (!repeatBtn) return false;
  const label = (
    repeatBtn.getAttribute('aria-label') ||
    repeatBtn.getAttribute('title') ||
    ''
  ).toLowerCase();
  return label.includes('repeat one') || label.includes('repeat current');
}

export function getPlayerElement(): HTMLElement | null {
  return document.querySelector<HTMLElement>(YTM_SELECTORS.player);
}

export function getMovieOrPlayerElement(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(YTM_SELECTORS.moviePlayer) ??
    getPlayerElement()
  );
}

export function isGuideCollapsed(): boolean {
  const layout = document.querySelector<HTMLElement>(YTM_SELECTORS.appLayout);
  if (
    layout?.hasAttribute('is-guide-collapsed') ||
    layout?.hasAttribute('mini-guide-visible')
  ) {
    return true;
  }

  const guide = document.querySelector<HTMLElement>('ytmusic-guide-renderer');
  if (guide?.hasAttribute('is-collapsed')) {
    return true;
  }

  const items = getVisibleGuideFirstSectionItems();
  if (items) {
    const rect = items.getBoundingClientRect();
    if (rect.width > 0 && rect.width < 140) {
      return true;
    }
  }

  return false;
}

/**
 * Returns the currently visible first-section `#items` container inside YTM's left guide.
 * YTM can render separate `#guide` (expanded drawer) and `#mini-guide` (collapsed rail)
 * elements; picking the one actually visible on-screen prevents the Stats button from
 * poking out of an off-screen collapsed drawer and overlapping mini-guide icons.
 */
export function getVisibleGuideFirstSectionItems(): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(YTM_SELECTORS.guideFirstSectionItems)
  );
  if (candidates.length === 0) return null;

  for (const el of candidates) {
    const cs = window.getComputedStyle(el);
    if (
      cs.display === 'none' ||
      cs.visibility === 'hidden' ||
      parseFloat(cs.opacity || '1') < 0.05
    ) {
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 20 && rect.height > 20 && rect.right > 20 && rect.left >= -8) {
      return el;
    }
  }

  return null;
}

export function getQueueContainer(): HTMLElement | null {
  return document.querySelector<HTMLElement>(YTM_SELECTORS.queueContainer);
}

export function getQueueItemNodes(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(YTM_SELECTORS.queueItems)
  );
}

export function getVisiblePlaylistShelf(): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(YTM_SELECTORS.playlistShelves)
  );
  for (const el of candidates) {
    if (el.offsetParent === null) continue;
    if (el.querySelector(YTM_SELECTORS.playlistRowItem)) {
      return el;
    }
  }
  return null;
}

export function getPlayerBarImg(): HTMLImageElement | null {
  return document.querySelector<HTMLImageElement>(YTM_SELECTORS.playerBarImg);
}

export function getSongImage(): HTMLImageElement | null {
  return document.querySelector<HTMLImageElement>(YTM_SELECTORS.songImageImg);
}

export function getTitleElement(): HTMLElement | null {
  return document.querySelector<HTMLElement>(YTM_SELECTORS.titleEl);
}

export function getTrackTitleText(): string {
  const mediaTitle = navigator.mediaSession?.metadata?.title?.trim();
  if (mediaTitle) return mediaTitle;
  const el = getTitleElement();
  return el?.getAttribute('title')?.trim() || el?.textContent?.trim() || '';
}

export function getTrackArtistText(): string {
  const mediaArtist = navigator.mediaSession?.metadata?.artist?.trim();
  if (mediaArtist) return mediaArtist;
  const byline = document.querySelector<HTMLElement>(
    'ytmusic-player-bar .byline, ytmusic-player-bar .subtitle'
  );
  const raw = byline?.textContent?.trim() || '';
  if (!raw) return '';
  return raw.split('•')[0]?.trim() || raw;
}

export function getTrackAlbumText(): string {
  return navigator.mediaSession?.metadata?.album?.trim() || '';
}

export function getIsLiked(): boolean {
  const likeBtn = document.querySelector<HTMLElement>(
    'ytmusic-player-bar #button-shape-like button, .middle-controls-buttons #button-shape-like button'
  );
  return likeBtn?.getAttribute('aria-pressed') === 'true';
}

export function getPlaybackVolume(): number {
  const video = getVideoElement();
  if (!video) return 100;
  return Math.round(Math.max(0, Math.min(1, video.volume)) * 100);
}

export interface PlaybackTiming {
  currentTime: number;
  duration: number;
  offset: number;
}

export function parseClockSeconds(text: string | null | undefined): number | null {
  if (!text) return null;
  const parts = text.trim().split(':').map((p) => Number(p.trim()));
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return null;
  }
  if (parts.length === 2) {
    return parts[0]! * 60 + parts[1]!;
  }
  return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
}

/**
 * Computes track-relative currentTime, duration, and MSE timeline offset.
 * During gapless autoplay in YouTube Music, the underlying <video> element can
 * accumulate MSE timestamp offsets across tracks while ytmusic-player-bar
 * reports the current track's own progress and duration.
 */
export function computePlaybackTiming(params: {
  rawTime: number;
  rawDuration: number;
  barTime: number | null;
  barDuration: number | null;
}): PlaybackTiming {
  const rawTime =
    Number.isFinite(params.rawTime) && params.rawTime >= 0 ? params.rawTime : 0;
  const rawDuration =
    Number.isFinite(params.rawDuration) && params.rawDuration > 0
      ? params.rawDuration
      : 0;
  const barTime =
    params.barTime !== null && Number.isFinite(params.barTime) && params.barTime >= 0
      ? params.barTime
      : null;
  const barDuration =
    params.barDuration !== null &&
    Number.isFinite(params.barDuration) &&
    params.barDuration > 0
      ? params.barDuration
      : null;

  const isMseCumulative =
    barDuration !== null &&
    (rawDuration - barDuration > 2 || rawTime - barDuration > 2);
  const isStaleTransition =
    barDuration !== null &&
    rawDuration < barDuration - 2 &&
    barTime !== null &&
    barTime < 3 &&
    rawTime - barTime > 2;

  if (barDuration !== null && (isMseCumulative || isStaleTransition)) {
    const offsetFromDur =
      rawDuration >= barDuration ? rawDuration - barDuration : null;
    const offsetFromNow =
      barTime !== null && rawTime >= barTime ? rawTime - barTime : null;

    let offset: number | null = null;
    if (offsetFromDur !== null && rawTime <= rawDuration + 1) {
      offset = offsetFromDur;
    } else if (offsetFromNow !== null) {
      offset = offsetFromNow;
    } else if (offsetFromDur !== null && rawTime >= offsetFromDur - 1.5) {
      offset = offsetFromDur;
    }

    if (offset !== null) {
      const currentTime = Math.max(0, Math.min(barDuration, rawTime - offset));
      return { currentTime, duration: barDuration, offset };
    }

    return {
      currentTime: barTime !== null ? Math.min(barDuration, barTime) : 0,
      duration: barDuration,
      offset: 0,
    };
  }

  const duration = rawDuration > 0 ? rawDuration : (barDuration ?? 0);
  const currentTime = duration > 0 ? Math.min(duration, rawTime) : rawTime;
  return { currentTime, duration, offset: 0 };
}

function readPlayerBarProgress(): { barTime: number | null; barDuration: number | null } {
  const slider = document.querySelector<
    HTMLElement & { value?: number; max?: number }
  >('ytmusic-player-bar #progress-bar');

  let barTime: number | null = null;
  let barDuration: number | null = null;

  if (slider) {
    const maxAttr = Number(slider.getAttribute('aria-valuemax'));
    const maxProp = typeof slider.max === 'number' ? slider.max : NaN;
    if (Number.isFinite(maxAttr) && maxAttr > 0) {
      barDuration = maxAttr;
    } else if (Number.isFinite(maxProp) && maxProp > 0) {
      barDuration = maxProp;
    }

    const nowAttr = Number(slider.getAttribute('aria-valuenow'));
    const nowProp = typeof slider.value === 'number' ? slider.value : NaN;
    if (Number.isFinite(nowAttr) && nowAttr >= 0) {
      barTime = nowAttr;
    } else if (Number.isFinite(nowProp) && nowProp >= 0) {
      barTime = nowProp;
    }
  }

  if (barDuration === null || barTime === null) {
    const timeInfo = document.querySelector<HTMLElement>(
      'ytmusic-player-bar .time-info'
    )?.textContent;
    if (timeInfo && timeInfo.includes('/')) {
      const [curStr, durStr] = timeInfo.split('/');
      if (barTime === null) barTime = parseClockSeconds(curStr);
      if (barDuration === null) barDuration = parseClockSeconds(durStr);
    }
  }

  return { barTime, barDuration };
}

export function getPlaybackTiming(
  videoArg?: HTMLVideoElement | null
): PlaybackTiming {
  const video = videoArg ?? getVideoElement();
  if (!video) {
    return { currentTime: 0, duration: 0, offset: 0 };
  }
  const { barTime, barDuration } = readPlayerBarProgress();
  return computePlaybackTiming({
    rawTime: video.currentTime,
    rawDuration: video.duration,
    barTime,
    barDuration,
  });
}

export function seekVideo(seconds: number): void {
  const video = getVideoElement();
  if (!video || !Number.isFinite(seconds)) return;
  const { duration, offset } = getPlaybackTiming(video);
  const max = duration > 0 ? duration : seconds;
  const clamped = Math.max(0, Math.min(max, seconds));
  video.currentTime = offset + clamped;
}

function extractVideoIdFromUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  } catch {
    // Ignore malformed URLs
  }
  const viMatch = rawUrl.match(/\/vi(?:_webp)?\/([a-zA-Z0-9_-]{11})\//);
  return viMatch?.[1] ?? null;
}

export function getVideoIdFromPage(): string | null {
  try {
    // 1. Live HTML5 player title link (stays synced even while browsing Home)
    const playerLink = document.querySelector<HTMLAnchorElement>(
      '#movie_player a.ytp-title-link[href*="v="], ytmusic-player a.ytp-title-link[href*="v="]'
    );
    const fromPlayer = extractVideoIdFromUrl(playerLink?.href);
    if (fromPlayer) return fromPlayer;

    // 2. Player bar track link
    const barLink = document.querySelector<HTMLAnchorElement>(
      'ytmusic-player-bar a.yt-simple-endpoint[href*="watch?v="]'
    );
    const fromBarLink = extractVideoIdFromUrl(barLink?.href);
    if (fromBarLink) return fromBarLink;

    // 3. Watch page URL parameter
    const urlV = new URLSearchParams(window.location.search).get('v');
    if (urlV && /^[a-zA-Z0-9_-]{11}$/.test(urlV)) return urlV;

    // 4. Player bar or selected queue thumbnail (`/vi/<videoId>/`)
    const barImg = getPlayerBarImg();
    const fromBarImg = extractVideoIdFromUrl(barImg?.src);
    if (fromBarImg) return fromBarImg;

    const selectedQueueImg = document.querySelector<HTMLImageElement>(
      'ytmusic-player-queue-item[selected] img'
    );
    const fromQueueImg = extractVideoIdFromUrl(selectedQueueImg?.src);
    if (fromQueueImg) return fromQueueImg;
  } catch {
    // Ignore URL parsing errors
  }
  return null;
}

export function readPlayerUiState(): PlayerUiState {
  const player = getPlayerElement();
  const attr = player?.getAttribute('player-ui-state');
  switch (attr) {
    case 'PLAYER_BAR_ONLY':
    case 'MINIPLAYER':
    case 'PLAYER_PAGE_OPEN':
    case 'FULLSCREEN':
    case 'INACTIVE':
      return attr;
    default:
      return document.querySelector('ytmusic-player-bar')
        ? 'PLAYER_BAR_ONLY'
        : 'INACTIVE';
  }
}

export function isAudioOnlyMode(): boolean {
  const avToggle = document.querySelector<HTMLElement>('ytmusic-av-toggle');
  if (avToggle?.getAttribute('playback-mode') === 'ATV_PREFERRED') {
    return true;
  }
  const player = getPlayerElement();
  if (player?.getAttribute('playback-mode') === 'ATV_PREFERRED') {
    return true;
  }
  return false;
}

let avResumeTimerId: number | null = null;

export function syncNativeAvMode(mode: 'video' | 'cover'): void {
  // Cover mode renders our instant Hi-Res Cover Stage over the player without
  // reloading YouTube Music's media stream, so switching Video -> Cover never pauses audio.
  if (mode === 'cover') return;

  const toggle = document.querySelector<HTMLElement>('ytmusic-av-toggle');
  if (!toggle) return;
  const current = toggle.getAttribute('playback-mode');
  if (current === 'OMV_PREFERRED') return;

  const btn = toggle.querySelector<HTMLElement>('.video-button');
  if (
    !btn ||
    btn.hasAttribute('disabled') ||
    btn.getAttribute('aria-disabled') === 'true'
  ) {
    return;
  }

  const video = getVideoElement();
  const playBtn =
    document.getElementById('play-pause-button') ??
    document.querySelector<HTMLElement>(
      'ytmusic-player-bar #play-pause-button'
    );
  const playerBar = document.querySelector('ytmusic-player-bar');
  const wasPlaying = Boolean(
    (video && !video.paused && !video.ended) ||
      playerBar?.hasAttribute('playing') ||
      playBtn?.getAttribute('aria-label')?.toLowerCase().includes('pause')
  );

  // Signal AudioEngine that this emptied event is an AV stream switch, not a song change
  document.documentElement.dataset.smAvSwitchingUntil = String(
    Date.now() + 3500
  );

  if (avResumeTimerId !== null) {
    window.clearInterval(avResumeTimerId);
    avResumeTimerId = null;
  }

  btn.click();

  if (wasPlaying) {
    const startedAt = Date.now();
    let seenReload = false;
    let userPaused = false;

    const onUserPauseClick = (ev: Event) => {
      if (ev.isTrusted) userPaused = true;
    };
    const pBtn =
      document.getElementById('play-pause-button') ??
      document.querySelector<HTMLElement>(
        'ytmusic-player-bar #play-pause-button'
      );
    pBtn?.addEventListener('click', onUserPauseClick, { once: true });

    const cleanup = () => {
      if (avResumeTimerId !== null) {
        window.clearInterval(avResumeTimerId);
        avResumeTimerId = null;
      }
      pBtn?.removeEventListener('click', onUserPauseClick);
    };

    const tryResume = () => {
      const elapsed = Date.now() - startedAt;
      if (userPaused || elapsed > 3600) {
        cleanup();
        return;
      }
      if (elapsed < 180) return;
      const v = getVideoElement();
      if (!v) return;
      if (v.paused || v.readyState < 2) {
        seenReload = true;
      }
      if (v.paused && !v.ended && v.readyState >= 2) {
        void v.play().catch(() => {});
      } else if (seenReload && !v.paused && v.readyState >= 2 && elapsed > 700) {
        cleanup();
      }
    };

    const vNow = getVideoElement();
    vNow?.addEventListener('loadeddata', tryResume, { once: true });
    vNow?.addEventListener('canplay', tryResume, { once: true });
    avResumeTimerId = window.setInterval(tryResume, 200);
  }
}

export function executePlayerCommand(
  command: PlayerCommand,
  value?: number
): void {
  const video = getVideoElement();

  switch (command) {
    case 'playpause': {
      const btn =
        document.getElementById('play-pause-button') ??
        document.querySelector<HTMLElement>(
          'ytmusic-player-bar #play-pause-button'
        );
      if (btn) {
        btn.click();
      } else if (video) {
        if (video.paused) void video.play();
        else video.pause();
      }
      break;
    }
    case 'next': {
      if (document.documentElement.dataset.smTrueShuffleActive) {
        window.dispatchEvent(new CustomEvent('sm-true-shuffle-next'));
      } else {
        document
          .querySelector<HTMLElement>('ytmusic-player-bar .next-button')
          ?.click();
      }
      break;
    }
    case 'previous': {
      document
        .querySelector<HTMLElement>('ytmusic-player-bar .previous-button')
        ?.click();
      break;
    }
    case 'rewind': {
      if (video) {
        const { currentTime } = getPlaybackTiming(video);
        seekVideo(Math.max(0, currentTime - 10));
      }
      break;
    }
    case 'forward': {
      if (video) {
        const { currentTime, duration } = getPlaybackTiming(video);
        const target = duration > 0 ? Math.min(duration, currentTime + 10) : currentTime + 10;
        seekVideo(target);
      }
      break;
    }
    case 'like': {
      document
        .querySelector<HTMLElement>(
          'ytmusic-player-bar #button-shape-like button, .middle-controls-buttons #button-shape-like button'
        )
        ?.click();
      break;
    }
    case 'seek': {
      if (typeof value === 'number') {
        seekVideo(value);
      }
      break;
    }
    case 'volume': {
      if (video && typeof value === 'number' && Number.isFinite(value)) {
        video.muted = value <= 0;
        video.volume = Math.max(0, Math.min(1, value / 100));
      }
      break;
    }
    case 'shuffle': {
      document
        .querySelector<HTMLElement>('ytmusic-player-bar .shuffle')
        ?.click();
      break;
    }
    case 'repeat': {
      document
        .querySelector<HTMLElement>('ytmusic-player-bar .repeat')
        ?.click();
      break;
    }
  }
}
