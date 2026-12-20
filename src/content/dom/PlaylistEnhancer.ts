import {
  findDuplicateTracks,
  fisherYatesShuffle,
  matchesPlaylistQuery,
  parseDurationSeconds,
  sortPlaylistItems,
  type PlaylistSortMode,
  type PlaylistTrackDescriptor,
} from '../../lib/playlist/playlistUtils';
import { UI_FONT_FAMILY } from '../../lib/fonts/fontLoader';
import { safeCall } from '../../shared/safeRun';
import { useSuperMusicStore } from '../../shared/store';
import {
  YTM_SELECTORS,
  getQueueContainer,
  getVisiblePlaylistShelf,
} from './ytmSelectors';

interface TrackRowEntry extends PlaylistTrackDescriptor {
  el: HTMLElement;
}

const TOOLBAR_CLASS = 'sm-playlist-toolbar-host';
const QUEUE_TOOLBAR_CLASS = 'sm-queue-toolbar-host';
const STYLE_ID = 'sm-playlist-enhancer-css';
const SVG_NS = 'http://www.w3.org/2000/svg';

function makeSearchSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  const c = document.createElementNS(SVG_NS, 'circle');
  c.setAttribute('cx', '11');
  c.setAttribute('cy', '11');
  c.setAttribute('r', '7');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', 'm20 20-3.5-3.5');
  svg.append(c, p);
  return svg;
}

function makeShuffleSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  for (const d of [
    'M16 3h5v5',
    'M4 20 21 3',
    'M21 16v5h-5',
    'M15 15 21 21',
    'M4 4l5 5',
  ]) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}

const PAGE_CSS = /* css */ `
  ytmusic-responsive-list-item-renderer[data-sm-dup="true"] {
    outline: 1px solid rgba(251, 146, 60, 0.45) !important;
    outline-offset: -1px !important;
    border-radius: 10px !important;
    position: relative !important;
  }
  ytmusic-responsive-list-item-renderer[data-sm-dup="true"]::after {
    content: "DUP";
    position: absolute;
    right: 64px;
    top: 50%;
    transform: translateY(-50%);
    font-family: ${UI_FONT_FAMILY};
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.08em;
    padding: 2px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--sm-accent, #e2e8f0) 20%, transparent);
    color: var(--sm-ink-1, #f8fafc);
    border: 1px solid color-mix(in srgb, var(--sm-accent, #e2e8f0) 45%, transparent);
    pointer-events: none;
  }
`;

const TOOLBAR_SHADOW_CSS = /* css */ `
  :host {
    display: block;
    margin: 6px 0 14px 0;
    font-family: ${UI_FONT_FAMILY};
    -webkit-font-smoothing: antialiased;
  }
  * {
    box-sizing: border-box;
    font-family: inherit;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 0;
    background: transparent;
    color: var(--sm-ink-1, #f8fafc);
  }
  .bar--compact {
    gap: 6px;
    margin-bottom: 8px;
  }
  .search-wrap {
    flex: 1 1 200px;
    min-width: 140px;
    position: relative;
    display: flex;
    align-items: center;
  }
  .search-icon {
    position: absolute;
    left: 12px;
    opacity: 0.65;
    pointer-events: none;
    display: inline-flex;
  }
  .search-input {
    width: 100%;
    height: 36px;
    padding: 0 28px 0 34px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgba(255, 255, 255, 0.14));
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.08));
    color: var(--sm-ink-1, #f8fafc);
    font-size: 13px;
    font-weight: 500;
    outline: none;
    transition: border-color 140ms ease, background 140ms ease;
  }
  .search-input--compact {
    height: 32px;
    font-size: 12px;
  }
  .search-input::placeholder {
    color: var(--sm-ink-2, rgba(248, 250, 252, 0.55));
  }
  .search-input:focus {
    border-color: var(--sm-border-strong, rgba(255, 255, 255, 0.35));
    background: var(--sm-pill-hover, rgba(255, 255, 255, 0.14));
  }
  .clear-btn {
    position: absolute;
    right: 8px;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    border: none;
    background: rgba(255, 255, 255, 0.14);
    color: inherit;
    font-size: 10px;
    cursor: pointer;
    display: none;
    align-items: center;
    justify-content: center;
  }
  .clear-btn.visible {
    display: inline-flex;
  }
  .select {
    height: 36px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgba(255, 255, 255, 0.14));
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.08));
    color: var(--sm-ink-1, #f8fafc);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    outline: none;
  }
  .select option {
    background: var(--sm-surface-1, #141418);
    color: var(--sm-ink-1, #f8fafc);
  }
  .chip-btn {
    height: 36px;
    padding: 0 13px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgba(255, 255, 255, 0.14));
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.08));
    color: var(--sm-ink-1, #f8fafc);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  .chip-btn--compact {
    height: 32px;
    padding: 0 10px;
    font-size: 12px;
  }
  .chip-btn:hover {
    background: var(--sm-pill-hover, rgba(255, 255, 255, 0.16));
  }
  .chip-btn.active {
    background: var(--sm-pill-selected-bg, #ffffff);
    border-color: var(--sm-pill-selected-bg, #ffffff);
    color: var(--sm-pill-selected-ink, #09090b);
    font-weight: 600;
  }
  .chip-btn.warn {
    background: color-mix(in srgb, var(--sm-accent, #e2e8f0) 18%, transparent);
    border-color: color-mix(in srgb, var(--sm-accent, #e2e8f0) 50%, transparent);
    color: var(--sm-ink-1, #f8fafc);
  }
  .count {
    font-size: 12px;
    font-weight: 500;
    color: var(--sm-ink-2, rgba(248, 250, 252, 0.6));
    margin-left: auto;
    white-space: nowrap;
  }
`;

