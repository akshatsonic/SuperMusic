import {
  FOLDER_COLORS,
  createFolder,
  togglePlaylistMembership,
} from '../../lib/playlist/playlistUtils';
import { UI_FONT_FAMILY } from '../../lib/fonts/fontLoader';
import { safeCall } from '../../shared/safeRun';
import { useSuperMusicStore } from '../../shared/store';
import { YTM_SELECTORS, isGuideCollapsed } from './ytmSelectors';

interface DiscoveredPlaylist {
  id: string;
  title: string;
  el: HTMLElement;
}

const FOLDERS_HOST_ID = 'sm-sidebar-folders-host';

const SVG_NS = 'http://www.w3.org/2000/svg';

function makeFolderSvg(color: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', color);
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.style.flexShrink = '0';
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute(
    'd',
    'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'
  );
  svg.appendChild(p);
  return svg;
}

function makePlusSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  const p1 = document.createElementNS(SVG_NS, 'path');
  p1.setAttribute('d', 'M12 5v14M5 12h14');
  svg.appendChild(p1);
  return svg;
}

const SHADOW_CSS = /* css */ `
  :host {
    display: block;
    margin: 4px 12px 6px 12px;
    font-family: ${UI_FONT_FAMILY};
    -webkit-font-smoothing: antialiased;
  }
  * {
    box-sizing: border-box;
    font-family: inherit;
  }
  .panel {
    display: flex;
    flex-direction: column;
    gap: 2px;
    color: var(--sm-ink-1, #f8fafc);
  }
  .new-folder-btn {
    width: 100%;
    height: 36px;
    margin-bottom: 6px;
    border-radius: 18px;
    border: none;
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.1));
    color: var(--sm-ink-1, #f8fafc);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    transition: background 140ms ease;
  }
  .new-folder-btn:hover {
    background: var(--sm-pill-hover, rgba(255, 255, 255, 0.18));
  }
  .create-row {
    display: flex;
    gap: 6px;
    margin-bottom: 6px;
  }
  .create-input {
    flex: 1;
    min-width: 0;
    height: 34px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgba(255, 255, 255, 0.2));
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.08));
    color: inherit;
    font-size: 13px;
    outline: none;
  }
  .create-input:focus {
    border-color: color-mix(in srgb, var(--sm-accent, #e2e8f0) 65%, transparent);
  }
  .save-btn {
    height: 34px;
    padding: 0 12px;
    border-radius: 8px;
    border: none;
    background: var(--sm-pill-selected-bg, #ffffff);
    color: var(--sm-pill-selected-ink, #09090b);
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }
  .folder {
    display: flex;
    flex-direction: column;
  }
  .folder-head {
    height: 44px;
    padding: 0 10px 0 12px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    user-select: none;
    transition: background 140ms ease;
  }
  .folder-head:hover {
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.08));
  }
  .fname {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13.5px;
    font-weight: 500;
  }
  .fcount {
    font-size: 11.5px;
    color: var(--sm-ink-2, rgba(248, 250, 252, 0.55));
  }
  .actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    opacity: 0;
    transition: opacity 140ms ease;
  }
  .folder-head:hover .actions {
    opacity: 1;
  }
  .mini-icon {
    border: none;
    background: transparent;
    color: var(--sm-ink-2, rgba(248, 250, 252, 0.7));
    cursor: pointer;
    font-size: 12px;
    width: 22px;
    height: 22px;
    border-radius: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .mini-icon:hover {
    color: var(--sm-ink-1, #fff);
    background: var(--sm-pill-hover, rgba(255, 255, 255, 0.14));
  }
  .folder-body {
    padding: 2px 0 4px 18px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .pl-link {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 36px;
    text-align: left;
    border: none;
    background: transparent;
    color: var(--sm-ink-2, rgba(248, 250, 252, 0.8));
    font-size: 13px;
    font-weight: 500;
    padding: 0 12px;
    border-radius: 8px;
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pl-link:hover {
    background: var(--sm-pill-bg, rgba(255, 255, 255, 0.08));
    color: var(--sm-ink-1, #fff);
  }
  .assign-box {
    margin: 2px 4px 6px 12px;
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--sm-surface-1, rgba(255, 255, 255, 0.06));
    max-height: 150px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .assign-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    cursor: pointer;
    padding: 2px 0;
  }
  .empty {
    font-size: 12px;
    opacity: 0.6;
    padding: 4px 0;
  }
`;

