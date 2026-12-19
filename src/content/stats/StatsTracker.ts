import { recordListeningDelta } from '../../lib/stats/statsUtils';
import { useSuperMusicStore } from '../../shared/store';
import { getVideoElement } from '../dom/ytmSelectors';

export class StatsTracker {
  private intervalId: number | null = null;
  private currentTrackSig = '';
  private currentTrackAccumulated = 0;
  private currentTrackCountedPlay = false;
  private ticksSincePersist = 0;
  private onPageHide: (() => void) | null = null;

  start(): void {
    this.intervalId = window.setInterval(() => {
      this.tick(5);
    }, 5000);

    this.onPageHide = () => {
      const store = useSuperMusicStore.getState();
      store.setStats(store.stats, true);
    };
    window.addEventListener('pagehide', this.onPageHide);
  }

  destroy(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.onPageHide) {
      window.removeEventListener('pagehide', this.onPageHide);
    }
    const store = useSuperMusicStore.getState();
    store.setStats(store.stats, true);
  }

  private tick(deltaSec: number): void {
    const video = getVideoElement();
    if (!video || video.paused || video.ended) return;

    const store = useSuperMusicStore.getState();
    const { title, artist, artworkUrl, hiResArtworkUrl, videoId } =
      store.nowPlaying;
    if (!title || title === 'Ready for Music') return;

    const sig = `${title.toLowerCase()}::${artist.toLowerCase()}`;
    if (sig !== this.currentTrackSig) {
      this.currentTrackSig = sig;
      this.currentTrackAccumulated = 0;
      this.currentTrackCountedPlay = false;
    }

    this.currentTrackAccumulated += deltaSec;
    const shouldIncrementPlay =
      !this.currentTrackCountedPlay && this.currentTrackAccumulated >= 15;
    if (shouldIncrementPlay) {
      this.currentTrackCountedPlay = true;
    }

    const updated = recordListeningDelta(
      store.stats,
      {
        title,
        artist,
        artworkUrl: hiResArtworkUrl || artworkUrl,
        videoId,
      },
      deltaSec,
      shouldIncrementPlay
    );

    this.ticksSincePersist += 1;
    const persist = shouldIncrementPlay || this.ticksSincePersist >= 3;
    if (persist) {
      this.ticksSincePersist = 0;
    }
    store.setStats(updated, persist);
  }
}
