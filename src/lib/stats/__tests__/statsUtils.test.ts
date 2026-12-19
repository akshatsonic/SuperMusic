import { describe, expect, it } from 'vitest';
import { DEFAULT_STATS } from '../../../shared/defaults';
import {
  formatListeningDuration,
  getLastNDaysSeries,
  getTodayKey,
  getTopArtists,
  getTopTracks,
  getTrackStatForTrack,
  recordListeningDelta,
  searchHistoryEntries,
} from '../statsUtils';

describe('statsUtils', () => {
  it('records listening time, plays, history entries, and daily totals accurately', () => {
    const now = new Date(2026, 11, 18, 12, 0, 0).getTime();
    let stats = structuredClone(DEFAULT_STATS);

    stats = recordListeningDelta(
      stats,
      {
        title: 'Song A',
        artist: 'Artist 1',
        artworkUrl: 'https://a/1.jpg',
        videoId: 'vidA',
      },
      15,
      true,
      now
    );
    stats = recordListeningDelta(
      stats,
      {
        title: 'Song B',
        artist: 'Artist 2',
        artworkUrl: 'https://a/2.jpg',
        videoId: 'vidB',
      },
      45,
      true,
      now + 1000
    );

    expect(stats.totalSeconds).toBe(60);
    expect(stats.totalPlays).toBe(2);
    expect(stats.dailySeconds[getTodayKey(new Date(now))]).toBe(60);
    expect(getTopTracks(stats, 2)[0]?.title).toBe('Song B');
    expect(getTopArtists(stats, 2)[0]?.artist).toBe('Artist 2');
    expect(getTrackStatForTrack(stats, 'Song A', 'Artist 1')?.plays).toBe(1);
    expect(searchHistoryEntries(stats, 'song 1')[0]?.videoId).toBe('vidA');
    expect(getLastNDaysSeries(stats, 7, now + 1000)).toHaveLength(7);
  });

  it('formats durations cleanly across seconds, minutes, and hours', () => {
    expect(formatListeningDuration(42)).toBe('42s');
    expect(formatListeningDuration(185)).toBe('3m');
    expect(formatListeningDuration(3720)).toBe('1h 2m');
  });
});
