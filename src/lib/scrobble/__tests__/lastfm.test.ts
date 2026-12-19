import { describe, expect, it } from 'vitest';
import { md5Hex, shouldScrobbleTrack, signLastFmParams } from '../lastfm';

describe('lastfm', () => {
  it('computes RFC 1321 MD5 digests accurately', () => {
    expect(md5Hex('')).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(md5Hex('abc')).toBe('900150983cd24fb0d6963f7d28e17f72');
  });

  it('signs Last.fm parameters alphabetically ignoring format/callback', () => {
    const sig = signLastFmParams(
      {
        method: 'track.updateNowPlaying',
        artist: 'Daft Punk',
        track: 'Instant Crush',
        api_key: 'KEY123',
        format: 'json',
      },
      'SECRET'
    );
    const expected = md5Hex(
      'api_keyKEY123artistDaft Punkmethodtrack.updateNowPlayingtrackInstant CrushSECRET'
    );
    expect(sig).toBe(expected);
  });

  it('applies Last.fm 50% or 240s scrobble threshold', () => {
    expect(shouldScrobbleTrack(10, 25)).toBe(false); // track <= 30s
    expect(shouldScrobbleTrack(89, 180)).toBe(false);
    expect(shouldScrobbleTrack(90, 180)).toBe(true);
    expect(shouldScrobbleTrack(240, 900)).toBe(true);
  });
});
