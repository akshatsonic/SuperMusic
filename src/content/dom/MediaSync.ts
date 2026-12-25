import { extractPaletteFromUrl } from '../../lib/color/extractPalette';
import { oklchToCss, upgradeArtworkUrl } from '../../lib/color/oklch';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import {
  getIsLiked,
  getPlaybackTiming,
  getPlayerBarImg,
  getPlayerElement,
  getSongImage,
  getTitleElement,
  getTrackAlbumText,
  getTrackArtistText,
  getTrackTitleText,
  getVideoElement,
  getVideoIdFromPage,
  readPlayerUiState,
} from './ytmSelectors';

export class MediaSync {
  private lastArtworkUrl = '';
  private paletteReqId = 0;
  private lastNotifiedKey = '';
  private lastIslandBridgePush = 0;
  private lastTimeSync = 0;
  private domObserver: MutationObserver | null = null;
  private observedBarImg: HTMLImageElement | null = null;
  private observedTitleEl: HTMLElement | null = null;
  private playerStateObserver: MutationObserver | null = null;
  private songImgObserver: MutationObserver | null = null;
  private videoCleanup: (() => void) | null = null;
  private pollTimer: number | null = null;
  private trackDebounceTimer: number | null = null;
  private unsubStore: (() => void) | null = null;
  private destroyed = false;

