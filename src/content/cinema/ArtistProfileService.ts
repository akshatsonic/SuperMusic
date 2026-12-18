import {
  type AlbumDetailData,
  type ArtistProfileData,
  type TrackArtistCandidate,
  extractAllArtistsFromNext,
  extractArtistBrowseIdFromNext,
  extractArtistBrowseIdFromSearch,
  parseAlbumDetailResponse,
  parseArtistProfileResponse,
  splitArtistNames,
} from '../../lib/artist/ytmArtistParser';

interface InnertubeConfig {
  apiKey: string | null;
  clientVersion: string;
}

const DEFAULT_CLIENT_VERSION = '1.20250101.01.00';
const MAX_CACHED_ARTISTS = 40;
const MAX_CACHED_ALBUMS = 60;
let cachedConfig: InnertubeConfig | null = null;
const profileCache = new Map<string, ArtistProfileData>();
const albumCache = new Map<string, AlbumDetailData>();

function readInnertubeConfig(): InnertubeConfig {
  if (cachedConfig) return cachedConfig;
  let apiKey: string | null = null;
  let clientVersion = DEFAULT_CLIENT_VERSION;
  try {
    for (const script of Array.from(document.scripts)) {
      const text = script.textContent;
      if (!text || !text.includes('INNERTUBE')) continue;
      if (!apiKey) {
        const keyMatch = text.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/);
        if (keyMatch?.[1]) apiKey = keyMatch[1];
      }
      const verMatch = text.match(
        /"INNERTUBE_CLIENT_VERSION"\s*:\s*"([^"]+)"/
      );
      if (verMatch?.[1]) clientVersion = verMatch[1];
      if (apiKey && clientVersion !== DEFAULT_CLIENT_VERSION) break;
    }
  } catch {
    // Ignore script inspection errors
  }
  cachedConfig = { apiKey, clientVersion };
  return cachedConfig;
}

