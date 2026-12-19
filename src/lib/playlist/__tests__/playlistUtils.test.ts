import { describe, expect, it } from 'vitest';
import {
  createFolder,
  findDuplicateTracks,
  fisherYatesShuffle,
  matchesPlaylistQuery,
  parseDurationSeconds,
  sortPlaylistItems,
  togglePlaylistMembership,
  type PlaylistTrackDescriptor,
} from '../playlistUtils';

describe('playlistUtils', () => {
  const sample: PlaylistTrackDescriptor[] = [
    { origIndex: 0, title: 'Zebra Song', artist: 'Bob', durationSec: 210 },
    { origIndex: 1, title: 'Alpha Track', artist: 'Alice', durationSec: 125 },
    { origIndex: 2, title: 'alpha track', artist: 'alice ', durationSec: 125 },
    { origIndex: 3, title: 'Midnight Sun', artist: 'Cara', durationSec: 300 },
  ];

  it('parses mm:ss and hh:mm:ss durations cleanly', () => {
    expect(parseDurationSeconds('3:45')).toBe(225);
    expect(parseDurationSeconds('1:02:05')).toBe(3725);
    expect(parseDurationSeconds('invalid')).toBe(0);
    expect(parseDurationSeconds(null)).toBe(0);
  });

  it('matches multi-token search queries across title and artist', () => {
    expect(matchesPlaylistQuery(sample[0]!, 'zebra bob')).toBe(true);
    expect(matchesPlaylistQuery(sample[0]!, 'alice')).toBe(false);
    expect(matchesPlaylistQuery(sample[3]!, '')).toBe(true);
  });

  it('detects duplicate tracks case-insensitively', () => {
    const res = findDuplicateTracks(sample);
    expect(res.duplicateCount).toBe(1);
    expect(res.groupCount).toBe(1);
    expect(res.duplicateIndices.has(2)).toBe(true);
    expect(res.allCopyIndices.has(1)).toBe(true);
    expect(res.allCopyIndices.has(2)).toBe(true);
  });

  it('sorts playlist items across all supported modes and restores default', () => {
    const byTitle = sortPlaylistItems(sample, 'title-asc');
    expect(byTitle.map((x) => x.origIndex)).toEqual([1, 2, 3, 0]);

    const byDurDesc = sortPlaylistItems(sample, 'duration-desc');
    expect(byDurDesc[0]?.origIndex).toBe(3);

    const restored = sortPlaylistItems(byDurDesc, 'default');
    expect(restored.map((x) => x.origIndex)).toEqual([0, 1, 2, 3]);
  });

  it('performs unbiased Fisher-Yates shuffle keeping every element', () => {
    const nums = [1, 2, 3, 4, 5, 6];
    let seed = 0.42;
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const shuffled = fisherYatesShuffle(nums, rng);
    expect(shuffled).toHaveLength(nums.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(nums);
  });

  it('moves playlists exclusively between folders and toggles off cleanly', () => {
    const f1 = createFolder('Gym', 0);
    const f2 = createFolder('Chill', 1);
    let folders = [f1, f2];

    folders = togglePlaylistMembership(folders, f1.id, 'PL123');
    expect(folders[0]?.playlistIds).toEqual(['PL123']);
    expect(folders[1]?.playlistIds).toEqual([]);

    // Moving to f2 removes from f1 automatically
    folders = togglePlaylistMembership(folders, f2.id, 'PL123');
    expect(folders[0]?.playlistIds).toEqual([]);
    expect(folders[1]?.playlistIds).toEqual(['PL123']);

    // Clicking again removes it
    folders = togglePlaylistMembership(folders, f2.id, 'PL123');
    expect(folders[1]?.playlistIds).toEqual([]);
  });
});
