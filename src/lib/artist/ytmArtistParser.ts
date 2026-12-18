export interface TrackArtistCandidate {
  name: string;
  browseId: string | null;
}

export interface ArtistRelease {
  title: string;
  subtitle: string;
  year: number | null;
  kind: 'Album' | 'Single' | 'EP' | 'Release';
  artworkUrl: string;
  browseId: string | null;
  playlistId: string | null;
}

export interface ArtistTopSong {
  title: string;
  subtitle: string;
  artworkUrl: string;
  videoId: string | null;
  playlistId: string | null;
}

export interface ArtistVideo {
  title: string;
  subtitle: string;
  artworkUrl: string;
  videoId: string | null;
}

export interface RelatedArtist {
  name: string;
  subscribers: string;
  avatarUrl: string;
  browseId: string | null;
}

export interface AlbumTrackItem {
  index: number;
  title: string;
  subtitle: string;
  duration: string;
  videoId: string | null;
  playlistId: string | null;
}

export interface AlbumDetailData {
  browseId: string;
  title: string;
  subtitle: string;
  secondSubtitle: string;
  artworkUrl: string;
  playlistId: string | null;
  tracks: AlbumTrackItem[];
}

export interface ArtistProfileData {
  browseId: string;
  name: string;
  avatarUrl: string;
  subscribers: string;
  bio: string;
  shufflePlaylistId: string | null;
  topSongs: ArtistTopSong[];
  releases: ArtistRelease[];
  videos: ArtistVideo[];
  relatedArtists: RelatedArtist[];
}

function readYtText(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as Record<string, unknown>;
  if (typeof obj.simpleText === 'string') return obj.simpleText;
  if (Array.isArray(obj.runs)) {
    return obj.runs
      .map((r) =>
        r &&
        typeof r === 'object' &&
        typeof (r as Record<string, unknown>).text === 'string'
          ? ((r as Record<string, unknown>).text as string)
          : ''
      )
      .join('');
  }
  return '';
}

function pickBestThumbnail(node: unknown): string {
  if (!node || typeof node !== 'object') return '';
  const obj = node as Record<string, unknown>;
  const list =
    (obj.thumbnails as Array<Record<string, unknown>> | undefined) ??
    ((obj.musicThumbnailRenderer as Record<string, unknown> | undefined)
      ?.thumbnail as Record<string, unknown> | undefined)?.thumbnails;

  if (!Array.isArray(list) || list.length === 0) return '';
  const best = list[list.length - 1] as Record<string, unknown> | undefined;
  return typeof best?.url === 'string' ? best.url : '';
}

function findFirstUcBrowseId(node: unknown, depth = 0): string | null {
  if (!node || typeof node !== 'object' || depth > 14) return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findFirstUcBrowseId(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  const obj = node as Record<string, unknown>;
  const browseEndpoint = obj.browseEndpoint as
    | Record<string, unknown>
    | undefined;
  if (
    browseEndpoint &&
    typeof browseEndpoint.browseId === 'string' &&
    /^UC[a-zA-Z0-9_-]{10,}$/.test(browseEndpoint.browseId)
  ) {
    return browseEndpoint.browseId;
  }

  for (const key of Object.keys(obj)) {
    const found = findFirstUcBrowseId(obj[key], depth + 1);
    if (found) return found;
  }
  return null;
}

function findFirstKeyValue(
  node: unknown,
  targetKey: string,
  depth = 0
): string | null {
  if (!node || typeof node !== 'object' || depth > 10) return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findFirstKeyValue(item, targetKey, depth + 1);
      if (found) return found;
    }
    return null;
  }
  const obj = node as Record<string, unknown>;
  if (typeof obj[targetKey] === 'string' && (obj[targetKey] as string).length > 0) {
    return obj[targetKey] as string;
  }
  for (const key of Object.keys(obj)) {
    const found = findFirstKeyValue(obj[key], targetKey, depth + 1);
    if (found) return found;
  }
  return null;
}

/**
 * Splits a multi-artist string (e.g. "MoBlack, Salif Keïta & Franc Fala" or
 * "Drake feat. Rihanna") into clean individual artist names.
 */
