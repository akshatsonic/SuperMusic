import type {
  ArtistStat,
  HistoryEntry,
  ListeningStats,
  TrackStat,
} from '../../shared/types';

const MAX_TRACKS = 300;
const MAX_ARTISTS = 150;
const MAX_DAYS = 90;
const MAX_HISTORY = 400;

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function recordListeningDelta(
  stats: ListeningStats,
  track: {
    title: string;
    artist: string;
    artworkUrl: string;
    videoId?: string | null;
  },
  deltaSec: number,
  incrementPlay: boolean,
  now = Date.now()
): ListeningStats {
  const cleanTitle = track.title.trim();
  const cleanArtist = track.artist.trim() || 'Unknown Artist';
  if (!cleanTitle || cleanTitle === 'Ready for Music' || deltaSec < 0) {
    return stats;
  }

  const trackKey = `${cleanTitle.toLowerCase()}::${cleanArtist.toLowerCase()}`;
  const artistKey = cleanArtist.toLowerCase();
  const today = getTodayKey(new Date(now));

  const prevTrack = stats.tracks[trackKey];
  const nextTrack: TrackStat = {
    title: cleanTitle,
    artist: cleanArtist,
    artworkUrl: track.artworkUrl || prevTrack?.artworkUrl || '',
    videoId: track.videoId ?? prevTrack?.videoId ?? null,
    plays: (prevTrack?.plays ?? 0) + (incrementPlay ? 1 : 0),
    seconds: (prevTrack?.seconds ?? 0) + deltaSec,
    lastPlayedAt: now,
  };

  const prevArtist = stats.artists[artistKey];
  const nextArtist: ArtistStat = {
    artist: cleanArtist,
    plays: (prevArtist?.plays ?? 0) + (incrementPlay ? 1 : 0),
    seconds: (prevArtist?.seconds ?? 0) + deltaSec,
  };

  const nextTracks = { ...stats.tracks, [trackKey]: nextTrack };
  const trackKeys = Object.keys(nextTracks);
  if (trackKeys.length > MAX_TRACKS) {
    trackKeys
      .sort((a, b) => (nextTracks[b]?.seconds ?? 0) - (nextTracks[a]?.seconds ?? 0))
      .slice(MAX_TRACKS)
      .forEach((k) => delete nextTracks[k]);
  }

  const nextArtists = { ...stats.artists, [artistKey]: nextArtist };
  const artistKeys = Object.keys(nextArtists);
  if (artistKeys.length > MAX_ARTISTS) {
    artistKeys
      .sort(
        (a, b) => (nextArtists[b]?.seconds ?? 0) - (nextArtists[a]?.seconds ?? 0)
      )
      .slice(MAX_ARTISTS)
      .forEach((k) => delete nextArtists[k]);
  }

  const nextDaily = {
    ...stats.dailySeconds,
    [today]: (stats.dailySeconds[today] ?? 0) + deltaSec,
  };
  const dayKeys = Object.keys(nextDaily).sort();
  if (dayKeys.length > MAX_DAYS) {
    dayKeys
      .slice(0, dayKeys.length - MAX_DAYS)
      .forEach((k) => delete nextDaily[k]);
  }

  const prevHistory = Array.isArray(stats.history) ? stats.history : [];
  let nextHistory = prevHistory;
  const head = prevHistory[0];
  const headMatches =
    head &&
    head.title.toLowerCase() === cleanTitle.toLowerCase() &&
    head.artist.toLowerCase() === cleanArtist.toLowerCase() &&
    now - head.playedAt < 60 * 60 * 1000;

  if (incrementPlay) {
    const entry: HistoryEntry = {
      title: cleanTitle,
      artist: cleanArtist,
      artworkUrl: track.artworkUrl || prevTrack?.artworkUrl || '',
      videoId: track.videoId ?? null,
      playedAt: now,
      seconds: deltaSec,
    };
    nextHistory = [entry, ...prevHistory].slice(0, MAX_HISTORY);
  } else if (headMatches && head) {
    nextHistory = [
      {
        ...head,
        seconds: head.seconds + deltaSec,
        videoId: track.videoId ?? head.videoId ?? null,
        artworkUrl: track.artworkUrl || head.artworkUrl,
      },
      ...prevHistory.slice(1),
    ];
  }

  return {
    totalSeconds: stats.totalSeconds + deltaSec,
    totalPlays: stats.totalPlays + (incrementPlay ? 1 : 0),
    tracks: nextTracks,
    artists: nextArtists,
    dailySeconds: nextDaily,
    history: nextHistory,
  };
}

