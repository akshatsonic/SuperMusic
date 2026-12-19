import { shouldScrobbleTrack } from '../../lib/scrobble/lastfm';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import type { LastFmResponse } from '../../shared/types';
import { getVideoElement, isAdPlaying } from '../dom/ytmSelectors';

/**
 * Automatically sends Last.fm `track.updateNowPlaying` and `track.scrobble`
 * events whenever a track crosses the official Last.fm play threshold.
 */
export class LastFmScrobbler {
  private pollId: number | null = null;
  private currentTrackSig = '';
  private startedAtEpochSec = 0;
  private accumulatedSec = 0;
  private sentNowPlaying = false;
  private scrobbled = false;

  start(): void {
    this.pollId = window.setInterval(() => {
      this.tick(3);
    }, 3000);
  }

  destroy(): void {
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
      this.pollId = null;
    }
  }

  private tick(deltaSec: number): void {
    const store = useSuperMusicStore.getState();
    const { lastfm } = store.settings.utilities;
    if (
      !lastfm.enabled ||
      !lastfm.apiKey ||
      !lastfm.apiSecret ||
      !lastfm.sessionKey
    ) {
      return;
    }

    const video = getVideoElement();
    if (!video || video.paused || video.ended || isAdPlaying()) return;

    const { title, artist, album, duration } = store.nowPlaying;
    if (!title || title === 'Ready for Music') return;

    const cleanArtist = artist.replace(/\s*-\s*topic$/i, '').trim() || 'Unknown';
    const sig = `${title.toLowerCase()}::${cleanArtist.toLowerCase()}`;

    if (sig !== this.currentTrackSig) {
      this.currentTrackSig = sig;
      this.startedAtEpochSec = Math.floor(Date.now() / 1000);
      this.accumulatedSec = 0;
      this.sentNowPlaying = false;
      this.scrobbled = false;
    }

    this.accumulatedSec += deltaSec;

    if (!this.sentNowPlaying && this.accumulatedSec >= 3) {
      this.sentNowPlaying = true;
      const params: Record<string, string> = {
        method: 'track.updateNowPlaying',
        api_key: lastfm.apiKey,
        sk: lastfm.sessionKey,
        track: title,
        artist: cleanArtist,
      };
      if (album) params.album = album;
      if (Number.isFinite(duration) && duration > 0) {
        params.duration = String(Math.round(duration));
      }
      void sendRuntimeMessage<LastFmResponse>({
        type: 'LASTFM_REQUEST',
        params,
        apiSecret: lastfm.apiSecret,
      });
    }

    if (
      !this.scrobbled &&
      shouldScrobbleTrack(this.accumulatedSec, duration || video.duration || 0)
    ) {
      this.scrobbled = true;
      const params: Record<string, string> = {
        method: 'track.scrobble',
        api_key: lastfm.apiKey,
        sk: lastfm.sessionKey,
        track: title,
        artist: cleanArtist,
        timestamp: String(this.startedAtEpochSec),
      };
      if (album) params.album = album;
      if (Number.isFinite(duration) && duration > 0) {
        params.duration = String(Math.round(duration));
      }
      void sendRuntimeMessage<LastFmResponse>({
        type: 'LASTFM_REQUEST',
        params,
        apiSecret: lastfm.apiSecret,
      });
    }
  }
}