export function splitArtistNames(rawArtist: string): string[] {
  if (!rawArtist.trim()) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  const parts = rawArtist.split(
    /\s*(?:,|&|\bfeat\.|\bft\.|\bfeat\b|\bft\b|\band\b|·|•|\s+x\s+)\s*/i
  );
  for (const part of parts) {
    let clean = part.trim();
    // Only strip wrapping brackets if they surround the entire token
    if (
      (clean.startsWith('(') && clean.endsWith(')')) ||
      (clean.startsWith('[') && clean.endsWith(']'))
    ) {
      clean = clean.slice(1, -1).trim();
    }
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

/**
 * Extracts ALL artist channels (`UC...`) from the currently selected item in a
 * YouTube Music `/youtubei/v1/next` response so collaborative tracks list every singer.
 */
export function extractAllArtistsFromNext(
  nextResponse: unknown
): TrackArtistCandidate[] {
  if (!nextResponse || typeof nextResponse !== 'object') return [];

  const findSelectedPanelItem = (
    node: unknown,
    depth = 0
  ): Record<string, unknown> | null => {
    if (!node || typeof node !== 'object' || depth > 14) return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = findSelectedPanelItem(item, depth + 1);
        if (found) return found;
      }
      return null;
    }
    const obj = node as Record<string, unknown>;
    const panelVideo = obj.playlistPanelVideoRenderer as
      | Record<string, unknown>
      | undefined;
    if (panelVideo && panelVideo.selected === true) {
      return panelVideo;
    }
    for (const key of Object.keys(obj)) {
      const found = findSelectedPanelItem(obj[key], depth + 1);
      if (found) return found;
    }
    return null;
  };

  const selected = findSelectedPanelItem(nextResponse);
  const byline = (selected?.longBylineText ?? selected?.shortBylineText) as
    | Record<string, unknown>
    | undefined;
  const runs = byline?.runs;
  if (!Array.isArray(runs)) return [];

  const seen = new Set<string>();
  const artists: TrackArtistCandidate[] = [];
  for (const run of runs) {
    if (!run || typeof run !== 'object') continue;
    const r = run as Record<string, unknown>;
    const name = typeof r.text === 'string' ? r.text.trim() : '';
    const nav = r.navigationEndpoint as Record<string, unknown> | undefined;
    const browseEp = nav?.browseEndpoint as Record<string, unknown> | undefined;
    const browseId =
      typeof browseEp?.browseId === 'string' &&
      /^UC[a-zA-Z0-9_-]{10,}$/.test(browseEp.browseId)
        ? browseEp.browseId
        : null;
    if (name && browseId && !seen.has(browseId)) {
      seen.add(browseId);
      artists.push({ name, browseId });
    }
  }
  return artists;
}

export function extractArtistBrowseIdFromNext(
  nextResponse: unknown
): string | null {
  const all = extractAllArtistsFromNext(nextResponse);
  if (all[0]?.browseId) return all[0].browseId;
  return findFirstUcBrowseId(nextResponse);
}

export function extractArtistBrowseIdFromSearch(
  searchResponse: unknown
): string | null {
  return findFirstUcBrowseId(searchResponse);
}

interface CollectedShelves {
  musicShelves: Array<Record<string, unknown>>;
  carouselShelves: Array<Record<string, unknown>>;
  descriptionShelves: Array<Record<string, unknown>>;
}

function collectAllShelves(
  node: unknown,
  out: CollectedShelves,
  depth = 0
): void {
  if (!node || typeof node !== 'object' || depth > 14) return;
  if (Array.isArray(node)) {
    for (const item of node) {
      collectAllShelves(item, out, depth + 1);
    }
    return;
  }
  const obj = node as Record<string, unknown>;
  if (obj.musicShelfRenderer && typeof obj.musicShelfRenderer === 'object') {
    out.musicShelves.push(obj.musicShelfRenderer as Record<string, unknown>);
  }
  if (
    obj.musicCarouselShelfRenderer &&
    typeof obj.musicCarouselShelfRenderer === 'object'
  ) {
    out.carouselShelves.push(
      obj.musicCarouselShelfRenderer as Record<string, unknown>
    );
  }
  if (
    obj.musicDescriptionShelfRenderer &&
    typeof obj.musicDescriptionShelfRenderer === 'object'
  ) {
    out.descriptionShelves.push(
      obj.musicDescriptionShelfRenderer as Record<string, unknown>
    );
  }
  for (const key of Object.keys(obj)) {
    collectAllShelves(obj[key], out, depth + 1);
  }
}

function parseYear(text: string): number | null {
  const m = text.match(/\b(19\d{2}|20\d{2})\b/);
  return m?.[1] ? Number(m[1]) : null;
}

