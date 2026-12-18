import { useSuperMusicStore } from '../../shared/store';
import { getVideoElement, isAdPlaying } from './ytmSelectors';

const SKIP_BUTTON_SELECTORS = [
  '.ytp-skip-ad-button',
  '.ytp-ad-skip-button',
  '.ytp-ad-skip-button-modern',
  'button.ytp-ad-skip-button-modern',
].join(', ');

/**
 * Lightweight client-side ad companion: automatically clicks YouTube's
 * visible Skip Ad button when available and temporarily mutes audio during
 * unskippable ad breaks, restoring the user's exact mute state afterward.
 */
export class AdBlocker {
  private observer: MutationObserver | null = null;
  private pollId: number | null = null;
  private unsubStore: (() => void) | null = null;
  private mutedByAdBlocker = false;
  private preAdMuted = false;

  start(): void {
    this.sync();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (state.settings.polish.adBlocker !== prevState.settings.polish.adBlocker) {
        if (!state.settings.polish.adBlocker) {
          this.restoreMuteIfNeeded();
        }
        this.sync();
      }
    });

    this.pollId = window.setInterval(() => {
      this.attachObserverIfNeeded();
      this.handleAdState();
    }, 900);
  }

  destroy(): void {
    this.restoreMuteIfNeeded();
    this.observer?.disconnect();
    this.observer = null;
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
      this.pollId = null;
    }
    this.unsubStore?.();
  }

  private sync(): void {
    this.attachObserverIfNeeded();
    this.handleAdState();
  }

  private attachObserverIfNeeded(): void {
    if (this.observer) return;
    const player =
      document.getElementById('movie_player') ??
      document.querySelector<HTMLElement>('ytmusic-player');
    if (!player) return;

    this.observer = new MutationObserver(() => {
      this.handleAdState();
    });
    this.observer.observe(player, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  private restoreMuteIfNeeded(): void {
    if (!this.mutedByAdBlocker) return;
    const video = getVideoElement();
    if (video) {
      video.muted = this.preAdMuted;
    }
    this.mutedByAdBlocker = false;
  }

  private handleAdState(): void {
    const enabled = useSuperMusicStore.getState().settings.polish.adBlocker;
    if (!enabled) {
      this.restoreMuteIfNeeded();
      return;
    }

    const adActive = isAdPlaying();
    const video = getVideoElement();

    if (adActive) {
      if (video && !this.mutedByAdBlocker) {
        this.preAdMuted = video.muted;
        video.muted = true;
        this.mutedByAdBlocker = true;
      }

      const skipBtn = document.querySelector<HTMLButtonElement>(
        SKIP_BUTTON_SELECTORS
      );
      if (skipBtn && !skipBtn.disabled && skipBtn.offsetParent !== null) {
        skipBtn.click();
      }
    } else {
      this.restoreMuteIfNeeded();
    }
  }
}
