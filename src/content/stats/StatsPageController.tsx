import { createRoot, type Root } from 'react-dom/client';
import {
  ensureShadowPlusJakartaCss,
  UI_FONT_FAMILY,
} from '../../lib/fonts/fontLoader';
import { useSuperMusicStore } from '../../shared/store';
import { YTM_SELECTORS, isGuideCollapsed } from '../dom/ytmSelectors';
import { NativeStatsPage } from './NativeStatsPage';

const HOST_ID = 'sm-native-stats-page';
const HOST_STYLE_ID = 'sm-native-stats-host-style';

const GLOBAL_HOST_CSS = /* css */ `
  html[data-sm-stats-page-open="true"] ytmusic-browse-response,
  html[data-sm-stats-page-open="true"] #browse-page {
    display: none !important;
  }
  /* Keep YTM miniplayer video/cover floating cleanly above the Stats page and clickable */
  html[data-sm-stats-page-open="true"] ytmusic-player-page[player-ui-state="MINIPLAYER"],
  html[data-sm-stats-page-open="true"] #player-page[player-ui-state="MINIPLAYER"],
  html[data-sm-stats-page-open="true"] ytmusic-player[player-ui-state="MINIPLAYER"],
  html[data-sm-stats-page-open="true"] #player[player-ui-state="MINIPLAYER"],
  html[data-sm-stats-page-open="true"] ytmusic-app-layout[player-ui-state="MINIPLAYER"] > #player-page,
  html[data-sm-stats-page-open="true"] ytmusic-player-page[player-ui-state="MINIPLAYER"] ytmusic-player {
    z-index: 12 !important;
    pointer-events: auto !important;
  }
  html[data-sm-stats-page-open="true"] ytmusic-player-bar,
  html[data-sm-stats-page-open="true"] #player-bar-background {
    z-index: 20 !important;
  }
`;

