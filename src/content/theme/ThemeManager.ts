import { useSuperMusicStore } from '../../shared/store';
import { AmbientBackdrop } from './AmbientBackdrop';
import { buildPaletteVarsCss, buildStructuralThemeCss } from './themeCss';

const PALETTE_STYLE_ID = 'sm-palette-vars';
const THEME_STYLE_ID = 'sm-theme-css';
const CUSTOM_STYLE_ID = 'sm-custom-css';

export class ThemeManager {
  private paletteStyleEl: HTMLStyleElement | null = null;
  private themeStyleEl: HTMLStyleElement | null = null;
  private customStyleEl: HTMLStyleElement | null = null;
  private backdrop = new AmbientBackdrop();
  private unsubStore: (() => void) | null = null;
  private onVisibilityChange: (() => void) | null = null;
  private mediaQuery: MediaQueryList | null = null;
  private onSchemeChange: (() => void) | null = null;

  start(): void {
    this.applyAll();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      const structuralChanged =
        state.settings.theme !== prevState.settings.theme ||
        state.settings.polish !== prevState.settings.polish ||
        state.playerUiState !== prevState.playerUiState;

      const paletteChanged = state.palette !== prevState.palette;
      const stageChanged = state.stageOpen !== prevState.stageOpen;

      if (structuralChanged) {
        this.applyAll();
      } else if (paletteChanged) {
        // Only update the tiny ~25-line CSS variable block + canvas target (zero full stylesheet re-parse!)
        this.applyPaletteVarsOnly();
        this.backdrop.update(state.settings, state.palette, state.stageOpen);
      } else if (stageChanged) {
        this.backdrop.update(state.settings, state.palette, state.stageOpen);
      }
    });

    this.onVisibilityChange = () => {
      const { settings, palette, stageOpen } = useSuperMusicStore.getState();
      this.backdrop.update(settings, palette, stageOpen);
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.onSchemeChange = () => this.applyAll();
    this.mediaQuery.addEventListener('change', this.onSchemeChange);
  }

  destroy(): void {
    this.unsubStore?.();
    if (this.onVisibilityChange) {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.mediaQuery && this.onSchemeChange) {
      this.mediaQuery.removeEventListener('change', this.onSchemeChange);
    }
    this.paletteStyleEl?.remove();
    this.themeStyleEl?.remove();
    this.customStyleEl?.remove();
    this.backdrop.destroy();
  }

  private applyPaletteVarsOnly(): void {
    const { settings, palette } = useSuperMusicStore.getState();
    if (!this.paletteStyleEl) {
      this.paletteStyleEl = document.createElement('style');
      this.paletteStyleEl.id = PALETTE_STYLE_ID;
      document.head.appendChild(this.paletteStyleEl);
    }
    const nextCss = buildPaletteVarsCss(settings, palette);
    if (this.paletteStyleEl.textContent !== nextCss) {
      this.paletteStyleEl.textContent = nextCss;
    }
  }

  private applyAll(): void {
    const { settings, palette, playerUiState, stageOpen } =
      useSuperMusicStore.getState();

    this.applyPaletteVarsOnly();

    if (!this.themeStyleEl) {
      this.themeStyleEl = document.createElement('style');
      this.themeStyleEl.id = THEME_STYLE_ID;
      document.head.appendChild(this.themeStyleEl);
    }
    const nextThemeCss = buildStructuralThemeCss(settings, playerUiState);
    if (this.themeStyleEl.textContent !== nextThemeCss) {
      this.themeStyleEl.textContent = nextThemeCss;
    }

    if (settings.theme.customCssEnabled && settings.theme.customCss.trim()) {
      if (!this.customStyleEl) {
        this.customStyleEl = document.createElement('style');
        this.customStyleEl.id = CUSTOM_STYLE_ID;
        document.head.appendChild(this.customStyleEl);
      }
      this.customStyleEl.textContent = settings.theme.customCss;
    } else if (this.customStyleEl) {
      this.customStyleEl.textContent = '';
    }

    this.backdrop.update(settings, palette, stageOpen);
  }
}
