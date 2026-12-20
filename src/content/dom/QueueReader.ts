import type { QueueItem } from '../../shared/types';
import { getQueueItemNodes } from './ytmSelectors';

interface YtmThumbnail {
  url?: string;
  width?: number;
}

interface YtmQueueItemData {
  videoId?: string;
  thumbnail?: { thumbnails?: YtmThumbnail[] };
  content?: {
    playlistPanelVideoRenderer?: YtmQueueItemData;
  };
  playlistPanelVideoRenderer?: YtmQueueItemData;
  playlistPanelVideoWrapperRenderer?: {
    primaryRenderer?: {
      playlistPanelVideoRenderer?: YtmQueueItemData;
    };
  };
}

type PolymerQueueNode = HTMLElement & {
  data?: YtmQueueItemData;
  __data?: { data?: YtmQueueItemData };
};

function isUsableImageUrl(raw: string | null | undefined): raw is string {
  if (!raw) return false;
  const url = raw.trim();
  if (!url) return false;
  // Ignore YouTube Music's 1x1 transparent lazy-load GIF placeholders
  if (url.startsWith('data:')) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('//');
}

function extractVideoIdFromHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const m = href.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

function unwrapRenderer(raw: YtmQueueItemData | undefined): YtmQueueItemData | undefined {
  if (!raw) return undefined;
  return (
    raw.playlistPanelVideoWrapperRenderer?.primaryRenderer?.playlistPanelVideoRenderer ??
    raw.content?.playlistPanelVideoRenderer ??
    raw.playlistPanelVideoRenderer ??
    raw
  );
}

function pickBestThumbnail(thumbnails: YtmThumbnail[] | undefined): string {
  if (!Array.isArray(thumbnails) || thumbnails.length === 0) return '';
  const sorted = [...thumbnails]
    .filter((t) => isUsableImageUrl(t?.url))
    .sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  // Prefer a crisp small-medium thumbnail (~120-240px) to keep Up Next light and sharp
  const ideal = sorted.find((t) => (t.width ?? 0) >= 120) ?? sorted[sorted.length - 1];
  const url = ideal?.url?.trim() || '';
  return url.startsWith('//') ? `https:${url}` : url;
}

function resolveQueueItemArtwork(node: HTMLElement): string {
  // 1. Live <img> tag if already loaded with a real URL
  const img = node.querySelector<HTMLImageElement>('img#img, img');
  const attrSrc = img?.getAttribute('src');
  if (isUsableImageUrl(attrSrc)) {
    return attrSrc.startsWith('//') ? `https:${attrSrc}` : attrSrc;
  }
  const dataSrc = img?.dataset?.src;
  if (isUsableImageUrl(dataSrc)) {
    return dataSrc.startsWith('//') ? `https:${dataSrc}` : dataSrc;
  }

  // 2. Polymer element backing data (available even for off-screen lazy-loaded items 15+)
  const pNode = node as PolymerQueueNode;
  const renderer = unwrapRenderer(pNode.data ?? pNode.__data?.data);
  const fromThumb = pickBestThumbnail(renderer?.thumbnail?.thumbnails);
  if (fromThumb) return fromThumb;

  if (renderer?.videoId && /^[a-zA-Z0-9_-]{11}$/.test(renderer.videoId)) {
    return `https://i.ytimg.com/vi/${renderer.videoId}/mqdefault.jpg`;
  }

  // 3. Fallback: extract videoId from any anchor link inside the queue row
  const link = node.querySelector<HTMLAnchorElement>('a[href*="v="]');
  const vidFromLink = extractVideoIdFromHref(link?.getAttribute('href'));
  if (vidFromLink) {
    return `https://i.ytimg.com/vi/${vidFromLink}/mqdefault.jpg`;
  }

  return '';
}

export function readYtmQueue(limit = 300): QueueItem[] {
  const nodes = getQueueItemNodes().slice(0, limit);
  return nodes.map((node, index) => {
    const title =
      node.querySelector<HTMLElement>('.song-title')?.textContent?.trim() ||
      'Unknown Track';
    const artist =
      node.querySelector<HTMLElement>('.byline')?.textContent?.trim() || '';
    const duration =
      node.querySelector<HTMLElement>('.duration')?.textContent?.trim() || '';
    const artworkUrl = resolveQueueItemArtwork(node);
    const isPlaying = node.hasAttribute('selected');

    return {
      index,
      title,
      artist,
      duration,
      artworkUrl,
      isPlaying,
    };
  });
}

export function playQueueItemAt(index: number): boolean {
  const nodes = getQueueItemNodes();
  const target = nodes[index];
  if (!target) return false;

  const playTrigger =
    target.querySelector<HTMLElement>(
      'ytmusic-play-button-renderer #button, ytmusic-play-button-renderer .content-wrapper, ytmusic-play-button-renderer'
    ) ??
    target.querySelector<HTMLElement>('.left-items, .song-title') ??
    target;

  playTrigger.click();
  return true;
}
