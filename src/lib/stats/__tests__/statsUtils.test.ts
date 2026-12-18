import { describe, expect, it } from 'vitest';
import { DEFAULT_STATS } from '../../../shared/defaults';
import {
  formatListeningDuration,
  getTodayKey,
  getTopArtists,
  getTopTracks,
  recordListeningDelta,
} from '../statsUtils';

describe('statsUtils', () => {
  it('records listening time, plays, and daily totals accurately', () => {
    const now = new Date(2026, 11, 18, 12, 0, 0).getTime();
    let stats = structuredClone(DEFAULT_STATS);

    stats = recordListeningDelta(
      stats,
      { title: 'Song A', artist: 'Artist 1', artworkUrl: 'https://a/1.jpg' },
      15,
      true,
      now
    );
    stats = recordListeningDelta(
      stats,
      { title: 'Song B', artist: 'Artist 2', artworkUrl: 'https://a/2.jpg' },
      45,
      true,
      now
    );

    expect(stats.totalSeconds).toBe(60);
    expect(stats.totalPlays).toBe(2);
    expect(stats.dailySeconds[getTodayKey(new Date(now))]).toBe(60);
    expect(getTopTracks(stats, 2)[0]?.title).toBe('Song B');
    expect(getTopArtists(stats, 2)[0]?.artist).toBe('Artist 2');
  });

  it('formats durations cleanly across seconds, minutes, and hours', () => {
    expect(formatListeningDuration(42)).toBe('42s');
    expect(formatListeningDuration(185)).toBe('3m');
    expect(formatListeningDuration(3720)).toBe('1h 2m');
  });
});