export class PlaylistEnhancer {
  private pollId: number | null = null;
  private unsubStore: (() => void) | null = null;
  private activeShelf: HTMLElement | null = null;
  private toolbarHost: HTMLElement | null = null;
  private activeQueueEl: HTMLElement | null = null;
  private queueToolbarHost: HTMLElement | null = null;
  private queueShuffleLabel: HTMLSpanElement | null = null;
  private queueShuffleBtn: HTMLButtonElement | null = null;
  private queueSearchQuery = '';
  private navHandler: (() => void) | null = null;

  private searchQuery = '';
  private sortMode: PlaylistSortMode = 'default';
  private duplicatesOnly = false;
  private searchInputEl: HTMLInputElement | null = null;
  private clearBtnEl: HTMLButtonElement | null = null;
  private dupBtnEl: HTMLButtonElement | null = null;
  private shuffleBtnEl: HTMLButtonElement | null = null;
  private shuffleLabelEl: HTMLSpanElement | null = null;
  private countEl: HTMLSpanElement | null = null;

  start(): void {
    this.ensureStyle();
    this.sync();

    this.navHandler = () => {
      this.resetFilterState();
      window.setTimeout(() => this.sync(), 350);
    };
    window.addEventListener('yt-navigate-finish', this.navHandler);

    this.unsubStore = useSuperMusicStore.subscribe((state, prev) => {
      if (state.settings.polish.playlistTools !== prev.settings.polish.playlistTools) {
        this.sync();
      }
      if (state.settings.polish.trueShuffle !== prev.settings.polish.trueShuffle) {
        this.updateShuffleBtnState();
      }
    });

    this.pollId = window.setInterval(() => {
      if (!document.hidden) this.sync();
    }, 2500);
  }

