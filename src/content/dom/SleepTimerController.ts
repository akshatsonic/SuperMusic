import { useSuperMusicStore } from '../../shared/store';
import { getPlaybackTiming, getVideoElement } from './ytmSelectors';

export class SleepTimerController {
  private intervalId: number | null = null;
  private unsubStore: (() => void) | null = null;
  private originalVolume: number | null = null;
  private lastTrackSignature = '';

  start(): void {
    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.settings.utilities.sleepTimer !==
        prevState.settings.utilities.sleepTimer
      ) {
        this.syncTimerLoop();
      }

      const timer = state.settings.utilities.sleepTimer;
      const trackSig = `${state.nowPlaying.title}::${state.nowPlaying.artist}`;
      if (
        timer.active &&
        timer.mode === 'end-of-track' &&
        this.lastTrackSignature &&
        trackSig !== this.lastTrackSignature
      ) {
        this.triggerPauseAndReset();
      }
      this.lastTrackSignature = trackSig;
    });

    this.syncTimerLoop();
  }

  destroy(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.unsubStore?.();
  }

  private syncTimerLoop(): void {
    const timer = useSuperMusicStore.getState().settings.utilities.sleepTimer;
    if (!timer.active) {
      if (this.intervalId !== null) {
        window.clearInterval(this.intervalId);
        this.intervalId = null;
      }
      this.restoreVolumeIfNeeded();
      return;
    }

    if (this.intervalId !== null) return;

    this.intervalId = window.setInterval(() => {
      this.tick();
    }, 500);
  }

  private tick(): void {
    const store = useSuperMusicStore.getState();
    const timer = store.settings.utilities.sleepTimer;
    if (!timer.active) return;

    const video = getVideoElement();

    if (timer.mode === 'end-of-track') {
      if (video) {
        const { currentTime, duration } = getPlaybackTiming(video);
        if (duration > 1 && currentTime >= duration - 0.6) {
          this.triggerPauseAndReset();
        }
      }
      return;
    }

    if (!timer.endsAt) return;
    const remainingMs = timer.endsAt - Date.now();

    if (remainingMs <= 0) {
      this.triggerPauseAndReset();
      return;
    }

    // Smooth 10-second linear fade-out before pausing
    if (timer.fadeOut && remainingMs <= 10000 && video && !video.paused) {
      if (this.originalVolume === null) {
        this.originalVolume = video.volume;
      }
      const factor = Math.max(0.02, remainingMs / 10000);
      video.volume = Math.max(0, Math.min(1, this.originalVolume * factor));
    }
  }

  private triggerPauseAndReset(): void {
    const video = getVideoElement();
    if (video && !video.paused) {
      video.pause();
    }
    this.restoreVolumeIfNeeded();
    useSuperMusicStore.getState().setSleepTimer({
      active: false,
      endsAt: null,
    });
  }

  private restoreVolumeIfNeeded(): void {
    const video = getVideoElement();
    if (video && this.originalVolume !== null) {
      video.volume = this.originalVolume;
    }
    this.originalVolume = null;
  }
}
