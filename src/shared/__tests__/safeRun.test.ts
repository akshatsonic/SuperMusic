import { describe, expect, it, vi } from 'vitest';
import { YTM_SELECTORS } from '../../content/dom/ytmSelectors';
import { safeCall, safeDestroyModules, safeStartModules } from '../safeRun';

describe('safeRun error isolation', () => {
  it('catches errors and returns undefined from safeCall', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = safeCall('PlaylistTools', 'sync', () => {
      throw new Error('DOM changed');
    });
    expect(res).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('continues starting healthy modules even if one crashes', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const started: string[] = [];

    safeStartModules([
      ['ThemeManager', { start: () => started.push('theme'), destroy: () => {} }],
      [
        'PlaylistTools',
        {
          start: () => {
            throw new Error('broken selector');
          },
          destroy: () => {},
        },
      ],
      ['LyricsService', { start: () => started.push('lyrics'), destroy: () => {} }],
    ]);

    expect(started).toEqual(['theme', 'lyrics']);
    warn.mockRestore();
  });

  it('destroys modules in reverse order despite errors', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const destroyed: string[] = [];

    safeDestroyModules([
      ['First', { start: () => {}, destroy: () => destroyed.push('first') }],
      [
        'Crashing',
        {
          start: () => {},
          destroy: () => {
            throw new Error('teardown error');
          },
        },
      ],
      ['Last', { start: () => {}, destroy: () => destroyed.push('last') }],
    ]);

    expect(destroyed).toEqual(['last', 'first']);
    warn.mockRestore();
  });
});

describe('YTM_SELECTORS registry', () => {
  it('defines non-empty selectors for all centralized targets', () => {
    for (const [key, val] of Object.entries(YTM_SELECTORS)) {
      if (Array.isArray(val)) {
        expect(val.length, key).toBeGreaterThan(0);
        for (const item of val) {
          expect(item.trim().length, `${key} item`).toBeGreaterThan(0);
        }
      } else {
        expect(String(val).trim().length, key).toBeGreaterThan(0);
      }
    }
  });
});
