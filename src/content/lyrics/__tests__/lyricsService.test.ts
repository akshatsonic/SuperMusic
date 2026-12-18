import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_NOW_PLAYING } from '../../../shared/defaults';
import { useSuperMusicStore } from '../../../shared/store';

vi.mock('../../../shared/store', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../shared/store')>();
  return {
    ...actual,
    sendRuntimeMessage: vi.fn(),
  };
});

vi.mock('../../dom/ytmSelectors', () => ({
  getVideoIdFromPage: vi.fn(() => 'vid_12345678'),
}));

vi.mock('../ytmNativeLyrics', () => ({
  fetchYtmLyricsByVideoId: vi.fn(),
  scrapeStrictYtmLyricsDom: vi.fn(() => null),
}));

import { sendRuntimeMessage } from '../../../shared/store';
import { LyricsService } from '../LyricsService';
import { fetchYtmLyricsByVideoId } from '../ytmNativeLyrics';

describe('LyricsService', () => {
  let service: LyricsService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    useSuperMusicStore.setState({
      nowPlaying: { ...DEFAULT_NOW_PLAYING },
      lyrics: null,
      lyricsLoading: false,
      lyricsRetryNonce: 0,
    });
    service = new LyricsService();
  });

  afterEach(() => {
    service.destroy();
    vi.useRealTimers();
  });

  it('always clears lyricsLoading even when LRCLIB fails and YTM lyrics succeed in parallel', async () => {
    vi.mocked(sendRuntimeMessage).mockRejectedValueOnce(new Error('SW dead'));
    vi.mocked(fetchYtmLyricsByVideoId).mockResolvedValueOnce({
      status: 'found',
      synced: true,
      lines: [{ timeSec: 1.5, text: 'Fallback line from YTM' }],
    });

    service.start();
    useSuperMusicStore.getState().setNowPlaying({
      title: 'Moon River',
      artist: 'Frank Sinatra - Topic',
      videoId: 'vid_12345678',
    });

    expect(useSuperMusicStore.getState().lyricsLoading).toBe(true);

    await vi.advanceTimersByTimeAsync(400);

    const state = useSuperMusicStore.getState();
    expect(state.lyricsLoading).toBe(false);
    expect(state.lyrics?.source).toBe('ytm');
    expect(state.lyrics?.synced).toBe(true);
    expect(state.lyrics?.lines[0]?.text).toBe('Fallback line from YTM');
  });

  it('sets source="none" and clears lyricsLoading when both sources return no lyrics or fail', async () => {
    vi.mocked(sendRuntimeMessage).mockResolvedValueOnce({
      ok: false,
      error: 'Timeout',
    });
    vi.mocked(fetchYtmLyricsByVideoId).mockResolvedValueOnce({
      status: 'unavailable',
    });

    service.start();
    useSuperMusicStore.getState().setNowPlaying({
      title: 'Instrumental Track',
      artist: 'Some Artist',
      videoId: 'vid_99999999',
    });

    await vi.advanceTimersByTimeAsync(400);

    const state = useSuperMusicStore.getState();
    expect(state.lyricsLoading).toBe(false);
    expect(state.lyrics?.source).toBe('none');
    expect(state.lyrics?.lines).toEqual([]);
  });

  it('supports manual retry after failure via requestLyricsRetry', async () => {
    vi.mocked(sendRuntimeMessage)
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce({
        ok: true,
        syncedLyrics: '[00:05.00] Hello world',
        plainLyrics: null,
      });
    vi.mocked(fetchYtmLyricsByVideoId).mockResolvedValue({
      status: 'unavailable',
    });

    service.start();
    useSuperMusicStore.getState().setNowPlaying({
      title: 'Test Song',
      artist: 'Tester',
      videoId: 'vid_12345678',
    });

    await vi.advanceTimersByTimeAsync(400);
    expect(useSuperMusicStore.getState().lyrics?.source).toBe('none');
    expect(useSuperMusicStore.getState().lyricsLoading).toBe(false);

    useSuperMusicStore.getState().requestLyricsRetry();
    expect(useSuperMusicStore.getState().lyricsLoading).toBe(true);

    await vi.advanceTimersByTimeAsync(120);
    const state = useSuperMusicStore.getState();
    expect(state.lyricsLoading).toBe(false);
    expect(state.lyrics?.source).toBe('lrclib');
    expect(state.lyrics?.synced).toBe(true);
    expect(state.lyrics?.lines[0]?.text).toBe('Hello world');
  });
});