function inferKind(
  shelfTitle: string,
  subtitle: string
): ArtistRelease['kind'] {
  const combined = `${shelfTitle} ${subtitle}`.toLowerCase();
  if (combined.includes('album')) return 'Album';
  if (combined.includes('ep')) return 'EP';
  if (combined.includes('single')) return 'Single';
  return 'Release';
}

function parseTopSongItem(
  item: Record<string, unknown>
): ArtistTopSong | null {
  const flexCols = item.flexColumns;
  if (!Array.isArray(flexCols) || flexCols.length === 0) return null;

  const colText = (col: unknown): string => {
    const renderer = (col as Record<string, unknown> | undefined)
      ?.musicResponsiveListItemFlexColumnRenderer as
      | Record<string, unknown>
      | undefined;
    return readYtText(renderer?.text).trim();
  };

  const title = colText(flexCols[0]);
  if (!title) return null;

  const subParts: string[] = [];
  for (let i = 1; i < flexCols.length; i++) {
    const txt = colText(flexCols[i]);
    if (txt) subParts.push(txt);
  }

  const fixedCols = item.fixedColumns;
  if (Array.isArray(fixedCols)) {
    for (const fc of fixedCols) {
      const renderer = (fc as Record<string, unknown> | undefined)
        ?.musicResponsiveListItemFixedColumnRenderer as
        | Record<string, unknown>
        | undefined;
      const dur = readYtText(renderer?.text).trim();
      if (dur) subParts.push(dur);
    }
  }

  const artworkUrl = pickBestThumbnail(item.thumbnail);
  const videoId =
    findFirstKeyValue(item.overlay, 'videoId') ??
    findFirstKeyValue(flexCols[0], 'videoId') ??
    findFirstKeyValue(item.playlistItemData, 'videoId');
  const playlistId =
    findFirstKeyValue(item.overlay, 'playlistId') ??
    findFirstKeyValue(flexCols[0], 'playlistId');

  return {
    title,
    subtitle: subParts.join(' • '),
    artworkUrl,
    videoId,
    playlistId,
  };
}

function parseTwoRowRelease(
  item: Record<string, unknown>,
  shelfTitle: string
): ArtistRelease | null {
  const title = readYtText(item.title).trim();
  if (!title) return null;

  const subtitle = readYtText(item.subtitle).trim();
  const artworkUrl = pickBestThumbnail(item.thumbnailRenderer);
  const nav = item.navigationEndpoint as Record<string, unknown> | undefined;
  const browseEp = nav?.browseEndpoint as Record<string, unknown> | undefined;
  const browseId =
    typeof browseEp?.browseId === 'string' ? browseEp.browseId : null;
  const playlistId = findFirstKeyValue(item.thumbnailOverlay, 'playlistId');

  return {
    title,
    subtitle,
    year: parseYear(subtitle),
    kind: inferKind(shelfTitle, subtitle),
    artworkUrl,
    browseId,
    playlistId,
  };
}

function parseTwoRowVideo(item: Record<string, unknown>): ArtistVideo | null {
  const title = readYtText(item.title).trim();
  if (!title) return null;
  const subtitle = readYtText(item.subtitle).trim();
  const artworkUrl = pickBestThumbnail(item.thumbnailRenderer);
  const videoId =
    findFirstKeyValue(item.navigationEndpoint, 'videoId') ??
    findFirstKeyValue(item.thumbnailOverlay, 'videoId');
  return { title, subtitle, artworkUrl, videoId };
}

function parseTwoRowArtist(item: Record<string, unknown>): RelatedArtist | null {
  const name = readYtText(item.title).trim();
  if (!name) return null;
  const subscribers = readYtText(item.subtitle).trim();
  const avatarUrl = pickBestThumbnail(item.thumbnailRenderer);
  const nav = item.navigationEndpoint as Record<string, unknown> | undefined;
  const browseEp = nav?.browseEndpoint as Record<string, unknown> | undefined;
  const browseId =
    typeof browseEp?.browseId === 'string' ? browseEp.browseId : null;
  return { name, subscribers, avatarUrl, browseId };
}

/**
 * Parses a full YouTube Music `/youtubei/v1/browse` artist channel response into
 * Top Songs, Albums & Singles, Videos, Related Artists, and About bio.
 */