  start(): void {
    this.syncUiState();
    this.attachObservers();
    void this.syncTrack(false);

    this.pollTimer = window.setInterval(() => {
      this.attachObservers();
      this.syncPlaybackProgress(false);
    }, 2000);

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.settings.polish.hiResArtwork !==
        prevState.settings.polish.hiResArtwork
      ) {
        this.applyHiResSongImage();
      }
      if (
        state.palette !== prevState.palette ||
        state.settings.theme !== prevState.settings.theme ||
        state.playerUiState !== prevState.playerUiState
      ) {
        this.updateThemeColorMeta();
      }
    });
  }

  destroy(): void {
    this.destroyed = true;
    this.domObserver?.disconnect();
    this.playerStateObserver?.disconnect();
    this.songImgObserver?.disconnect();
    this.videoCleanup?.();
    this.unsubStore?.();
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
    }
    if (this.trackDebounceTimer !== null) {
      window.clearTimeout(this.trackDebounceTimer);
    }
  }

  private attachObservers(): void {
    if (this.destroyed) return;

    const playerEl = getPlayerElement();
    if (playerEl && !this.playerStateObserver) {
      this.playerStateObserver = new MutationObserver(() => {
        this.syncUiState();
      });
      this.playerStateObserver.observe(playerEl, {
        attributes: true,
        attributeFilter: ['player-ui-state'],
      });
      this.syncUiState();
    }

    const barImg = getPlayerBarImg();
    const titleEl = getTitleElement();
    if (
      this.domObserver &&
      ((this.observedBarImg && !this.observedBarImg.isConnected) ||
        (this.observedTitleEl && !this.observedTitleEl.isConnected) ||
        (titleEl && titleEl !== this.observedTitleEl) ||
        (barImg && barImg !== this.observedBarImg))
    ) {
      this.domObserver.disconnect();
      this.domObserver = null;
      this.observedBarImg = null;
      this.observedTitleEl = null;
    }
    if ((barImg || titleEl) && !this.domObserver) {
      this.domObserver = new MutationObserver(() => {
        if (this.trackDebounceTimer !== null) {
          window.clearTimeout(this.trackDebounceTimer);
        }
        this.trackDebounceTimer = window.setTimeout(() => {
          void this.syncTrack(true);
        }, 180);
      });
      if (barImg) {
        this.observedBarImg = barImg;
        this.domObserver.observe(barImg, {
          attributes: true,
          attributeFilter: ['src'],
        });
      }
      if (titleEl) {
        this.observedTitleEl = titleEl;
        this.domObserver.observe(titleEl, {
          attributes: true,
          attributeFilter: ['title'],
          characterData: true,
          childList: true,
          subtree: true,
        });
      }
    }

    const songImg = getSongImage();
    if (songImg && !this.songImgObserver) {
      this.songImgObserver = new MutationObserver(() => {
        this.applyHiResSongImage();
      });
      this.songImgObserver.observe(songImg, {
        attributes: true,
        attributeFilter: ['src'],
      });
      this.applyHiResSongImage();
    }

    const video = getVideoElement();
    if (video && !this.videoCleanup) {
      const onPlayState = () => {
        this.syncPlaybackProgress(true);
        void this.syncTrack(true);
      };
      const onTimeUpdate = () => {
        const now = Date.now();
        if (now - this.lastTimeSync >= 1000) {
          this.lastTimeSync = now;
          this.syncPlaybackProgress(false);
        }
      };

      video.addEventListener('play', onPlayState);
      video.addEventListener('pause', onPlayState);
      video.addEventListener('ended', onPlayState);
      video.addEventListener('emptied', onPlayState);
      video.addEventListener('loadedmetadata', onPlayState);
      video.addEventListener('seeked', onPlayState);
      video.addEventListener('timeupdate', onTimeUpdate);

      this.videoCleanup = () => {
        video.removeEventListener('play', onPlayState);
        video.removeEventListener('pause', onPlayState);
        video.removeEventListener('ended', onPlayState);
        video.removeEventListener('emptied', onPlayState);
        video.removeEventListener('loadedmetadata', onPlayState);
        video.removeEventListener('seeked', onPlayState);
        video.removeEventListener('timeupdate', onTimeUpdate);
      };
    }
  }

  private syncUiState(): void {
    const uiState = readPlayerUiState();
    useSuperMusicStore.getState().setPlayerUiState(uiState);
  }

  private syncPlaybackProgress(forcePersist: boolean): void {
    const video = getVideoElement();
    if (!video) return;

    const timing = getPlaybackTiming(video);
    const currentTime = Math.floor(timing.currentTime);
    const duration = Math.floor(timing.duration);
    const isPlaying = !video.paused && !video.ended;
    const isLiked = getIsLiked();

    const store = useSuperMusicStore.getState();
    const prev = store.nowPlaying;
    const liveTitle = getTrackTitleText();
    const liveVideoId = getVideoIdFromPage();
    if (
      (liveTitle && liveTitle !== prev.title) ||
      (liveVideoId && liveVideoId !== prev.videoId)
    ) {
      void this.syncTrack(true);
      return;
    }

    const durationChanged = prev.duration !== duration;
    const timeJumpedBack = currentTime < prev.currentTime - 1;
    if (
      prev.isPlaying !== isPlaying ||
      prev.isLiked !== isLiked ||
      Math.abs(prev.currentTime - currentTime) >= 1 ||
      durationChanged ||
      forcePersist
    ) {
      store.setNowPlaying(
        { isPlaying, isLiked, currentTime, duration },
        forcePersist ||
          prev.isPlaying !== isPlaying ||
          prev.isLiked !== isLiked ||
          durationChanged ||
          timeJumpedBack
      );
    }

    if (
      (isPlaying && Date.now() - this.lastIslandBridgePush > 4000) ||
      ((prev.isPlaying !== isPlaying || durationChanged || timeJumpedBack) &&
        prev.title &&
        prev.title.toLowerCase() !== 'ready for music')
    ) {
      this.lastIslandBridgePush = Date.now();
      void sendRuntimeMessage({
        type: 'SYNC_ISLAND_META',
        nowPlaying: useSuperMusicStore.getState().nowPlaying,
      });
    }
  }

  private applyHiResSongImage(): void {
    const store = useSuperMusicStore.getState();
    if (!store.settings.polish.hiResArtwork) return;

    const songImg = getSongImage();
    if (!songImg?.src) return;

    const upgraded = upgradeArtworkUrl(songImg.src, 1200);
    if (upgraded && upgraded !== songImg.src) {
      songImg.setAttribute('src', upgraded);
    }
  }

  private async syncTrack(allowNotify: boolean): Promise<void> {
    if (this.destroyed) return;

    const title = getTrackTitleText();
    const artist = getTrackArtistText();
    const album = getTrackAlbumText();
    const barImg = getPlayerBarImg();
    const rawArtwork =
      barImg?.src ||
      navigator.mediaSession?.metadata?.artwork?.at(-1)?.src ||
      '';

    const validArtwork =
      rawArtwork &&
      !rawArtwork.startsWith('data:') &&
      !rawArtwork.startsWith('https://music.youtube.com/')
        ? rawArtwork
        : '';
    const hiResArtwork = validArtwork
      ? upgradeArtworkUrl(validArtwork, 1200)
      : '';
    const video = getVideoElement();
    const timing = video ? getPlaybackTiming(video) : null;

    const store = useSuperMusicStore.getState();
    const prevNp = store.nowPlaying;
    const nextVideoId = getVideoIdFromPage();
    const trackChanged =
      (Boolean(title) && title !== prevNp.title) ||
      (Boolean(nextVideoId) && nextVideoId !== prevNp.videoId);
    if (title || validArtwork) {
      store.setNowPlaying({
        title: title || store.nowPlaying.title,
        artist: artist || store.nowPlaying.artist,
        album,
        artworkUrl: validArtwork || store.nowPlaying.artworkUrl,
        hiResArtworkUrl: hiResArtwork || store.nowPlaying.hiResArtworkUrl,
        isPlaying: video ? !video.paused && !video.ended : false,
        isLiked: getIsLiked(),
        currentTime: timing ? Math.floor(timing.currentTime) : 0,
        duration: timing ? Math.floor(timing.duration) : 0,
        videoId: nextVideoId,
      });
      if (trackChanged) {
        this.lastIslandBridgePush = Date.now();
        void sendRuntimeMessage({
          type: 'SYNC_ISLAND_META',
          nowPlaying: useSuperMusicStore.getState().nowPlaying,
        });
      }
    }

    if (validArtwork && validArtwork !== this.lastArtworkUrl) {
      this.lastArtworkUrl = validArtwork;
      const reqId = ++this.paletteReqId;
      const targetArtwork = validArtwork;
      const palette = await extractPaletteFromUrl(targetArtwork);
      if (
        !this.destroyed &&
        reqId === this.paletteReqId &&
        this.lastArtworkUrl === targetArtwork
      ) {
        useSuperMusicStore.getState().setPalette(palette);
        this.updateThemeColorMeta();
      }
    }

    if (
      allowNotify &&
      title &&
      store.settings.utilities.desktopNotifications
    ) {
      const trackKey = `${title}::${artist}`;
      if (trackKey !== this.lastNotifiedKey) {
        this.lastNotifiedKey = trackKey;
        void sendRuntimeMessage({
          type: 'NOTIFY_TRACK',
          title,
          artist,
          artworkUrl: validArtwork,
        });
      }
    }
  }

  private updateThemeColorMeta(): void {
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    if (!meta) return;

    const { settings, palette, playerUiState } = useSuperMusicStore.getState();
    if (settings.theme.active === 'off') {
      meta.content = '#030303';
      return;
    }
    if (settings.theme.active === 'oled') {
      meta.content = '#000000';
      return;
    }
    if (settings.theme.active === 'frosted') {
      meta.content = '#f4f4f8';
      return;
    }

    const l = playerUiState === 'PLAYER_PAGE_OPEN' ? 0.28 : 0.18;
    meta.content = oklchToCss(
      l,
      palette.dominant.c * settings.theme.vibrancy * 0.55,
      palette.dominant.h
    );
  }
}
