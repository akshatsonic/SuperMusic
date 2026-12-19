import { describe, expect, it } from 'vitest';
import {
  isRtlLyricText,
  parseLrcRedSongJson,
  pickBestLrcRedHit,
} from '../lrcRedParser';

describe('lrcRedParser', () => {
  it('picks matching hit by title, artist, and duration tolerance', () => {
    const hits = [
      {
        isrc: 'USUG12004507',
        title: 'Blinding Lights (Remix)',
        artist: 'The Weeknd, ROSALÍA',
        duration: 216.1,
        score: 6.1,
      },
      {
        isrc: 'USUG11904206',
        title: 'Blinding Lights',
        artist: 'The Weeknd',
        duration: 200.05,
        score: 5.4,
      },
    ];

    const hit = pickBestLrcRedHit(hits, 'Blinding Lights (Official Audio)', 'The Weeknd - Topic', 200);
    expect(hit?.isrc).toBe('USUG11904206');
  });

  it('rejects hits with wrong duration or artist mismatch', () => {
    const hits = [
      {
        isrc: 'USUG11904206',
        title: 'Blinding Lights',
        artist: 'Cover Band',
        duration: 200,
      },
      {
        isrc: 'USUG11904999',
        title: 'Blinding Lights',
        artist: 'The Weeknd',
        duration: 260,
      },
    ];

    expect(pickBestLrcRedHit(hits, 'Blinding Lights', 'The Weeknd', 200)).toBeNull();
  });

  it('parses word-synced song.json including multi-syllable joinNext flags', () => {
    const result = parseLrcRedSongJson({
      lyrics: {
        sync: 'word',
        lines: [
          {
            begin: 30.189,
            end: 32.529,
            text: "I've been long enough",
            words: [
              [{ begin: 30.189, end: 30.396, text: "I've" }],
              [{ begin: 30.396, end: 30.642, text: 'been' }],
              [{ begin: 31.498, end: 31.839, text: 'long' }],
              [
                { begin: 31.839, end: 31.996, text: 'e' },
                { begin: 31.996, end: 32.529, text: 'nough' },
              ],
            ],
          },
        ],
      },
    });

    expect(result?.wordSynced).toBe(true);
    expect(result?.lines).toHaveLength(1);
    expect(result?.lines[0]?.words).toEqual([
      { timeSec: 30.189, endSec: 30.396, text: "I've" },
      { timeSec: 30.396, endSec: 30.642, text: 'been' },
      { timeSec: 31.498, endSec: 31.839, text: 'long' },
      { timeSec: 31.839, endSec: 31.996, text: 'e', joinNext: true },
      { timeSec: 31.996, endSec: 32.529, text: 'nough' },
    ]);
  });

  it('falls back cleanly to line-synced parsing when sync !== word', () => {
    const result = parseLrcRedSongJson({
      lyrics: {
        sync: 'line',
        lines: [{ begin: 5.5, end: 9.2, text: 'First line' }],
      },
    });

    expect(result?.wordSynced).toBe(false);
    expect(result?.lines).toEqual([
      { timeSec: 5.5, endSec: 9.2, text: 'First line' },
    ]);
  });

  it('detects RTL scripts for Arabic/Hebrew word animation direction', () => {
    expect(isRtlLyricText('على بالي')).toBe(true);
    expect(isRtlLyricText('Blinding Lights')).toBe(false);
  });
});
