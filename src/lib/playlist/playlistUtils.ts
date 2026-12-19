import type { PlaylistFolder } from '../../shared/types';

export type PlaylistSortMode =
  | 'default'
  | 'title-asc'
  | 'title-desc'
  | 'artist-asc'
  | 'duration-asc'
  | 'duration-desc'
  | 'reverse';

export interface PlaylistTrackDescriptor {
  origIndex: number;
  title: string;
  artist: string;
  album?: string;
  durationSec: number;
}

export interface DuplicateScanResult {
  duplicateIndices: Set<number>;
  allCopyIndices: Set<number>;
  duplicateCount: number;
  groupCount: number;
}

export function normalizeTrackSignature(title: string, artist: string): string {
  const t = title.trim().toLowerCase().replace(/\s+/g, ' ');
  const a = artist.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${t}::${a}`;
}

export function parseDurationSeconds(raw: string | null | undefined): number {
  if (!raw) return 0;
  const match = raw.trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  const hours = match[1] ? Number(match[1]) : 0;
  const mins = Number(match[2] ?? 0);
  const secs = Number(match[3] ?? 0);
  return hours * 3600 + mins * 60 + secs;
}

export function matchesPlaylistQuery(
  item: Pick<PlaylistTrackDescriptor, 'title' | 'artist' | 'album'>,
  query: string
): boolean {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return true;
  const haystack = `${item.title} ${item.artist} ${item.album ?? ''}`.toLowerCase();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}

export function findDuplicateTracks(
  items: ReadonlyArray<Pick<PlaylistTrackDescriptor, 'title' | 'artist'>>
): DuplicateScanResult {
  const firstSeen = new Map<string, number>();
  const duplicateIndices = new Set<number>();
  const allCopyIndices = new Set<number>();
  const duplicateGroups = new Set<string>();

  items.forEach((item, index) => {
    const title = item.title.trim();
    if (!title) return;
    const sig = normalizeTrackSignature(title, item.artist);
    const first = firstSeen.get(sig);
    if (first === undefined) {
      firstSeen.set(sig, index);
    } else {
      duplicateIndices.add(index);
      allCopyIndices.add(first);
      allCopyIndices.add(index);
      duplicateGroups.add(sig);
    }
  });

  return {
    duplicateIndices,
    allCopyIndices,
    duplicateCount: duplicateIndices.size,
    groupCount: duplicateGroups.size,
  };
}

export function sortPlaylistItems<T extends PlaylistTrackDescriptor>(
  items: ReadonlyArray<T>,
  mode: PlaylistSortMode
): T[] {
  const copy = [...items];
  switch (mode) {
    case 'default':
      return copy.sort((a, b) => a.origIndex - b.origIndex);
    case 'reverse':
      return copy.sort((a, b) => b.origIndex - a.origIndex);
    case 'title-asc':
      return copy.sort(
        (a, b) =>
          a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }) ||
          a.origIndex - b.origIndex
      );
    case 'title-desc':
      return copy.sort(
        (a, b) =>
          b.title.localeCompare(a.title, undefined, { sensitivity: 'base' }) ||
          a.origIndex - b.origIndex
      );
    case 'artist-asc':
      return copy.sort(
        (a, b) =>
          a.artist.localeCompare(b.artist, undefined, { sensitivity: 'base' }) ||
          a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }) ||
          a.origIndex - b.origIndex
      );
    case 'duration-asc':
      return copy.sort(
        (a, b) => a.durationSec - b.durationSec || a.origIndex - b.origIndex
      );
    case 'duration-desc':
      return copy.sort(
        (a, b) => b.durationSec - a.durationSec || a.origIndex - b.origIndex
      );
    default:
      return copy;
  }
}

export function fisherYatesShuffle<T>(
  items: ReadonlyArray<T>,
  rng: () => number = Math.random
): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export const FOLDER_COLORS = [
  '#a855f7',
  '#ec4899',
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
] as const;

export function createFolder(
  name: string,
  colorIndex = 0
): PlaylistFolder {
  const cleanName = name.trim() || 'New Folder';
  return {
    id: `smf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    color: FOLDER_COLORS[Math.abs(colorIndex) % FOLDER_COLORS.length]!,
    collapsed: false,
    playlistIds: [],
  };
}

export function togglePlaylistMembership(
  folders: ReadonlyArray<PlaylistFolder>,
  folderId: string,
  playlistId: string
): PlaylistFolder[] {
  return folders.map((folder) => {
    const filtered = folder.playlistIds.filter((id) => id !== playlistId);
    if (folder.id !== folderId) {
      return filtered.length === folder.playlistIds.length
        ? folder
        : { ...folder, playlistIds: filtered };
    }
    const alreadyInTarget = folder.playlistIds.includes(playlistId);
    return {
      ...folder,
      playlistIds: alreadyInTarget ? filtered : [...filtered, playlistId],
    };
  });
}
