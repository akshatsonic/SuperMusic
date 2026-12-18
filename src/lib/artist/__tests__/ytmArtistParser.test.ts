import { describe, expect, it } from 'vitest';
import {
  extractAllArtistsFromNext,
  extractArtistBrowseIdFromNext,
  parseAlbumDetailResponse,
  parseArtistProfileResponse,
  splitArtistNames,
} from '../ytmArtistParser';

describe('ytmArtistParser', () => {
  it('extracts artist UC browseId from the selected item in /next response', () => {
    const nextRes = {
      contents: {
        singleColumnMusicWatchNextResultsRenderer: {
          tabbedRenderer: {
            watchNextTabbedResultsRenderer: {
              tabs: [
                {
                  tabRenderer: {
                    content: {
                      musicQueueRenderer: {
                        content: {
                          playlistPanelRenderer: {
                            contents: [
                              {
                                playlistPanelVideoRenderer: {
                                  selected: false,
                                  longBylineText: {
                                    runs: [
                                      {
                                        text: 'Other Artist',
                                        navigationEndpoint: {
                                          browseEndpoint: {
                                            browseId: 'UCwrongArtist123456',
                                          },
                                        },
                                      },
                                    ],
                                  },
                                },
                              },
                              {
                                playlistPanelVideoRenderer: {
                                  selected: true,
                                  longBylineText: {
                                    runs: [
                                      {
                                        text: 'The Weeknd',
                                        navigationEndpoint: {
                                          browseEndpoint: {
                                            browseId: 'UC0WP5P-ufpRfjbNrmOWwLBQ',
                                          },
                                        },
                                      },
                                    ],
                                  },
                                },
                              },
                            ],
                          },
                        },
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

    expect(extractArtistBrowseIdFromNext(nextRes)).toBe(
      'UC0WP5P-ufpRfjbNrmOWwLBQ'
    );
  });

  it('parses artist header and sorts latest albums/singles while skipping non-release shelves', () => {
    const browseRes = {
      header: {
        musicImmersiveHeaderRenderer: {
          title: { runs: [{ text: 'The Weeknd' }] },
          description: { runs: [{ text: 'Canadian singer and producer.' }] },
          monthlyListenerCount: { runs: [{ text: '112M monthly audience' }] },
          thumbnail: {
            musicThumbnailRenderer: {
              thumbnail: {
                thumbnails: [
                  { url: 'https://lh3.googleusercontent.com/small.jpg' },
                  { url: 'https://lh3.googleusercontent.com/large.jpg' },
                ],
              },
            },
          },
        },
      },
      contents: {
        singleColumnBrowseResultsRenderer: {
          tabs: [
            {
              tabRenderer: {
                content: {
                  sectionListRenderer: {
                    contents: [
                      {
                        musicShelfRenderer: {
                          title: { runs: [{ text: 'Songs' }] },
                          contents: [
                            {
                              musicResponsiveListItemRenderer: {
                                flexColumns: [
                                  {
                                    musicResponsiveListItemFlexColumnRenderer: {
                                      text: {
                                        runs: [
                                          {
                                            text: 'Blinding Lights',
                                            navigationEndpoint: {
                                              watchEndpoint: {
                                                videoId: 'fHI8X4OXluQ',
                                              },
                                            },
                                          },
                                        ],
                                      },
                                    },
                                  },
                                  {
                                    musicResponsiveListItemFlexColumnRenderer: {
                                      text: { runs: [{ text: '4.2B plays' }] },
                                    },
                                  },
                                ],
                                thumbnail: {
                                  musicThumbnailRenderer: {
                                    thumbnail: {
                                      thumbnails: [
                                        { url: 'https://img/blinding.jpg' },
                                      ],
                                    },
                                  },
                                },
                              },
                            },
                          ],
                        },
                      },
                      {
                        musicCarouselShelfRenderer: {
                          header: {
                            musicCarouselShelfBasicHeaderRenderer: {
                              title: { runs: [{ text: 'Albums' }] },
                            },
                          },
                          contents: [
                            {
                              musicTwoRowItemRenderer: {
                                title: { runs: [{ text: 'After Hours' }] },
                                subtitle: {
                                  runs: [{ text: 'Album • 2020' }],
                                },
                                thumbnailRenderer: {
                                  musicThumbnailRenderer: {
                                    thumbnail: {
                                      thumbnails: [
                                        { url: 'https://img/afterhours.jpg' },
                                      ],
                                    },
                                  },
                                },
                                navigationEndpoint: {
                                  browseEndpoint: {
                                    browseId: 'MPREb_afterhours',
                                  },
                                },
                              },
                            },
                            {
                              musicTwoRowItemRenderer: {
                                title: { runs: [{ text: 'Hurry Up Tomorrow' }] },
                                subtitle: {
                                  runs: [{ text: 'Album • 2025' }],
                                },
                                thumbnailRenderer: {
                                  musicThumbnailRenderer: {
                                    thumbnail: {
                                      thumbnails: [
                                        { url: 'https://img/hut.jpg' },
                                      ],
                                    },
                                  },
                                },
                                navigationEndpoint: {
                                  browseEndpoint: {
                                    browseId: 'MPREb_hut2025',
                                  },
                                },
                                thumbnailOverlay: {
                                  musicItemThumbnailOverlayRenderer: {
                                    content: {
                                      musicPlayButtonRenderer: {
                                        playNavigationEndpoint: {
                                          watchPlaylistEndpoint: {
                                            playlistId: 'OLAK5uy_hut',
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                          ],
                        },
                      },
                      {
                        musicCarouselShelfRenderer: {
                          header: {
                            musicCarouselShelfBasicHeaderRenderer: {
                              title: {
                                runs: [{ text: 'Fans might also like' }],
                              },
                            },
                          },
                          contents: [
                            {
                              musicTwoRowItemRenderer: {
                                title: { runs: [{ text: 'Unrelated Artist' }] },
                                subtitle: { runs: [{ text: '10M subscribers' }] },
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    };

    const profile = parseArtistProfileResponse(
      browseRes,
      'UC0WP5P-ufpRfjbNrmOWwLBQ'
    );
    expect(profile).not.toBeNull();
    expect(profile?.name).toBe('The Weeknd');
    expect(profile?.subscribers).toBe('112M monthly audience');
    expect(profile?.avatarUrl).toBe('https://lh3.googleusercontent.com/large.jpg');
    expect(profile?.releases).toHaveLength(2);
    // Sorted newest first
    expect(profile?.releases[0]?.title).toBe('Hurry Up Tomorrow');
    expect(profile?.releases[0]?.playlistId).toBe('OLAK5uy_hut');
    expect(profile?.releases[1]?.title).toBe('After Hours');
    expect(profile?.topSongs).toHaveLength(1);
    expect(profile?.topSongs[0]?.title).toBe('Blinding Lights');
    expect(profile?.topSongs[0]?.videoId).toBe('fHI8X4OXluQ');
    expect(profile?.relatedArtists).toHaveLength(1);
    expect(profile?.relatedArtists[0]?.name).toBe('Unrelated Artist');
  });

  it('parses album detail tracklist with playable videoIds and playlistId', () => {
    const albumRes = {
      contents: {
        twoColumnBrowseResultsRenderer: {
          tabs: [
            {
              tabRenderer: {
                content: {
                  sectionListRenderer: {
                    contents: [
                      {
                        musicResponsiveHeaderRenderer: {
                          title: { runs: [{ text: 'Hurry Up Tomorrow' }] },
                          subtitle: { runs: [{ text: 'Album • 2025' }] },
                          secondSubtitle: { runs: [{ text: '2 songs • 8 minutes' }] },
                          thumbnail: {
                            musicThumbnailRenderer: {
                              thumbnail: {
                                thumbnails: [{ url: 'https://img/hut.jpg' }],
                              },
                            },
                          },
                          buttons: [
                            {
                              musicPlayButtonRenderer: {
                                playNavigationEndpoint: {
                                  watchPlaylistEndpoint: {
                                    playlistId: 'OLAK5uy_hut',
                                  },
                                },
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
          secondaryContents: {
            sectionListRenderer: {
              contents: [
                {
                  musicShelfRenderer: {
                    contents: [
                      {
                        musicResponsiveListItemRenderer: {
                          flexColumns: [
                            {
                              musicResponsiveListItemFlexColumnRenderer: {
                                text: {
                                  runs: [
                                    {
                                      text: 'Wake Me Up',
                                      navigationEndpoint: {
                                        watchEndpoint: {
                                          videoId: 'abc12345678',
                                          playlistId: 'OLAK5uy_hut',
                                        },
                                      },
                                    },
                                  ],
                                },
                              },
                            },
                          ],
                          fixedColumns: [
                            {
                              musicResponsiveListItemFixedColumnRenderer: {
                                text: { runs: [{ text: '4:05' }] },
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
      },
    };

    const album = parseAlbumDetailResponse(albumRes, 'MPREb_hut2025');
    expect(album).not.toBeNull();
    expect(album?.title).toBe('Hurry Up Tomorrow');
    expect(album?.playlistId).toBe('OLAK5uy_hut');
    expect(album?.tracks).toHaveLength(1);
    expect(album?.tracks[0]?.title).toBe('Wake Me Up');
    expect(album?.tracks[0]?.videoId).toBe('abc12345678');
    expect(album?.tracks[0]?.duration).toBe('4:05');
  });

  it('extracts multiple artists from collab /next runs and raw artist strings', () => {
    const nextRes = {
      contents: {
        playlistPanelVideoRenderer: {
          selected: true,
          longBylineText: {
            runs: [
              {
                text: 'The Weeknd',
                navigationEndpoint: {
                  browseEndpoint: { browseId: 'UC0WP5P-ufpRfjbNrmOWwLBQ' },
                },
              },
              { text: ' & ' },
              {
                text: 'Playboi Carti',
                navigationEndpoint: {
                  browseEndpoint: { browseId: 'UC652oRUvX1onwrrZ8ADJRPw' },
                },
              },
            ],
          },
        },
      },
    };

    const artists = extractAllArtistsFromNext(nextRes);
    expect(artists).toEqual([
      { name: 'The Weeknd', browseId: 'UC0WP5P-ufpRfjbNrmOWwLBQ' },
      { name: 'Playboi Carti', browseId: 'UC652oRUvX1onwrrZ8ADJRPw' },
    ]);

    expect(
      splitArtistNames('MoBlack, Salif Keïta & Benja (NL) feat. Franc Fala')
    ).toEqual(['MoBlack', 'Salif Keïta', 'Benja (NL)', 'Franc Fala']);
  });
});