const PAGE_SHADOW_CSS = /* css */ `
  :host {
    all: initial;
    position: fixed;
    z-index: 1;
    overflow-y: auto;
    overflow-x: hidden;
    box-sizing: border-box;
    font-family: ${UI_FONT_FAMILY} !important;
    color: var(--sm-ink-1, #ffffff);
    background: transparent;
    -webkit-font-smoothing: antialiased;
    scrollbar-width: thin;
    scrollbar-color: rgb(255 255 255 / 0.22) transparent;
  }
  :host::-webkit-scrollbar {
    width: 10px;
  }
  :host::-webkit-scrollbar-thumb {
    background: rgb(255 255 255 / 0.2);
    border-radius: 999px;
    border: 3px solid transparent;
    background-clip: content-box;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
    font-family: inherit !important;
  }

  .sm-ytm-stats {
    max-width: 1260px;
    margin: 0 auto;
    padding: 24px 48px 180px;
    color: var(--sm-ink-1, #ffffff);
  }

  @media (max-width: 900px) {
    .sm-ytm-stats {
      padding: 20px 20px 40px;
    }
  }

  /* Filter chips — matches ytmusic-chip-cloud-renderer */
  .sm-ytm-chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 28px;
  }
  .sm-ytm-chip {
    height: 36px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.1));
    color: var(--sm-ink-1, #ffffff);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  .sm-ytm-chip:hover {
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.2));
  }
  .sm-ytm-chip--active {
    background: var(--sm-pill-selected-bg, #ffffff);
    color: var(--sm-pill-selected-ink, #0f0f0f);
    border-color: transparent;
    font-weight: 600;
  }
  .sm-ytm-chip--active:hover {
    background: var(--sm-pill-selected-bg, #ffffff);
    opacity: 0.92;
  }
  .sm-ytm-chip--sm {
    height: 30px;
    padding: 0 10px;
    font-size: 12px;
  }

  /* Header — matches ytmusic-header-renderer */
  .sm-ytm-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 28px;
  }
  .sm-ytm-header-left {
    min-width: 0;
  }
  .sm-ytm-title {
    margin: 0;
    font-size: 36px;
    line-height: 1.15;
    font-weight: 800;
    letter-spacing: -0.025em;
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-ytm-subtitle {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.7));
  }
  .sm-ytm-header-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .sm-ytm-btn {
    height: 36px;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid transparent;
    font-size: 14px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    transition: background 140ms ease, opacity 140ms ease;
  }
  .sm-ytm-btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .sm-ytm-btn--tonal {
    background: var(--sm-pill-selected-bg, #ffffff);
    color: var(--sm-pill-selected-ink, #0f0f0f);
  }
  .sm-ytm-btn--tonal:hover:not(:disabled) {
    opacity: 0.88;
  }
  .sm-ytm-btn--text {
    background: transparent;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.75));
    border-color: var(--sm-border-subtle, rgb(255 255 255 / 0.14));
  }
  .sm-ytm-btn--text:hover {
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.1));
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-ytm-btn--danger {
    color: #fca5a5;
    border-color: rgb(248 113 113 / 0.45);
    background: rgb(239 68 68 / 0.16);
  }

  .sm-ytm-search {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 12px;
    border-radius: 8px;
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.1));
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.14));
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-ytm-search-icon {
    color: var(--sm-ink-3, rgb(255 255 255 / 0.55));
    flex-shrink: 0;
  }
  .sm-ytm-search input {
    width: 170px;
    border: none;
    outline: none;
    background: transparent;
    color: var(--sm-ink-1, #ffffff);
    font-size: 14px;
  }
  .sm-ytm-search input::placeholder {
    color: var(--sm-ink-3, rgb(255 255 255 / 0.55));
  }

  /* Summary metric strip */
  .sm-ytm-metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 36px;
  }
  @media (max-width: 860px) {
    .sm-ytm-metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .sm-ytm-metric {
    padding: 16px 18px;
    border-radius: 12px;
    background: var(--sm-surface-1, rgb(255 255 255 / 0.05));
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.08));
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .sm-ytm-metric-label {
    font-size: 12px;
    font-weight: 500;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.6));
  }
  .sm-ytm-metric-value {
    font-size: 26px;
    line-height: 1.2;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-ytm-metric-sub {
    font-size: 12px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Sections */
  .sm-ytm-section {
    margin-bottom: 40px;
  }
  .sm-ytm-section-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }
  .sm-ytm-section-title {
    margin: 0;
    font-size: 24px;
    line-height: 1.2;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-ytm-section-sub {
    margin: 4px 0 0;
    font-size: 13px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.68));
  }
  .sm-ytm-range-chips {
    display: flex;
    gap: 6px;
  }
  .sm-ytm-more-btn {
    height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.16));
    background: transparent;
    color: var(--sm-ink-1, #ffffff);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background 140ms ease;
  }
  .sm-ytm-more-btn:hover {
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.1));
  }

  /* Activity Chart */
  .sm-ytm-chart {
    display: grid;
    gap: 8px;
    height: 156px;
    padding: 18px 16px 12px;
    border-radius: 12px;
    background: var(--sm-surface-1, rgb(255 255 255 / 0.04));
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.08));
  }
  .sm-ytm-bar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 0;
    height: 100%;
    cursor: default;
  }
  .sm-ytm-bar-track {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .sm-ytm-bar-fill {
    width: 100%;
    max-width: 42px;
    border-radius: 6px 6px 2px 2px;
    background: var(--sm-accent, #e2e8f0);
    opacity: 0.86;
    transition: opacity 140ms ease, height 220ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sm-ytm-bar-fill--empty {
    background: var(--sm-border-subtle, rgb(255 255 255 / 0.16));
    opacity: 0.6;
  }
  .sm-ytm-bar-col:hover .sm-ytm-bar-fill {
    opacity: 1;
  }
  .sm-ytm-bar-label {
    font-size: 11px;
    height: 14px;
    line-height: 14px;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.6));
    white-space: nowrap;
  }

  /* Top Artists Shelf */
  .sm-ytm-artist-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 20px;
  }
  .sm-ytm-artist-grid--shelf {
    grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  }
  .sm-ytm-artist-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
    min-width: 0;
  }
  .sm-ytm-artist-avatar {
    width: 120px;
    height: 120px;
    border-radius: 9999px;
    overflow: hidden;
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.1));
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    font-weight: 700;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.8));
  }
  .sm-ytm-artist-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .sm-ytm-artist-name {
    max-width: 100%;
    font-size: 14px;
    font-weight: 600;
    color: var(--sm-ink-1, #ffffff);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sm-ytm-artist-meta {
    font-size: 12px;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.62));
  }

  /* Song & History Lists — matches ytmusic-responsive-list-item-renderer */
  .sm-ytm-list {
    display: flex;
    flex-direction: column;
  }
  .sm-ytm-row {
    display: flex;
    align-items: center;
    gap: 16px;
    min-height: 56px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--sm-divider, rgb(255 255 255 / 0.08));
    border-radius: 6px;
    transition: background 120ms ease;
  }
  .sm-ytm-row:last-child {
    border-bottom: none;
  }
  .sm-ytm-row--playable {
    cursor: pointer;
  }
  .sm-ytm-row:hover {
    background: var(--sm-hover-bg, rgb(255 255 255 / 0.08));
  }
  .sm-ytm-rank {
    width: 24px;
    text-align: center;
    font-size: 14px;
    font-weight: 600;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.55));
    flex-shrink: 0;
  }
  .sm-ytm-thumb {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 4px;
    overflow: hidden;
    flex-shrink: 0;
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
  }
  .sm-ytm-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .sm-ytm-thumb-fallback {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.55));
  }
  .sm-ytm-thumb-play {
    position: absolute;
    inset: 0;
    background: rgb(0 0 0 / 0.56);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 120ms ease;
  }
  .sm-ytm-row--playable:hover .sm-ytm-thumb-play,
  .sm-ytm-row--playable:focus-visible .sm-ytm-thumb-play {
    opacity: 1;
  }
  .sm-ytm-row-main {
    flex: 1;
    min-width: 0;
  }
  .sm-ytm-row-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sm-ink-1, #ffffff);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sm-ytm-row-sub {
    margin-top: 2px;
    font-size: 13px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sm-ytm-row-stat {
    font-size: 13px;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.6));
    white-space: nowrap;
    flex-shrink: 0;
  }
  .sm-ytm-row-dur {
    min-width: 56px;
    text-align: right;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
    white-space: nowrap;
    flex-shrink: 0;
  }

  .sm-ytm-history-group {
    margin-bottom: 32px;
  }
  .sm-ytm-history-heading {
    font-size: 20px;
    margin-bottom: 10px;
  }

  .sm-ytm-empty {
    padding: 36px 20px;
    text-align: center;
    font-size: 14px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
    border-radius: 12px;
    border: 1px dashed var(--sm-border-subtle, rgb(255 255 255 / 0.14));
  }
`;