  destroy(): void {
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
      this.pollId = null;
    }
    this.unsubStore?.();
    if (this.navHandler) {
      window.removeEventListener('yt-navigate-finish', this.navHandler);
    }
    this.teardownToolbar();
    this.teardownQueueToolbar();
    document.getElementById(STYLE_ID)?.remove();
  }

  private ensureStyle(): void {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = PAGE_CSS;
    document.head.appendChild(style);
  }

  private resetFilterState(): void {
    this.searchQuery = '';
    this.sortMode = 'default';
    this.duplicatesOnly = false;
    if (this.searchInputEl) {
      this.searchInputEl.value = '';
    }
    this.clearBtnEl?.classList.remove('visible');
  }

  private teardownToolbar(): void {
    this.toolbarHost?.remove();
    this.toolbarHost = null;
    this.activeShelf = null;
    this.searchInputEl = null;
    this.clearBtnEl = null;
    this.dupBtnEl = null;
    this.shuffleBtnEl = null;
    this.shuffleLabelEl = null;
    this.countEl = null;
  }

  private teardownQueueToolbar(): void {
    this.queueToolbarHost?.remove();
    this.queueToolbarHost = null;
    this.activeQueueEl = null;
    this.queueShuffleBtn = null;
    this.queueShuffleLabel = null;
  }

  private findVisiblePlaylistShelf(): HTMLElement | null {
    return getVisiblePlaylistShelf();
  }

  private sync(): void {
    safeCall('PlaylistEnhancer', 'sync', () => {
      const enabled = useSuperMusicStore.getState().settings.polish.playlistTools;
      if (!enabled) {
        this.teardownToolbar();
        this.teardownQueueToolbar();
        return;
      }

      const shelf = this.findVisiblePlaylistShelf();
      if (!shelf) {
        if (this.toolbarHost) this.teardownToolbar();
      } else {
        const contents =
          shelf.querySelector<HTMLElement>('#contents') ??
          shelf.querySelector<HTMLElement>(
            '#contents.ytmusic-playlist-shelf-renderer'
          ) ??
          shelf;
        if (
          this.activeShelf !== shelf ||
          !shelf.querySelector(`.${TOOLBAR_CLASS}`)
        ) {
          this.teardownToolbar();
          this.mountToolbar(shelf, contents);
        }
        this.applyToRows(contents);
      }

      const queueEl = getQueueContainer();
      if (!queueEl || queueEl.offsetParent === null) {
        if (this.queueToolbarHost) this.teardownQueueToolbar();
      } else {
        const queueContents =
          queueEl.querySelector<HTMLElement>('#contents') ?? queueEl;
        if (
          this.activeQueueEl !== queueEl ||
          !queueEl.querySelector(`.${QUEUE_TOOLBAR_CLASS}`)
        ) {
          this.teardownQueueToolbar();
          this.mountQueueToolbar(queueEl, queueContents);
        }
        this.applyToQueueRows(queueContents);
      }
    });
  }

  private insertAbove(container: HTMLElement, host: HTMLElement, contents: HTMLElement): void {
    if (contents !== container && contents.parentElement) {
      contents.parentElement.insertBefore(host, contents);
    } else {
      container.prepend(host);
    }
  }

  private mountQueueToolbar(queueEl: HTMLElement, queueContents: HTMLElement): void {
    this.activeQueueEl = queueEl;
    const host = document.createElement('div');
    host.className = QUEUE_TOOLBAR_CLASS;
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = TOOLBAR_SHADOW_CSS;

    const bar = document.createElement('div');
    bar.className = 'bar bar--compact';

    const searchWrap = document.createElement('div');
    searchWrap.className = 'search-wrap';
    searchWrap.style.flex = '1 1 110px';
    searchWrap.style.minWidth = '100px';
    const icon = document.createElement('span');
    icon.className = 'search-icon';
    icon.appendChild(makeSearchSvg());

    const input = document.createElement('input');
    input.type = 'search';
    input.className = 'search-input search-input--compact';
    input.placeholder = 'Filter queue...';
    input.value = this.queueSearchQuery;
    input.addEventListener('input', () => {
      this.queueSearchQuery = input.value;
      this.applyToQueueRows(queueContents);
    });
    searchWrap.append(icon, input);

    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'chip-btn chip-btn--compact';
    shuffleBtn.title = 'Unbiased Fisher-Yates True Shuffle across all loaded queue songs';
    const sLabel = document.createElement('span');
    shuffleBtn.append(makeShuffleSvg(), sLabel);
    shuffleBtn.addEventListener('click', () => {
      const store = useSuperMusicStore.getState();
      store.updatePolish({ trueShuffle: !store.settings.polish.trueShuffle });
      this.updateShuffleBtnState();
    });

    bar.append(searchWrap, shuffleBtn);
    shadow.append(style, bar);

    this.insertAbove(queueEl, host, queueContents);
    this.queueToolbarHost = host;
    this.queueShuffleBtn = shuffleBtn;
    this.queueShuffleLabel = sLabel;
    this.updateShuffleBtnState();
  }

  private applyToQueueRows(contents: HTMLElement): void {
    const q = this.queueSearchQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const items = Array.from(
      contents.querySelectorAll<HTMLElement>('ytmusic-player-queue-item')
    );
    for (const item of items) {
      if (tokens.length === 0) {
        item.style.display = '';
        continue;
      }
      const title = item.querySelector('.song-title')?.textContent?.trim() || '';
      const artist = item.querySelector('.byline')?.textContent?.trim() || '';
      const hay = `${title} ${artist}`.toLowerCase();
      item.style.display = tokens.every((t) => hay.includes(t)) ? '' : 'none';
    }
  }

  private mountToolbar(shelf: HTMLElement, contents: HTMLElement): void {
    this.activeShelf = shelf;
    const host = document.createElement('div');
    host.className = TOOLBAR_CLASS;
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = TOOLBAR_SHADOW_CSS;

    const bar = document.createElement('div');
    bar.className = 'bar';

    const searchWrap = document.createElement('div');
    searchWrap.className = 'search-wrap';
    const icon = document.createElement('span');
    icon.className = 'search-icon';
    icon.appendChild(makeSearchSvg());

    const input = document.createElement('input');
    input.type = 'search';
    input.className = 'search-input';
    input.placeholder = 'Search in playlist';
    input.value = this.searchQuery;

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = `clear-btn ${this.searchQuery ? 'visible' : ''}`;
    clearBtn.textContent = '✕';
    clearBtn.title = 'Clear search';

    input.addEventListener('input', () => {
      this.searchQuery = input.value;
      clearBtn.classList.toggle('visible', Boolean(this.searchQuery));
      this.applyToRows(contents);
    });
    clearBtn.addEventListener('click', () => {
      this.searchQuery = '';
      input.value = '';
      clearBtn.classList.remove('visible');
      this.applyToRows(contents);
      input.focus();
    });

    searchWrap.append(icon, input, clearBtn);

    const select = document.createElement('select');
    select.className = 'select';
    select.title = 'Sort playlist tracks';
    const sortOptions: Array<[PlaylistSortMode, string]> = [
      ['default', 'Sort: Default'],
      ['title-asc', 'Title A → Z'],
      ['title-desc', 'Title Z → A'],
      ['artist-asc', 'Artist A → Z'],
      ['duration-asc', 'Shortest First'],
      ['duration-desc', 'Longest First'],
      ['reverse', 'Reverse Order'],
    ];
    for (const [val, label] of sortOptions) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      if (val === this.sortMode) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      this.sortMode = select.value as PlaylistSortMode;
      this.applySort(contents);
      this.applyToRows(contents);
    });

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.className = 'chip-btn';
    dupBtn.title = 'Highlight and filter duplicate songs in this playlist';
    dupBtn.addEventListener('click', () => {
      this.duplicatesOnly = !this.duplicatesOnly;
      this.applyToRows(contents);
    });

    const shuffleBtn = document.createElement('button');
    shuffleBtn.type = 'button';
    shuffleBtn.className = 'chip-btn';
    shuffleBtn.title =
      'Shuffle all loaded playlist tracks using unbiased Fisher-Yates & enable True Shuffle Queue';
    const sLabel = document.createElement('span');
    shuffleBtn.append(makeShuffleSvg(), sLabel);
    shuffleBtn.addEventListener('click', () => {
      useSuperMusicStore.getState().updatePolish({ trueShuffle: true });
      const rows = this.readRows(contents);
      if (rows.length > 0) {
        const shuffled = fisherYatesShuffle(rows);
        const listParent = rows[0]?.el.parentElement ?? contents;
        shuffled.forEach((row) => listParent.appendChild(row.el));
        const firstEl = shuffled[0]?.el;
        const playBtn =
          firstEl?.querySelector<HTMLElement>('ytmusic-play-button-renderer') ??
          firstEl?.querySelector<HTMLElement>('a.yt-simple-endpoint');
        playBtn?.click();
      }
      this.updateShuffleBtnState();
    });

    const countSpan = document.createElement('span');
    countSpan.className = 'count';

    bar.append(searchWrap, select, dupBtn, shuffleBtn, countSpan);
    shadow.append(style, bar);

    this.insertAbove(shelf, host, contents);

    this.toolbarHost = host;
    this.searchInputEl = input;
    this.clearBtnEl = clearBtn;
    this.dupBtnEl = dupBtn;
    this.shuffleBtnEl = shuffleBtn;
    this.shuffleLabelEl = sLabel;
    this.countEl = countSpan;

    this.updateShuffleBtnState();
  }

  private updateShuffleBtnState(): void {
    const active = useSuperMusicStore.getState().settings.polish.trueShuffle;
    if (this.shuffleBtnEl && this.shuffleLabelEl) {
      this.shuffleBtnEl.classList.toggle('active', active);
      this.shuffleLabelEl.textContent = active
        ? 'True Shuffle ON'
        : 'True Shuffle';
    }
    if (this.queueShuffleBtn && this.queueShuffleLabel) {
      this.queueShuffleBtn.classList.toggle('active', active);
      this.queueShuffleLabel.textContent = active
        ? 'True Shuffle ON'
        : 'True Shuffle';
    }
  }

  private readRows(contents: HTMLElement): TrackRowEntry[] {
    const items = Array.from(
      contents.querySelectorAll<HTMLElement>('ytmusic-responsive-list-item-renderer')
    );

    return items.map((el, idx) => {
      if (!el.dataset.smOrigIdx) {
        el.dataset.smOrigIdx = String(idx);
      }
      const origIndex = Number(el.dataset.smOrigIdx);

      const title =
        el.querySelector<HTMLElement>('.title-column .title, .title')
          ?.textContent?.trim() || '';
      const flexCols = el.querySelectorAll<HTMLElement>(
        '.secondary-flex-columns yt-formatted-string'
      );
      const artist = flexCols[0]?.textContent?.trim() || '';
      const album = flexCols[1]?.textContent?.trim() || '';
      const durationText =
        el.querySelector<HTMLElement>(
          '.fixed-columns yt-formatted-string, .duration'
        )?.textContent?.trim() || '';

      return {
        el,
        origIndex,
        title,
        artist,
        album,
        durationSec: parseDurationSeconds(durationText),
      };
    });
  }

  private applySort(contents: HTMLElement): void {
    const rows = this.readRows(contents);
    const parent = rows[0]?.el.parentElement ?? contents;
    const sorted = sortPlaylistItems(rows, this.sortMode);
    for (const row of sorted) {
      parent.appendChild(row.el);
    }
  }

  private applyToRows(contents: HTMLElement): void {
    const rows = this.readRows(contents);
    const scan = findDuplicateTracks(rows);

    let visibleCount = 0;
    rows.forEach((row, idx) => {
      const isDuplicate = scan.duplicateIndices.has(idx);
      const isInDupGroup = scan.allCopyIndices.has(idx);

      if (isDuplicate) {
        row.el.dataset.smDup = 'true';
      } else {
        delete row.el.dataset.smDup;
      }

      const matchesSearch = matchesPlaylistQuery(row, this.searchQuery);
      const matchesDup = !this.duplicatesOnly || isInDupGroup;
      const visible = matchesSearch && matchesDup;

      row.el.style.display = visible ? '' : 'none';
      if (visible) visibleCount += 1;
    });

    if (this.dupBtnEl) {
      this.dupBtnEl.classList.toggle('warn', scan.duplicateCount > 0 && !this.duplicatesOnly);
      this.dupBtnEl.classList.toggle('active', this.duplicatesOnly);
      this.dupBtnEl.textContent =
        scan.duplicateCount > 0
          ? this.duplicatesOnly
            ? `Duplicates (${scan.duplicateCount})`
            : `${scan.duplicateCount} Duplicate${scan.duplicateCount === 1 ? '' : 's'}`
          : '0 Duplicates';
    }

    if (this.countEl) {
      this.countEl.textContent =
        visibleCount === rows.length
          ? `${rows.length} songs`
          : `${visibleCount} / ${rows.length} songs`;
    }
  }
}