export function getTrackStatForTrack(
  stats: ListeningStats,
  title: string,
  artist: string
): TrackStat | null {
  const cleanTitle = title.trim().toLowerCase();
  const cleanArtist = (artist.trim() || 'Unknown Artist').toLowerCase();
  if (!cleanTitle) return null;
  return stats.tracks[`${cleanTitle}::${cleanArtist}`] ?? null;
}

export function getLastNDaysSeries(
  stats: ListeningStats,
  days = 7,
  now = Date.now()
): Array<{ key: string; label: string; seconds: number }> {
  const result: Array<{ key: string; label: string; seconds: number }> = [];
  const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86_400_000);
    const key = getTodayKey(d);
    result.push({
      key,
      label: i === 0 ? 'Today' : weekdayFmt.format(d),
      seconds: stats.dailySeconds[key] ?? 0,
    });
  }
  return result;
}

export function searchHistoryEntries(
  stats: ListeningStats,
  query: string,
  limit = 60
): HistoryEntry[] {
  const list = Array.isArray(stats.history) ? stats.history : [];
  const q = query.trim().toLowerCase();
  if (!q) return list.slice(0, limit);
  const tokens = q.split(/\s+/).filter(Boolean);
  return list
    .filter((entry) => {
      const hay = `${entry.title} ${entry.artist}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    })
    .slice(0, limit);
}

export function getTopTracks(
  stats: ListeningStats,
  limit = 8,
  query = ''
): TrackStat[] {
  const q = query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  return Object.values(stats.tracks)
    .filter((t) => {
      if (tokens.length === 0) return true;
      const hay = `${t.title} ${t.artist}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    })
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, limit);
}

export function getTopArtists(stats: ListeningStats, limit = 6): ArtistStat[] {
  return Object.values(stats.artists)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, limit);
}

export function getArtistArtworkMap(stats: ListeningStats): Map<string, string> {
  const bestByArtist = new Map<string, { url: string; seconds: number }>();
  for (const track of Object.values(stats.tracks)) {
    if (!track.artworkUrl) continue;
    const key = track.artist.trim().toLowerCase();
    const prev = bestByArtist.get(key);
    if (!prev || track.seconds > prev.seconds) {
      bestByArtist.set(key, { url: track.artworkUrl, seconds: track.seconds });
    }
  }
  const result = new Map<string, string>();
  for (const [k, v] of bestByArtist.entries()) {
    result.set(k, v.url);
  }
  return result;
}

export function getTrackVideoIdFallback(
  stats: ListeningStats,
  title: string,
  artist: string
): string | null {
  const cleanTitle = title.trim().toLowerCase();
  const cleanArtist = (artist.trim() || 'Unknown Artist').toLowerCase();
  const direct = stats.tracks[`${cleanTitle}::${cleanArtist}`]?.videoId;
  if (direct) return direct;
  const list = Array.isArray(stats.history) ? stats.history : [];
  for (const entry of list) {
    if (
      entry.videoId &&
      entry.title.trim().toLowerCase() === cleanTitle &&
      (entry.artist.trim() || 'Unknown Artist').toLowerCase() === cleanArtist
    ) {
      return entry.videoId;
    }
  }
  return null;
}

export function formatListeningDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${sec}s`;
}
