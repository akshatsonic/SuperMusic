import { describe, expect, it } from 'vitest';
import {
  cleanTrackTitle,
  computeTargetLyricScrollTop,
  findActiveLyricIndex,
  makeLyricsTrackKey,
  parseLrc,
  parsePlainLyrics,
  stepCriticallyDampedSpring,
} from '../lrcParser';

describe('lrcParser', () => {
  it('cleans YouTube video suffixes from track titles', () => {
    expect(cleanTrackTitle('Blinding Lights (Official Audio)')).toBe(
      'Blinding Lights'
    );
    expect(cleanTrackTitle('Starboy [Official Music Video] (4K)')).toBe(
      'Starboy'
    );
    expect(cleanTrackTitle('Midnight City - Official Video')).toBe(
      'Midnight City'
    );
  });

  it('builds normalized track keys and ignores empty/placeholder titles', () => {
    expect(makeLyricsTrackKey('Blinding Lights (Official Audio)', ' The Weeknd ')).toBe(
      'blinding lights::the weeknd'
    );
    expect(makeLyricsTrackKey('Ready for music', 'YouTube Music')).toBe('');
    expect(makeLyricsTrackKey('   ', 'Artist')).toBe('');
  });

  it('parses synced LRC including multi-timestamp lines and sorts ascending', () => {
    const lrc = `
      [ar:Artist]
      [ti:Song]
      [00:20.50]Second line
      [00:05.00][00:40.250]Chorus hook
      [00:10.00]
    `;
    const parsed = parseLrc(lrc);
    expect(parsed).toEqual([
      { timeSec: 5, text: 'Chorus hook' },
      { timeSec: 20.5, text: 'Second line' },
      { timeSec: 40.25, text: 'Chorus hook' },
    ]);
  });

  it('parses plain lyrics cleanly without empty lines', () => {
    expect(parsePlainLyrics('Line one\n\n  Line two  \n')).toEqual([
      { timeSec: null, text: 'Line one' },
      { timeSec: null, text: 'Line two' },
    ]);
  });

  it('binary-searches active lyric index accurately', () => {
    const lines = [
      { timeSec: 4, text: 'One' },
      { timeSec: 10, text: 'Two' },
      { timeSec: 18, text: 'Three' },
    ];
    expect(findActiveLyricIndex(lines, 1.0, 0)).toBe(-1);
    expect(findActiveLyricIndex(lines, 4.0, 0)).toBe(0);
    expect(findActiveLyricIndex(lines, 9.9, 0.15)).toBe(1);
    expect(findActiveLyricIndex(lines, 25.0, 0)).toBe(2);
  });

  it('computes clamped lyric scroll targets around the anchor ratio', () => {
    // Near top -> clamps to 0
    expect(computeTargetLyricScrollTop(50, 40, 500, 2000, 0.4)).toBe(0);
    // Middle -> line center (800 + 25 = 825) minus 40% of 500 (200) = 625
    expect(computeTargetLyricScrollTop(800, 50, 500, 2000, 0.4)).toBe(625);
    // Near bottom -> clamps to scrollHeight - containerHeight (1500)
    expect(computeTargetLyricScrollTop(1900, 50, 500, 2000, 0.4)).toBe(1500);
    // No overflow -> returns 0
    expect(computeTargetLyricScrollTop(200, 40, 500, 450, 0.4)).toBe(0);
  });

  it('critically damped spring glides smoothly without overshoot and settles cleanly', () => {
    // Moving downward from 0 to 600
    let pos = 0;
    let vel = 0;
    let maxPos = 0;
    let settled = false;

    for (let i = 0; i < 120; i++) {
      const step = stepCriticallyDampedSpring(pos, vel, 600, 1 / 60, 52);
      pos = step.position;
      vel = step.velocity;
      settled = step.settled;
      if (pos > maxPos) maxPos = pos;
      expect(pos).toBeGreaterThanOrEqual(0);
      if (settled) break;
    }

    expect(settled).toBe(true);
    expect(pos).toBe(600);
    expect(maxPos).toBeLessThanOrEqual(600.01);

    // Preserves momentum on mid-flight retarget & returns smoothly to 0
    const mid = stepCriticallyDampedSpring(150, 300, 400, 0.25, 52); // dt clamped to 0.05
    expect(mid.position).toBeGreaterThan(150);
    expect(mid.position).toBeLessThan(400);

    let backPos = 800;
    let backVel = 0;
    let backSettled = false;
    for (let i = 0; i < 120; i++) {
      const step = stepCriticallyDampedSpring(backPos, backVel, 0, 1 / 60, 52);
      backPos = step.position;
      backVel = step.velocity;
      backSettled = step.settled;
      expect(backPos).toBeGreaterThanOrEqual(-0.01);
      if (backSettled) break;
    }

    expect(backSettled).toBe(true);
    expect(backPos).toBe(0);
  });
});
