import type {
  ArtistStat,
  ListeningStats,
  TrackStat,
} from '../../shared/types';

const MAX_TRACKS = 200;
const MAX_ARTISTS = 100;
const MAX_DAYS = 30;

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function recordListeningDelta(
  stats: ListeningStats,
  track: { title: string; artist: string; artworkUrl: string },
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

  return {
    totalSeconds: stats.totalSeconds + deltaSec,
    totalPlays: stats.totalPlays + (incrementPlay ? 1 : 0),
    tracks: nextTracks,
    artists: nextArtists,
    dailySeconds: nextDaily,
  };
}

export function getTopTracks(stats: ListeningStats, limit = 8): TrackStat[] {
  return Object.values(stats.tracks)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, limit);
}

export function getTopArtists(stats: ListeningStats, limit = 6): ArtistStat[] {
  return Object.values(stats.artists)
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, limit);
}

export function formatListeningDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${sec}s`;
}