export function parseArtistProfileResponse(
  browseResponse: unknown,
  browseId: string,
  fallbackName = ''
): ArtistProfileData | null {
  if (!browseResponse || typeof browseResponse !== 'object') return null;
  const root = browseResponse as Record<string, unknown>;
  const headerObj = root.header as Record<string, unknown> | undefined;
  const header = (headerObj?.musicImmersiveHeaderRenderer ??
    headerObj?.musicVisualHeaderRenderer ??
    headerObj?.musicHeaderRenderer) as Record<string, unknown> | undefined;

  const name = readYtText(header?.title).trim() || fallbackName.trim();
  if (!name) return null;

  let bio = readYtText(header?.description).trim();
  const avatarUrl =
    pickBestThumbnail(header?.foregroundThumbnail) ||
    pickBestThumbnail(header?.thumbnail);

  const subBtn = (
    header?.subscriptionButton as Record<string, unknown> | undefined
  )?.subscribeButtonRenderer as Record<string, unknown> | undefined;

  const subscribers =
    readYtText(header?.monthlyListenerCount).trim() ||
    readYtText(subBtn?.longSubscriberCountText).trim() ||
    readYtText(subBtn?.subscriberCountText).trim() ||
    '';

  const shufflePlaylistId =
    findFirstKeyValue(header?.playButton, 'playlistId') ??
    findFirstKeyValue(header?.startRadioButton, 'playlistId');

  const collected: CollectedShelves = {
    musicShelves: [],
    carouselShelves: [],
    descriptionShelves: [],
  };
  collectAllShelves(root.contents, collected);

  // 1. Top Songs (musicShelfRenderer)
  const topSongs: ArtistTopSong[] = [];
  for (const shelf of collected.musicShelves) {
    const items = shelf.contents;
    if (!Array.isArray(items)) continue;
    for (const entry of items) {
      if (!entry || typeof entry !== 'object') continue;
      const listItem = (entry as Record<string, unknown>)
        .musicResponsiveListItemRenderer as Record<string, unknown> | undefined;
      if (!listItem) continue;
      const song = parseTopSongItem(listItem);
      if (song) topSongs.push(song);
    }
    if (topSongs.length > 0) break;
  }

  // 2. Albums, Singles, Videos, Related Artists (musicCarouselShelfRenderer)
  const releaseMap = new Map<string, ArtistRelease>();
  const videos: ArtistVideo[] = [];
  const relatedArtists: RelatedArtist[] = [];

  for (const shelf of collected.carouselShelves) {
    const shelfHeader = (
      shelf.header as Record<string, unknown> | undefined
    )?.musicCarouselShelfBasicHeaderRenderer as
      | Record<string, unknown>
      | undefined;
    const shelfTitle = readYtText(shelfHeader?.title).trim();
    const lowerTitle = shelfTitle.toLowerCase();
    const items = shelf.contents;
    if (!Array.isArray(items)) continue;

    const isReleaseShelf =
      lowerTitle.includes('album') ||
      lowerTitle.includes('single') ||
      lowerTitle.includes('ep') ||
      lowerTitle.includes('release') ||
      lowerTitle.includes('discograph');

    const isVideoShelf = lowerTitle.includes('video');
    const isRelatedShelf =
      lowerTitle.includes('fans might') ||
      lowerTitle.includes('similar') ||
      lowerTitle.includes('related') ||
      lowerTitle.includes('artists');

    for (const entry of items) {
      if (!entry || typeof entry !== 'object') continue;
      const twoRow = (entry as Record<string, unknown>)
        .musicTwoRowItemRenderer as Record<string, unknown> | undefined;
      if (!twoRow) continue;

      if (isReleaseShelf) {
        const parsed = parseTwoRowRelease(twoRow, shelfTitle);
        if (parsed) {
          const key = (parsed.browseId ?? parsed.title).toLowerCase();
          if (!releaseMap.has(key)) releaseMap.set(key, parsed);
        }
      } else if (isVideoShelf) {
        const vid = parseTwoRowVideo(twoRow);
        if (vid) videos.push(vid);
      } else if (isRelatedShelf) {
        const relArtist = parseTwoRowArtist(twoRow);
        if (relArtist) relatedArtists.push(relArtist);
      }
    }
  }

  // 3. Fallback Bio from musicDescriptionShelfRenderer if header description was empty
  if (!bio && collected.descriptionShelves.length > 0) {
    bio = readYtText(collected.descriptionShelves[0]?.description).trim();
  }

  const releases = Array.from(releaseMap.values())
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 16);

  return {
    browseId,
    name,
    avatarUrl,
    subscribers,
    bio,
    shufflePlaylistId,
    topSongs: topSongs.slice(0, 10),
    releases,
    videos: videos.slice(0, 10),
    relatedArtists: relatedArtists.slice(0, 10),
  };
}