export class StatsPageController {
  private host: HTMLElement | null = null;
  private root: Root | null = null;
  private styleEl: HTMLStyleElement | null = null;
  private unsubStore: (() => void) | null = null;
  private guideObserver: MutationObserver | null = null;
  private onResize: (() => void) | null = null;
  private onNavigate: (() => void) | null = null;
  private onGuideClick: ((e: MouseEvent) => void) | null = null;

  start(): void {
    this.ensureGlobalStyle();
    this.syncVisibility();

    this.unsubStore = useSuperMusicStore.subscribe((state, prev) => {
      if (state.statsPageOpen !== prev.statsPageOpen) {
        this.syncVisibility();
      } else if (
        state.statsPageOpen &&
        state.playerUiState === 'PLAYER_PAGE_OPEN' &&
        prev.playerUiState !== 'PLAYER_PAGE_OPEN'
      ) {
        useSuperMusicStore.getState().setStatsPageOpen(false);
      } else if (
        state.statsPageOpen &&
        state.settings.polish.floatingPlayerBar !==
          prev.settings.polish.floatingPlayerBar
      ) {
        this.updateBounds();
      }
    });

    this.onResize = () => {
      if (useSuperMusicStore.getState().statsPageOpen) {
        this.updateBounds();
      }
    };
    window.addEventListener('resize', this.onResize, { passive: true });

    this.onNavigate = () => {
      if (useSuperMusicStore.getState().statsPageOpen) {
        useSuperMusicStore.getState().setStatsPageOpen(false);
      }
    };
    window.addEventListener('yt-navigate-start', this.onNavigate);
    window.addEventListener('popstate', this.onNavigate);

    // Clicking any native YTM sidebar entry (Home, Explore, Library, Playlist) exits Stats
    this.onGuideClick = (e: MouseEvent) => {
      if (!useSuperMusicStore.getState().statsPageOpen) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('ytmusic-guide-entry-renderer')) {
        useSuperMusicStore.getState().setStatsPageOpen(false);
      }
    };
    document.addEventListener('click', this.onGuideClick, true);

