import { createRoot, type Root } from 'react-dom/client';
import {
  Activity,
  Command,
  Maximize2,
  PictureInPicture2,
  Sparkles,
} from 'lucide-react';
import { UI_FONT_FAMILY } from '../../lib/fonts/fontLoader';
import { useSuperMusicStore } from '../../shared/store';

const NAV_EMBED_ID = 'sm-nav-embed';
const PLAYERBAR_EMBED_ID = 'sm-playerbar-embed';

const EMBED_CSS = /* css */ `
  :host {
    all: initial;
    display: inline-flex;
    align-items: center;
    font-family: ${UI_FONT_FAMILY};
    -webkit-font-smoothing: antialiased;
  }
  * {
    box-sizing: border-box;
  }
  button,
  span,
  kbd {
    font-family: inherit;
    -webkit-font-smoothing: antialiased;
  }
  .sm-embed-group {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-right: 6px;
  }
  .sm-native-icon-btn {
    width: 36px;
    height: 36px;
    border-radius: 999px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--sm-icon-1, #f8fafc);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease, transform 150ms ease;
  }
  .sm-native-icon-btn:hover {
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.12));
  }
  .sm-native-icon-btn--active {
    color: var(--sm-vibrant, #c084fc);
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.12));
    border-color: var(--sm-border-subtle, rgb(255 255 255 / 0.18));
  }
  .sm-native-pill {
    height: 32px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.16));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.1));
    color: var(--sm-ink-1, #f8fafc);
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.01em;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition: background 150ms ease, border-color 150ms ease, transform 150ms ease;
  }
  .sm-native-pill:hover {
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.18));
  }
  .sm-native-pill--open {
    border-color: var(--sm-vibrant, #a855f7);
    background: rgb(168 85 247 / 0.22);
  }
  .sm-native-dot {
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--sm-vibrant, #a855f7);
    box-shadow: 0 0 8px var(--sm-vibrant, #a855f7);
  }
`;

function NavBarControls() {
  const drawerOpen = useSuperMusicStore((s) => s.drawerOpen);
  const commandPaletteOpen = useSuperMusicStore((s) => s.commandPaletteOpen);
  const setDrawerOpen = useSuperMusicStore((s) => s.setDrawerOpen);
  const setCommandPaletteOpen = useSuperMusicStore(
    (s) => s.setCommandPaletteOpen
  );

  return (
    <div className="sm-embed-group">
      <button
        type="button"
        className={`sm-native-icon-btn ${
          commandPaletteOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title="Command Palette (Ctrl+K)"
        onClick={() => setCommandPaletteOpen(!commandPaletteOpen)}
      >
        <Command size={16} />
      </button>

      <button
        type="button"
        className={`sm-native-pill ${drawerOpen ? 'sm-native-pill--open' : ''}`}
        title="SuperMusic Studio (Alt+S)"
        onClick={() => setDrawerOpen(!drawerOpen)}
      >
        <span className="sm-native-dot" />
        <Sparkles size={13} />
        <span>SuperMusic</span>
      </button>
    </div>
  );
}

function PlayerBarControls() {
  const vizEnabled = useSuperMusicStore((s) => s.settings.visualizer.enabled);
  const pipOpen = useSuperMusicStore((s) => s.pipOpen);
  const stageOpen = useSuperMusicStore((s) => s.stageOpen);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);

  return (
    <div className="sm-embed-group" style={{ marginRight: '4px' }}>
      <button
        type="button"
        className={`sm-native-icon-btn ${
          vizEnabled ? 'sm-native-icon-btn--active' : ''
        }`}
        title="Toggle Audio Visualizer (Alt+V)"
        onClick={() => updateVisualizer({ enabled: !vizEnabled })}
      >
        <Activity size={17} />
      </button>

      <button
        type="button"
        className={`sm-native-icon-btn ${
          pipOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title="HyperOS Floating Desktop Pill (Alt+P)"
        onClick={() => setPipOpen(!pipOpen)}
      >
        <PictureInPicture2 size={17} />
      </button>

      <button
        type="button"
        className={`sm-native-icon-btn ${
          stageOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title="Maximize Stage with Synced Lyrics (Shift+F)"
        onClick={() => setStageOpen(!stageOpen)}
      >
        <Maximize2 size={17} />
      </button>
    </div>
  );
}

export class YtmNativeEmbeds {
  private navRoot: Root | null = null;
  private navHost: HTMLElement | null = null;
  private barRoot: Root | null = null;
  private barHost: HTMLElement | null = null;
  private pollId: number | null = null;
  private onNav: (() => void) | null = null;
  private destroyed = false;

  start(): void {
    this.mountAll();

    this.onNav = () => {
      if (!this.navHost?.isConnected || !this.barHost?.isConnected) {
        this.mountAll();
      }
    };
    window.addEventListener('yt-navigate-finish', this.onNav);
    window.addEventListener('popstate', this.onNav);

    this.pollId = window.setInterval(() => {
      if (!this.navHost?.isConnected || !this.barHost?.isConnected) {
        this.mountAll();
      }
    }, 2500);
  }

  destroy(): void {
    this.destroyed = true;
    if (this.onNav) {
      window.removeEventListener('yt-navigate-finish', this.onNav);
      window.removeEventListener('popstate', this.onNav);
      this.onNav = null;
    }
    if (this.pollId !== null) {
      window.clearInterval(this.pollId);
    }
    this.navRoot?.unmount();
    this.navHost?.remove();
    this.barRoot?.unmount();
    this.barHost?.remove();
  }

  isMounted(): boolean {
    return Boolean(this.navHost?.isConnected || this.barHost?.isConnected);
  }

  private mountAll(): void {
    if (this.destroyed) return;
    this.ensureNavEmbed();
    this.ensurePlayerBarEmbed();
  }

  private ensureNavEmbed(): void {
    if (this.navHost?.isConnected) return;

    const navRight = document.querySelector<HTMLElement>(
      'ytmusic-nav-bar .right-content'
    );
    if (!navRight) return;

    document.getElementById(NAV_EMBED_ID)?.remove();
    this.navRoot?.unmount();

    const host = document.createElement('span');
    host.id = NAV_EMBED_ID;
    host.style.display = 'inline-flex';
    host.style.alignItems = 'center';

    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = EMBED_CSS;
    const mount = document.createElement('div');
    shadow.append(style, mount);

    navRight.prepend(host);
    const root = createRoot(mount);
    root.render(<NavBarControls />);

    this.navHost = host;
    this.navRoot = root;
  }

  private ensurePlayerBarEmbed(): void {
    if (this.barHost?.isConnected) return;

    const rightControls =
      document.querySelector<HTMLElement>(
        'ytmusic-player-bar .right-controls-buttons'
      ) ??
      document.querySelector<HTMLElement>(
        'ytmusic-player-bar .middle-controls-buttons'
      ) ??
      document.querySelector<HTMLElement>('.ytMusicMiniPlayerRightSection');

    if (!rightControls) return;

    document.getElementById(PLAYERBAR_EMBED_ID)?.remove();
    this.barRoot?.unmount();

    const host = document.createElement('span');
    host.id = PLAYERBAR_EMBED_ID;
    host.style.display = 'inline-flex';
    host.style.alignItems = 'center';

    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = EMBED_CSS;
    const mount = document.createElement('div');
    shadow.append(style, mount);

    rightControls.prepend(host);
    const root = createRoot(mount);
    root.render(<PlayerBarControls />);

    this.barHost = host;
    this.barRoot = root;
  }
}
