import { describe, expect, it } from 'vitest';
import {
  hasPendingUpdate,
  isNewerVersion,
  parseVersionParts,
  sanitizeReleaseUrl,
} from '../versionCheck';

describe('versionCheck', () => {
  it('parses v-prefixed and pre-release versions cleanly', () => {
    expect(parseVersionParts('v2.3.1')).toEqual([2, 3, 1]);
    expect(parseVersionParts('2.4.0-beta.1')).toEqual([2, 4, 0]);
  });

  it('compares semantic versions accurately', () => {
    expect(isNewerVersion('v2.3.1', '2.3.0')).toBe(true);
    expect(isNewerVersion('2.4.0', '2.3.9')).toBe(true);
    expect(isNewerVersion('v2.3.0', '2.3.0')).toBe(false);
    expect(isNewerVersion('2.2.9', '2.3.0')).toBe(false);
  });

  it('sanitizes release URLs to the official SuperMusic repository', () => {
    expect(
      sanitizeReleaseUrl('https://github.com/madireis/SuperMusic/releases/tag/v2.3.1')
    ).toBe('https://github.com/madireis/SuperMusic/releases/tag/v2.3.1');
    expect(sanitizeReleaseUrl('https://evil.example.com/payload')).toBe(
      'https://github.com/madireis/SuperMusic/releases/latest'
    );
  });

  it('reports pending updates only when remote > current', () => {
    expect(
      hasPendingUpdate({
        latestVersion: '2.3.1',
        currentVersion: '2.3.0',
        url: 'https://github.com/madireis/SuperMusic/releases/latest',
        checkedAt: 1,
      })
    ).toBe(true);
    expect(
      hasPendingUpdate({
        latestVersion: '2.3.0',
        currentVersion: '2.3.0',
        url: 'https://github.com/madireis/SuperMusic/releases/latest',
        checkedAt: 1,
      })
    ).toBe(false);
  });
});
