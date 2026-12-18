import { createRoot, type Root } from 'react-dom/client';
import {
  Activity,
  Clapperboard,
  Command,
  HelpCircle,
  Maximize2,
  PictureInPicture2,
} from 'lucide-react';
import { SuperMusicLogo } from '../../components/SuperMusicLogo';
import {
  ensureShadowPlusJakartaCss,
  UI_FONT_FAMILY,
} from '../../lib/fonts/fontLoader';
import { getShortcutHint } from '../../shared/keybinds';
import { useSuperMusicStore } from '../../shared/store';

const NAV_EMBED_ID = 'sm-nav-embed';
const PLAYERBAR_EMBED_ID = 'sm-playerbar-embed';

const EMBED_CSS = /* css */ `
  :host {
    all: initial;
    display: inline-flex;
    align-items: center;
    font-family: ${UI_FONT_FAMILY} !important;
    -webkit-font-smoothing: antialiased;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
    font-family: inherit !important;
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
  const tourOpen = useSuperMusicStore((s) => s.tourOpen);
  const keybinds = useSuperMusicStore((s) => s.settings.utilities.keybinds);
  const setDrawerOpen = useSuperMusicStore((s) => s.setDrawerOpen);
  const setCommandPaletteOpen = useSuperMusicStore(
    (s) => s.setCommandPaletteOpen
  );
  const setTourOpen = useSuperMusicStore((s) => s.setTourOpen);

  return (
    <div className="sm-embed-group">
      <button
        type="button"
        className={`sm-native-icon-btn ${
          tourOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title={`Welcome Tour & Help${getShortcutHint(keybinds, 'toggleHelp')}`}
        aria-label="Welcome Tour & Help"
        onClick={() => setTourOpen(!tourOpen, 0)}
      >
        <HelpCircle size={16} />
      </button>

      <button
        type="button"
        className={`sm-native-icon-btn ${
          commandPaletteOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title={`Quick Command Search${getShortcutHint(keybinds, 'toggleCommandPalette')}`}
        aria-label="Quick Command Search"
        onClick={() => setCommandPaletteOpen(!commandPaletteOpen)}
      >
        <Command size={16} />
      </button>

      <button
        type="button"
        className={`sm-native-pill ${drawerOpen ? 'sm-native-pill--open' : ''}`}
        title={`Open SuperMusic Menu${getShortcutHint(keybinds, 'toggleDrawer')}`}
        onClick={() => setDrawerOpen(!drawerOpen)}
      >
        <span className="sm-native-dot" />
        <SuperMusicLogo size={16} />
        <span>SuperMusic</span>
      </button>
    </div>
  );
}

function PlayerBarControls() {
  const vizEnabled = useSuperMusicStore((s) => s.settings.visualizer.enabled);
  const cinemaMode = useSuperMusicStore((s) => s.settings.polish.cinemaMode);
  const keybinds = useSuperMusicStore((s) => s.settings.utilities.keybinds);
  const pipOpen = useSuperMusicStore((s) => s.pipOpen);
  const stageOpen = useSuperMusicStore((s) => s.stageOpen);
  const updateVisualizer = useSuperMusicStore((s) => s.updateVisualizer);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const setPipOpen = useSuperMusicStore((s) => s.setPipOpen);
  const setStageOpen = useSuperMusicStore((s) => s.setStageOpen);

  const toggleCinemaMode = () => {
    const next = !cinemaMode;
    updatePolish({ cinemaMode: next });
    const uiState = useSuperMusicStore.getState().playerUiState;
    if (next && (uiState === 'PLAYER_BAR_ONLY' || uiState === 'MINIPLAYER')) {
      document
        .querySelector<HTMLElement>(
          'ytmusic-player-bar .toggle-player-page-button'
        )
        ?.click();
    }
  };

  return (
    <div className="sm-embed-group" style={{ marginRight: '4px' }}>
      <button
        type="button"
        className={`sm-native-icon-btn ${
          vizEnabled ? 'sm-native-icon-btn--active' : ''
        }`}
        title={`Music Visuals${getShortcutHint(keybinds, 'toggleVisualizer')}`}
        onClick={() => updateVisualizer({ enabled: !vizEnabled })}
      >
        <Activity size={17} />
      </button>

      <button
        type="button"
        className={`sm-native-icon-btn ${
          pipOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title={`Mini Floating Window${getShortcutHint(keybinds, 'togglePip')}`}
        onClick={() => setPipOpen(!pipOpen)}
      >
        <PictureInPicture2 size={17} />
      </button>

      <button
        type="button"
        className={`sm-native-icon-btn ${
          cinemaMode ? 'sm-native-icon-btn--active' : ''
        }`}
        title={`Cinema Mode — Video & Artist Info${getShortcutHint(keybinds, 'toggleCinema')}`}
        aria-label={`Cinema Mode${getShortcutHint(keybinds, 'toggleCinema')}`}
        aria-pressed={cinemaMode}
        onClick={toggleCinemaMode}
      >
        <Clapperboard size={17} />
      </button>

      <button
        type="button"
        className={`sm-native-icon-btn ${
          stageOpen ? 'sm-native-icon-btn--active' : ''
        }`}
        title={`Big Lyrics Stage${getShortcutHint(keybinds, 'toggleStage')}`}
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
    const fontCss = ensureShadowPlusJakartaCss(document);
    const style = document.createElement('style');
    style.textContent = `${fontCss}\n${EMBED_CSS}`;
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
    const fontCss = ensureShadowPlusJakartaCss(document);
    const style = document.createElement('style');
    style.textContent = `${fontCss}\n${EMBED_CSS}`;
    const mount = document.createElement('div');
    shadow.append(style, mount);

    rightControls.prepend(host);
    const root = createRoot(mount);
    root.render(<PlayerBarControls />);

    this.barHost = host;
    this.barRoot = root;
  }
}