/**
 * Adds native-styled collapsible Playlist Folders into YouTube Music's left guide sidebar.
 */
export class PlaylistFoldersController {
  private pollId: number | null = null;
  private unsubStore: (() => void) | null = null;
  private host: HTMLElement | null = null;
  private shadow: ShadowRoot | null = null;
  private creating = false;
  private editingFolderId: string | null = null;

  start(): void {
    this.sync();
    this.unsubStore = useSuperMusicStore.subscribe((state, prev) => {
      if (
        state.playlistFolders !== prev.playlistFolders ||
        state.settings.polish.playlistFolders !== prev.settings.polish.playlistFolders
      ) {
        this.sync();
      }
    });
    this.pollId = window.setInterval(() => this.sync(), 2500);
  }

  destroy(): void {
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
      this.pollId = null;
    }
    this.unsubStore?.();
    this.teardown();
  }

  private teardown(): void {
    document
      .querySelectorAll<HTMLElement>('ytmusic-guide-entry-renderer[data-sm-in-folder]')
      .forEach((el) => {
        el.style.display = '';
        delete el.dataset.smInFolder;
      });
    this.host?.remove();
    this.host = null;
    this.shadow = null;
  }

  private discoverPlaylists(): DiscoveredPlaylist[] {
    const entries = Array.from(
      document.querySelectorAll<HTMLElement>(YTM_SELECTORS.guidePlaylistEntries)
    );

    const found: DiscoveredPlaylist[] = [];
    const seenIds = new Set<string>();

    for (const el of entries) {
      const title =
        el.querySelector<HTMLElement>('yt-formatted-string.title, .title')
          ?.textContent?.trim() || '';
      if (!title) continue;

      const link = el.querySelector<HTMLAnchorElement>('a[href*="list="]');
      const href = link?.getAttribute('href') || '';
      const match = href.match(/[?&]list=([^&]+)/);
      const id =
        match?.[1] ?? `title:${title.toLowerCase().replace(/\s+/g, ' ')}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      found.push({ id, title, el });
    }
    return found;
  }

  private sync(): void {
    safeCall('PlaylistFolders', 'sync', () => {
      const state = useSuperMusicStore.getState();
      if (!state.settings.polish.playlistFolders) {
        this.teardown();
        return;
      }

      if (isGuideCollapsed()) {
        this.teardown();
        return;
      }

      const guideSection = document.querySelector<HTMLElement>(
        YTM_SELECTORS.guidePlaylistSection
      );
      const itemsContainer = guideSection?.querySelector<HTMLElement>('#items');
      if (!guideSection || !itemsContainer) {
        return;
      }

      if (!this.host || !guideSection.contains(this.host)) {
        const host = document.createElement('div');
        host.id = FOLDERS_HOST_ID;
        this.shadow = host.attachShadow({ mode: 'open' });
        this.host = host;
        guideSection.insertBefore(host, itemsContainer);
      }

      const playlists = this.discoverPlaylists();
      const playlistMap = new Map(playlists.map((p) => [p.id, p]));
      const folders = state.playlistFolders;

      const groupedIds = new Set(folders.flatMap((f) => f.playlistIds));
      for (const pl of playlists) {
        if (groupedIds.has(pl.id)) {
          pl.el.dataset.smInFolder = 'true';
          pl.el.style.display = 'none';
        } else {
          delete pl.el.dataset.smInFolder;
          pl.el.style.display = '';
        }
      }

      this.render(playlists, playlistMap);
    });
  }

  private render(
    playlists: DiscoveredPlaylist[],
    playlistMap: Map<string, DiscoveredPlaylist>
  ): void {
    if (!this.shadow) return;
    const store = useSuperMusicStore.getState();
    const folders = store.playlistFolders;

    this.shadow.innerHTML = '';
    const style = document.createElement('style');
    style.textContent = SHADOW_CSS;

    const panel = document.createElement('div');
    panel.className = 'panel';

    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'new-folder-btn';
    if (!this.creating) {
      newBtn.append(makePlusSvg());
    }
    const btnLabel = document.createElement('span');
    btnLabel.textContent = this.creating ? 'Cancel' : 'New folder';
    newBtn.append(btnLabel);
    newBtn.addEventListener('click', () => {
      this.creating = !this.creating;
      this.sync();
    });
    panel.appendChild(newBtn);

    if (this.creating) {
      const row = document.createElement('div');
      row.className = 'create-row';
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'create-input';
      input.placeholder = 'Folder name...';
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'save-btn';
      addBtn.textContent = 'Create';

      const submit = () => {
        const val = input.value.trim();
        if (!val) return;
        const folder = createFolder(val, folders.length % FOLDER_COLORS.length);
        store.setPlaylistFolders([...folders, folder]);
        this.creating = false;
        this.editingFolderId = folder.id;
      };

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submit();
        if (e.key === 'Escape') {
          this.creating = false;
          this.sync();
        }
      });
      addBtn.addEventListener('click', submit);
      row.append(input, addBtn);
      panel.appendChild(row);
      queueMicrotask(() => input.focus());
    }

    for (const folder of folders) {
      const wrap = document.createElement('div');
      wrap.className = 'folder';

      const head = document.createElement('div');
      head.className = 'folder-head';

      const icon = makeFolderSvg(folder.color);

      const fname = document.createElement('span');
      fname.className = 'fname';
      fname.textContent = folder.name;

      const fcount = document.createElement('span');
      fcount.className = 'fcount';
      fcount.textContent = String(folder.playlistIds.length);

      const actions = document.createElement('span');
      actions.className = 'actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'mini-icon';
      editBtn.title = 'Choose playlists';
      editBtn.textContent = '✎';
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.editingFolderId =
          this.editingFolderId === folder.id ? null : folder.id;
        this.sync();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-icon';
      delBtn.title = 'Remove folder';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        store.setPlaylistFolders(folders.filter((f) => f.id !== folder.id));
        if (this.editingFolderId === folder.id) {
          this.editingFolderId = null;
        }
      });

      actions.append(editBtn, delBtn);

      const chevron = document.createElement('span');
      chevron.style.fontSize = '11px';
      chevron.style.opacity = '0.6';
      chevron.textContent = folder.collapsed ? '▸' : '▾';

      head.addEventListener('click', () => {
        store.setPlaylistFolders(
          folders.map((f) =>
            f.id === folder.id ? { ...f, collapsed: !f.collapsed } : f
          )
        );
      });

      head.append(icon, fname, actions, fcount, chevron);
      wrap.appendChild(head);

      if (!folder.collapsed && folder.playlistIds.length > 0) {
        const body = document.createElement('div');
        body.className = 'folder-body';
        for (const pid of folder.playlistIds) {
          const pl = playlistMap.get(pid);
          if (!pl) continue;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pl-link';
          btn.textContent = pl.title;
          btn.addEventListener('click', () => {
            const trigger =
              pl.el.querySelector<HTMLElement>('a, tp-yt-paper-item') ?? pl.el;
            trigger.click();
          });
          body.appendChild(btn);
        }
        wrap.appendChild(body);
      }

      if (this.editingFolderId === folder.id) {
        const assignBox = document.createElement('div');
        assignBox.className = 'assign-box';
        if (playlists.length === 0) {
          const none = document.createElement('div');
          none.className = 'empty';
          none.textContent = 'No playlists found in sidebar';
          assignBox.appendChild(none);
        } else {
          for (const pl of playlists) {
            const label = document.createElement('label');
            label.className = 'assign-item';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.checked = folder.playlistIds.includes(pl.id);
            cb.addEventListener('change', () => {
              store.setPlaylistFolders(
                togglePlaylistMembership(store.playlistFolders, folder.id, pl.id)
              );
            });
            const span = document.createElement('span');
            span.textContent = pl.title;
            label.append(cb, span);
            assignBox.appendChild(label);
          }
        }
        wrap.appendChild(assignBox);
      }

      panel.appendChild(wrap);
    }

    this.shadow.append(style, panel);
  }
}