/**
 * Parses a YouTube Music `/youtubei/v1/browse` response for an album/single (`MPREb_...`)
 * so it can open inline inside the Cinema Mode bottom card with a full playable tracklist.
 */
export function parseAlbumDetailResponse(
  browseResponse: unknown,
  browseId: string,
  fallbackTitle = '',
  fallbackArtwork = ''
): AlbumDetailData | null {
  if (!browseResponse || typeof browseResponse !== 'object') return null;
  const root = browseResponse as Record<string, unknown>;

  const findHeader = (
    node: unknown,
    depth = 0
  ): Record<string, unknown> | null => {
    if (!node || typeof node !== 'object' || depth > 12) return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = findHeader(item, depth + 1);
        if (found) return found;
      }
      return null;
    }
    const obj = node as Record<string, unknown>;
    const candidate = (obj.musicResponsiveHeaderRenderer ??
      obj.musicDetailHeaderRenderer) as Record<string, unknown> | undefined;
    if (candidate && typeof candidate === 'object') return candidate;
    for (const key of Object.keys(obj)) {
      const found = findHeader(obj[key], depth + 1);
      if (found) return found;
    }
    return null;
  };

  const header = findHeader(root);
  const title = readYtText(header?.title).trim() || fallbackTitle;
  if (!title) return null;

  const subtitle = readYtText(header?.subtitle).trim();
  const secondSubtitle = readYtText(header?.secondSubtitle).trim();
  const artworkUrl =
    pickBestThumbnail(header?.thumbnail) || fallbackArtwork;
  let albumPlaylistId = findFirstKeyValue(header, 'playlistId');

  const collected: CollectedShelves = {
    musicShelves: [],
    carouselShelves: [],
    descriptionShelves: [],
  };
  collectAllShelves(root.contents, collected);

  const tracks: AlbumTrackItem[] = [];
  for (const shelf of collected.musicShelves) {
    const items = shelf.contents;
    if (!Array.isArray(items)) continue;
    for (const entry of items) {
      if (!entry || typeof entry !== 'object') continue;
      const listItem = (entry as Record<string, unknown>)
        .musicResponsiveListItemRenderer as Record<string, unknown> | undefined;
      if (!listItem) continue;

      const flexCols = listItem.flexColumns;
      if (!Array.isArray(flexCols) || flexCols.length === 0) continue;

      const colText = (col: unknown): string => {
        const renderer = (col as Record<string, unknown> | undefined)
          ?.musicResponsiveListItemFlexColumnRenderer as
          | Record<string, unknown>
          | undefined;
        return readYtText(renderer?.text).trim();
      };

      const trackTitle = colText(flexCols[0]);
      if (!trackTitle) continue;

      const subParts: string[] = [];
      for (let i = 1; i < flexCols.length; i++) {
        const t = colText(flexCols[i]);
        if (t) subParts.push(t);
      }

      let duration = '';
      const fixedCols = listItem.fixedColumns;
      if (Array.isArray(fixedCols) && fixedCols.length > 0) {
        const renderer = (fixedCols[0] as Record<string, unknown> | undefined)
          ?.musicResponsiveListItemFixedColumnRenderer as
          | Record<string, unknown>
          | undefined;
        duration = readYtText(renderer?.text).trim();
      }

      const videoId =
        findFirstKeyValue(listItem.overlay, 'videoId') ??
        findFirstKeyValue(flexCols[0], 'videoId') ??
        findFirstKeyValue(listItem.playlistItemData, 'videoId');
      const trackPlaylistId =
        findFirstKeyValue(listItem.overlay, 'playlistId') ??
        findFirstKeyValue(flexCols[0], 'playlistId') ??
        albumPlaylistId;

      if (!albumPlaylistId && trackPlaylistId) {
        albumPlaylistId = trackPlaylistId;
      }

      tracks.push({
        index: tracks.length + 1,
        title: trackTitle,
        subtitle: subParts.join(' • '),
        duration,
        videoId,
        playlistId: trackPlaylistId,
      });
    }
    if (tracks.length > 0) break;
  }

  return {
    browseId,
    title,
    subtitle,
    secondSubtitle,
    artworkUrl,
    playlistId: albumPlaylistId,
    tracks,
  };
}