    const appLayout = document.querySelector<HTMLElement>(
      YTM_SELECTORS.appLayout
    );
    if (appLayout) {
      this.guideObserver = new MutationObserver(() => {
        if (useSuperMusicStore.getState().statsPageOpen) {
          this.updateBounds();
        }
      });
      this.guideObserver.observe(appLayout, {
        attributes: true,
        attributeFilter: [
          'is-guide-collapsed',
          'mini-guide-visible',
          'guide-persistent-and-visible',
          'player-ui-state',
        ],
      });
    }
  }

  destroy(): void {
    this.unsubStore?.();
    this.guideObserver?.disconnect();
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    if (this.onNavigate) {
      window.removeEventListener('yt-navigate-start', this.onNavigate);
      window.removeEventListener('popstate', this.onNavigate);
    }
    if (this.onGuideClick) {
      document.removeEventListener('click', this.onGuideClick, true);
    }
    this.unmount();
    this.styleEl?.remove();
    delete document.documentElement.dataset.smStatsPageOpen;
  }

  private ensureGlobalStyle(): void {
    if (document.getElementById(HOST_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = HOST_STYLE_ID;
    style.textContent = GLOBAL_HOST_CSS;
    document.head.appendChild(style);
    this.styleEl = style;
  }

  private syncVisibility(): void {
    const open = useSuperMusicStore.getState().statsPageOpen;
    if (open) {
      document.documentElement.dataset.smStatsPageOpen = 'true';
      this.mount();
      this.updateBounds();
    } else {
      delete document.documentElement.dataset.smStatsPageOpen;
      this.unmount();
    }
  }

  private updateBounds(): void {
    if (!this.host) return;

    const navBar = document.querySelector<HTMLElement>('ytmusic-nav-bar');
    const navRect = navBar?.getBoundingClientRect();
    const top = Math.max(0, Math.round(navRect?.bottom || 64));

    let left = isGuideCollapsed() ? 72 : 240;
    const guideCandidates = [
      document.querySelector<HTMLElement>('#mini-guide'),
      document.querySelector<HTMLElement>('#guide-wrapper'),
    ];
    for (const el of guideCandidates) {
      if (!el) continue;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width > 20 && rect.right > 20 && rect.left >= -8) {
        left = Math.round(rect.right);
        break;
      }
    }

    let bottom = 0;
    const playerBar = document.querySelector<HTMLElement>(
      YTM_SELECTORS.playerBar
    );
    if (playerBar) {
      const barRect = playerBar.getBoundingClientRect();
      if (barRect.height > 0 && barRect.top < window.innerHeight) {
        bottom = Math.max(0, Math.round(window.innerHeight - barRect.top));
      }
    }

    this.host.style.top = `${top}px`;
    this.host.style.left = `${left}px`;
    this.host.style.right = '0px';
    this.host.style.bottom = `${bottom}px`;
  }

  private mount(): void {
    if (this.host?.isConnected) return;
    document.getElementById(HOST_ID)?.remove();
    this.root?.unmount();

    const host = document.createElement('div');
    host.id = HOST_ID;
    const shadow = host.attachShadow({ mode: 'open' });
    const fontCss = ensureShadowPlusJakartaCss(document);
    const style = document.createElement('style');
    style.textContent = `${fontCss}\n${PAGE_SHADOW_CSS}`;
    const mountEl = document.createElement('div');
    shadow.append(style, mountEl);

    const parent =
      document.querySelector<HTMLElement>('ytmusic-app-layout > #content') ||
      document.getElementById('page-manager') ||
      document.body;
    parent.appendChild(host);
    const root = createRoot(mountEl);
    root.render(<NativeStatsPage />);

    this.host = host;
    this.root = root;
  }

  private unmount(): void {
    this.root?.unmount();
    this.root = null;
    this.host?.remove();
    this.host = null;
  }
}