async function postInnertube(
  endpoint: 'next' | 'browse' | 'search',
  payload: Record<string, unknown>
): Promise<unknown> {
  const { apiKey, clientVersion } = readInnertubeConfig();
  const qs = apiKey
    ? `?key=${encodeURIComponent(apiKey)}&prettyPrint=false`
    : '?prettyPrint=false';
  const url = `${window.location.origin}/youtubei/v1/${endpoint}${qs}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB_REMIX',
            clientVersion,
          },
        },
        ...payload,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

function readArtistsFromDom(): TrackArtistCandidate[] {
  const links = document.querySelectorAll<HTMLAnchorElement>(
    'ytmusic-player-bar .byline a[href*="channel/UC"], ytmusic-player-bar .subtitle a[href*="channel/UC"]'
  );
  const seen = new Set<string>();
  const out: TrackArtistCandidate[] = [];
  for (const link of Array.from(links)) {
    const m = link.href.match(/channel\/(UC[a-zA-Z0-9_-]{10,})/);
    const browseId = m?.[1];
    const name = link.textContent?.trim() || '';
    if (browseId && name && !seen.has(browseId)) {
      seen.add(browseId);
      out.push({ name, browseId });
    }
  }
  return out;
}

function readArtistBrowseIdFromDom(): string | null {
  return readArtistsFromDom()[0]?.browseId ?? null;
}

/**
 * Resolves all artists credited on the current track (checking player bar DOM
 * channel links first, then `/youtubei/v1/next`, then splitting the artist string).
 */
export async function resolveTrackArtists(
  rawArtist: string,
  videoId: string | null
): Promise<TrackArtistCandidate[]> {
  const domArtists = readArtistsFromDom();
  if (domArtists.length > 0) {
    // Merge any extra credited names from rawArtist not already covered by DOM links
    const existingNames = new Set(domArtists.map((a) => a.name.toLowerCase()));
    const extra = splitArtistNames(rawArtist)
      .filter((n) => !existingNames.has(n.toLowerCase()))
      .map((name) => ({ name, browseId: null }));
    return [...domArtists, ...extra];
  }

  if (videoId) {
    try {
      const nextRes = await postInnertube('next', { videoId });
      const nextArtists = extractAllArtistsFromNext(nextRes);
      if (nextArtists.length > 0) {
        return nextArtists;
      }
    } catch {
      // Fall through to string splitting
    }
  }

  return splitArtistNames(rawArtist).map((name) => ({ name, browseId: null }));
}

export async function fetchArtistProfileForCandidate(
  candidate: TrackArtistCandidate
): Promise<ArtistProfileData | null> {
  if (candidate.browseId) {
    return fetchArtistProfileByBrowseId(candidate.browseId, candidate.name);
  }
  return fetchArtistProfileForTrack(candidate.name, null);
}

function primaryArtistName(rawArtist: string): string {
  return (
    rawArtist
      .split(/,|&|feat\.|ft\.| x |·|•/i)[0]
      ?.trim() || rawArtist.trim()
  );
}

export async function fetchArtistProfileForTrack(
  artistName: string,
  videoId: string | null
): Promise<ArtistProfileData | null> {
  const cleanArtist = primaryArtistName(artistName);
  const cacheKey = cleanArtist.toLowerCase();

  let browseId = readArtistBrowseIdFromDom();

  if (browseId && profileCache.has(browseId)) {
    return profileCache.get(browseId)!;
  }
  if (!browseId && cacheKey && profileCache.has(`name:${cacheKey}`)) {
    return profileCache.get(`name:${cacheKey}`)!;
  }

  try {
    if (!browseId && videoId) {
      const nextRes = await postInnertube('next', { videoId });
      browseId = extractArtistBrowseIdFromNext(nextRes);
    }

    if (!browseId && cleanArtist) {
      // Params restrict YouTube Music search strictly to Artists
      const searchRes = await postInnertube('search', {
        query: cleanArtist,
        params: 'EgWKAQIgAWoKEAkQBRAKEAMQBA%3D%3D',
      });
      browseId = extractArtistBrowseIdFromSearch(searchRes);
    }

    if (!browseId) return null;

    if (profileCache.has(browseId)) {
      return profileCache.get(browseId)!;
    }

    const browseRes = await postInnertube('browse', { browseId });
    const parsed = parseArtistProfileResponse(browseRes, browseId, cleanArtist);
    if (!parsed) return null;

    if (profileCache.size >= MAX_CACHED_ARTISTS) {
      const firstKey = profileCache.keys().next().value;
      if (firstKey) profileCache.delete(firstKey);
    }
    profileCache.set(browseId, parsed);
    if (cacheKey) profileCache.set(`name:${cacheKey}`, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchArtistProfileByBrowseId(
  browseId: string,
  fallbackName = ''
): Promise<ArtistProfileData | null> {
  if (!browseId) return null;
  if (profileCache.has(browseId)) {
    return profileCache.get(browseId)!;
  }
  try {
    const browseRes = await postInnertube('browse', { browseId });
    const parsed = parseArtistProfileResponse(browseRes, browseId, fallbackName);
    if (!parsed) return null;
    if (profileCache.size >= MAX_CACHED_ARTISTS) {
      const firstKey = profileCache.keys().next().value;
      if (firstKey) profileCache.delete(firstKey);
    }
    profileCache.set(browseId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchAlbumDetail(
  browseId: string,
  fallbackTitle = '',
  fallbackArtwork = ''
): Promise<AlbumDetailData | null> {
  if (!browseId) return null;
  if (albumCache.has(browseId)) {
    return albumCache.get(browseId)!;
  }
  try {
    const browseRes = await postInnertube('browse', { browseId });
    const parsed = parseAlbumDetailResponse(
      browseRes,
      browseId,
      fallbackTitle,
      fallbackArtwork
    );
    if (!parsed) return null;
    if (albumCache.size >= MAX_CACHED_ALBUMS) {
      const firstKey = albumCache.keys().next().value;
      if (firstKey) albumCache.delete(firstKey);
    }
    albumCache.set(browseId, parsed);
    return parsed;
  } catch {
    return null;
  }
}
