import { describe, expect, it, vi, afterEach } from 'vitest';
import { detectHostOs, supportsDocumentPip } from '../platform';

describe('platform helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('detects Windows, macOS, and Linux from navigator userAgent cleanly', () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      platform: 'MacIntel',
    });
    expect(detectHostOs()).toBe('macos');

    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/130.0',
      platform: 'Linux x86_64',
    });
    expect(detectHostOs()).toBe('linux');

    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform: 'Win32',
    });
    expect(detectHostOs()).toBe('windows');
  });

  it('reports Document Picture-in-Picture availability safely', () => {
    expect(supportsDocumentPip()).toBe(false);
  });
});
