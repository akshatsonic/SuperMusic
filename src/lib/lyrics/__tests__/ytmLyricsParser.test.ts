import { describe, expect, it } from 'vitest';
import {
  extractLyricsBrowseIdFromNext,
  extractLyricsFromBrowseResponse,
  isLikelyNonLyricsShelf,
} from '../ytmLyricsParser';

describe('ytmLyricsParser', () => {
  it('extracts MPLYt lyrics browseId and ignores Related MPTRt tabs', () => {
    const nextRes = {
      contents: {
        singleColumnMusicWatchNextResultsRenderer: {
          tabbedRenderer: {
            watchNextTabbedResultsRenderer: {
              tabs: [
                {
                  tabRenderer: {
                    title: 'Up next',
                    selected: true,
                  },
                },
                {
                  tabRenderer: {
                    title: 'Lyrics',
                    endpoint: {
                      browseEndpoint: {
                        browseId: 'MPLYt_abc12345',
                      },
                    },
                  },
                },
                {
                  tabRenderer: {
                    title: 'Related',
                    endpoint: {
                      browseEndpoint: {
                        browseId: 'MPTRt_related999',
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      },
    };

    expect(extractLyricsBrowseIdFromNext(nextRes)).toBe('MPLYt_abc12345');
  });

  it('returns null when Lyrics tab is unselectable (track has no lyrics)', () => {
    const nextRes = {
      contents: {
        singleColumnMusicWatchNextResultsRenderer: {
          tabbedRenderer: {
            watchNextTabbedResultsRenderer: {
              tabs: [
                { tabRenderer: { title: 'Up next', selected: true } },
                { tabRenderer: { title: 'Lyrics', unselectable: true } },
                {
                  tabRenderer: {
                    title: 'Related',
                    endpoint: {
                      browseEndpoint: {
                        browseId: 'MPTRt_artist_bio',
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      },
    };

    expect(extractLyricsBrowseIdFromNext(nextRes)).toBeNull();
  });

  it('extracts plain YouTube Music lyrics from musicDescriptionShelfRenderer', () => {
    const browseRes = {
      contents: {
        sectionListRenderer: {
          contents: [
            {
              musicDescriptionShelfRenderer: {
                description: {
                  runs: [{ text: 'First line\nSecond line\n\nChorus line' }],
                },
                footer: {
                  runs: [{ text: 'Source: LyricFind' }],
                },
              },
            },
          ],
        },
      },
    };

    const parsed = extractLyricsFromBrowseResponse(browseRes);
    expect(parsed).not.toBeNull();
    expect(parsed?.synced).toBe(false);
    expect(parsed?.lines.map((l) => l.text)).toEqual([
      'First line',
      'Second line',
      'Chorus line',
    ]);
  });

  it('extracts timed (synced) YouTube Music lyrics when timedLyricsData is present', () => {
    const browseRes = {
      contents: {
        elementRenderer: {
          newElement: {
            type: {
              componentType: {
                model: {
                  timedLyricsModel: {
                    lyricsData: {
                      timedLyricsData: [
                        {
                          lyricLine: 'Line one',
                          cueRange: { startTimeMilliseconds: '12500' },
                        },
                        {
                          lyricLine: 'Line two',
                          cueRange: { startTimeMilliseconds: '16000' },
                        },
                      ],
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    const parsed = extractLyricsFromBrowseResponse(browseRes);
    expect(parsed?.synced).toBe(true);
    expect(parsed?.lines).toEqual([
      { timeSec: 12.5, text: 'Line one' },
      { timeSec: 16, text: 'Line two' },
    ]);
  });

  it('rejects artist biographies and lyrics-unavailable shelves', () => {
    expect(
      isLikelyNonLyricsShelf(
        'HUGEL is a multi-platinum French DJ and producer...',
        'About the artist',
        'Source: Wikipedia'
      )
    ).toBe(true);

    expect(isLikelyNonLyricsShelf('Lyrics not available', '', '')).toBe(true);

    const bioRes = {
      contents: {
        sectionListRenderer: {
          contents: [
            {
              musicDescriptionShelfRenderer: {
                header: { runs: [{ text: 'About the artist' }] },
                description: {
                  runs: [{ text: 'HUGEL is a multi-platinum French DJ...' }],
                },
                footer: { runs: [{ text: 'Wikipedia' }] },
              },
            },
          ],
        },
      },
    };
    expect(extractLyricsFromBrowseResponse(bioRes)).toBeNull();
  });
});
