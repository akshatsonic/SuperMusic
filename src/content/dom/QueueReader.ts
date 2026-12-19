import type { QueueItem } from '../../shared/types';

function getQueueNodes(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      '#queue ytmusic-player-queue-item, ytmusic-player-queue ytmusic-player-queue-item'
    )
  );
}

export function readYtmQueue(limit = 300): QueueItem[] {
  const nodes = getQueueNodes().slice(0, limit);
  return nodes.map((node, index) => {
    const title =
      node.querySelector<HTMLElement>('.song-title')?.textContent?.trim() ||
      'Unknown Track';
    const artist =
      node.querySelector<HTMLElement>('.byline')?.textContent?.trim() || '';
    const duration =
      node.querySelector<HTMLElement>('.duration')?.textContent?.trim() || '';
    const img = node.querySelector<HTMLImageElement>('img#img, img');
    const artworkUrl = img?.src || '';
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
  const nodes = getQueueNodes();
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
