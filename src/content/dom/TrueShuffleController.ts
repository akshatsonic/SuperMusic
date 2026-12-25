import { fisherYatesShuffle } from '../../lib/playlist/playlistUtils';
import { safeCall } from '../../shared/safeRun';
import { useSuperMusicStore } from '../../shared/store';
import { playQueueItemAt, readYtmQueue } from './QueueReader';
import {
  YTM_SELECTORS,
  getPlaybackTiming,
  getVideoElement,
  isAdPlaying,
  isRepeatOneActive,
} from './ytmSelectors';

export const TRUE_SHUFFLE_NEXT_EVENT = 'sm-true-shuffle-next';

/**
 * Unbiased Fisher-Yates True Shuffle engine for YouTube Music.
 * Intercepts track ends, DJ Mashup transitions, and manual Next clicks
 * when True Shuffle is active, ensuring every loaded track plays once
 * before any song repeats.
 */
export class TrueShuffleController {
  private playedKeys = new Set<string>();
  private pollId: number | null = null;
  private unsubStore: (() => void) | null = null;
  private lastJumpAt = 0;
  private onCustomNext: (() => void) | null = null;
  private onDomNextClick: ((e: MouseEvent) => void) | null = null;

  start(): void {
    this.syncDatasetFlag();
    this.unsubStore = useSuperMusicStore.subscribe((state, prev) => {
      if (state.settings.polish.trueShuffle !== prev.settings.polish.trueShuffle) {
        this.syncDatasetFlag();
      }
    });

    this.pollId = window.setInterval(() => {
      this.checkTrackTransition();
    }, 300);

    this.onCustomNext = () => {
      if (!useSuperMusicStore.getState().settings.polish.trueShuffle) return;
      if (!this.playNextRandomFromQueue()) {
        // Fallback to native next if queue has <= 1 item
        document
          .querySelector<HTMLElement>(YTM_SELECTORS.nextButton)
          ?.click();
      }
    };
    window.addEventListener(TRUE_SHUFFLE_NEXT_EVENT, this.onCustomNext);

    // Intercept user clicks on YTM's Next button so True Shuffle works on manual skips too
    this.onDomNextClick = (e: MouseEvent) => {
      if (!e.isTrusted) return;
      if (!useSuperMusicStore.getState().settings.polish.trueShuffle) return;
      const target = e.target as HTMLElement | null;
      if (!target?.closest(YTM_SELECTORS.nextButton)) return;

      const queue = readYtmQueue(300);
      if (queue.length <= 1) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      this.playNextRandomFromQueue();
    };
    window.addEventListener('click', this.onDomNextClick, { capture: true });
  }

  destroy(): void {
    this.unsubStore?.();
    delete document.documentElement.dataset.smTrueShuffleActive;
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
      this.pollId = null;
    }
    if (this.onCustomNext) {
      window.removeEventListener(TRUE_SHUFFLE_NEXT_EVENT, this.onCustomNext);
    }
    if (this.onDomNextClick) {
      window.removeEventListener('click', this.onDomNextClick, {
        capture: true,
      });
    }
    this.playedKeys.clear();
  }

  private syncDatasetFlag(): void {
    if (useSuperMusicStore.getState().settings.polish.trueShuffle) {
      document.documentElement.dataset.smTrueShuffleActive = '1';
    } else {
      delete document.documentElement.dataset.smTrueShuffleActive;
    }
  }

  resetBag(): void {
    this.playedKeys.clear();
  }

  /**
   * Immediately jumps to a truly random unplayed track in the queue (Fisher-Yates).
   */
  playNextRandomFromQueue(): boolean {
    const queue = readYtmQueue(300);
    if (queue.length <= 1) return false;

    const current = queue.find((item) => item.isPlaying);
    if (current) {
      this.playedKeys.add(this.makeKey(current.title, current.artist));
    }

    let candidates = queue.filter(
      (item) =>
        !item.isPlaying &&
        !this.playedKeys.has(this.makeKey(item.title, item.artist))
    );

    if (candidates.length === 0) {
      this.playedKeys.clear();
      if (current) {
        this.playedKeys.add(this.makeKey(current.title, current.artist));
      }
      candidates = queue.filter((item) => !item.isPlaying);
    }

    if (candidates.length === 0) return false;

    const shuffled = fisherYatesShuffle(candidates);
    const chosen = shuffled[0];
    if (!chosen) return false;

    this.playedKeys.add(this.makeKey(chosen.title, chosen.artist));
    this.lastJumpAt = Date.now();
    return playQueueItemAt(chosen.index);
  }

  private makeKey(title: string, artist: string): string {
    return `${title.trim().toLowerCase()}::${artist.trim().toLowerCase()}`;
  }

  private checkTrackTransition(): void {
    safeCall('TrueShuffle', 'checkTrackTransition', () => {
      const { trueShuffle } = useSuperMusicStore.getState().settings.polish;
      if (!trueShuffle) return;
      if (isAdPlaying() || isRepeatOneActive()) return;

      const now = Date.now();
      if (now - this.lastJumpAt < 3000) return;

      const video = getVideoElement();
      if (!video) return;
      const { currentTime, duration } = getPlaybackTiming(video);
      if (duration < 8) {
        return;
      }

      const remaining = duration - currentTime;
      if (
        (video.ended || (!video.paused && remaining <= 0.55)) &&
        remaining >= -0.5
      ) {
        this.playNextRandomFromQueue();
      }
    });
  }
}
