import { createRoot, type Root } from 'react-dom/client';
import type { AudioEngine } from '../audio/AudioEngine';
import { AudioEngineContext } from '../overlay/AudioEngineContext';
import {
  ensureShadowPlusJakartaCss,
  UI_FONT_FAMILY,
} from '../../lib/fonts/fontLoader';
import { useSuperMusicStore } from '../../shared/store';
import { YTM_SELECTORS, isGuideCollapsed } from '../dom/ytmSelectors';
import { NativeSettingsPage } from './NativeSettingsPage';

const HOST_ID = 'sm-native-settings-page';
const HOST_STYLE_ID = 'sm-native-settings-host-style';

const GLOBAL_HOST_CSS = /* css */ `
  html[data-sm-settings-page-open="true"] ytmusic-browse-response,
  html[data-sm-settings-page-open="true"] #browse-page {
    display: none !important;
  }
  /* Keep YTM miniplayer video/cover floating cleanly above the Settings page and clickable */
  html[data-sm-settings-page-open="true"] ytmusic-player-page[player-ui-state="MINIPLAYER"],
  html[data-sm-settings-page-open="true"] #player-page[player-ui-state="MINIPLAYER"],
  html[data-sm-settings-page-open="true"] ytmusic-player[player-ui-state="MINIPLAYER"],
  html[data-sm-settings-page-open="true"] #player[player-ui-state="MINIPLAYER"],
  html[data-sm-settings-page-open="true"] ytmusic-app-layout[player-ui-state="MINIPLAYER"] > #player-page,
  html[data-sm-settings-page-open="true"] ytmusic-player-page[player-ui-state="MINIPLAYER"] ytmusic-player {
    z-index: 12 !important;
    pointer-events: auto !important;
  }
  html[data-sm-settings-page-open="true"] ytmusic-player-bar,
  html[data-sm-settings-page-open="true"] #player-bar-background {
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

  .sm-ytm-settings {
    max-width: 1080px;
    margin: 0 auto;
    padding: 24px 48px 180px;
    color: var(--sm-ink-1, #ffffff);
  }
  @media (max-width: 900px) {
    .sm-ytm-settings {
      padding: 20px 20px 44px;
    }
  }

  /* Filter chips — native ytmusic-chip-cloud-renderer style */
  .sm-ytm-chips,
  .sm-ytm-chip-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .sm-ytm-chips {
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
    transition: background 140ms ease, color 140ms ease;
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

  /* Page Header */
  .sm-ytm-header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 28px;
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
    gap: 7px;
    cursor: pointer;
    transition: opacity 140ms ease, background 140ms ease;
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
    border-color: var(--sm-border-subtle, rgb(255 255 255 / 0.16));
    color: var(--sm-ink-2, rgb(255 255 255 / 0.8));
  }
  .sm-ytm-btn--text:hover {
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.1));
    color: var(--sm-ink-1, #ffffff);
  }

  .sm-ytm-update {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    margin-bottom: 24px;
    border-radius: 12px;
    text-decoration: none;
    color: var(--sm-ink-1, #ffffff);
    background: color-mix(in srgb, var(--sm-accent, #e2e8f0) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--sm-accent, #e2e8f0) 45%, transparent);
    font-size: 14px;
  }

  /* Sections */
  .sm-ytm-sections {
    display: flex;
    flex-direction: column;
    gap: 36px;
  }
  .sm-ytm-section {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .sm-ytm-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .sm-ytm-section-title {
    margin: 0;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: var(--sm-ink-1, #ffffff);
  }

  /* Performance Profile Grid */
  .sm-ytm-profile-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 720px) {
    .sm-ytm-profile-grid {
      grid-template-columns: 1fr;
    }
  }
  .sm-ytm-custom-badge {
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.14));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-2, rgb(255 255 255 / 0.72));
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  /* Card Grid */
  .sm-ytm-card-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 900px) {
    .sm-ytm-card-grid {
      grid-template-columns: repeat(auto-fit, minmax(156px, 1fr));
    }
  }
  .sm-ytm-card {
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.1));
    background: var(--sm-surface-1, rgb(255 255 255 / 0.04));
    color: var(--sm-ink-1, #ffffff);
    text-align: left;
    display: flex;
    flex-direction: column;
    gap: 4px;
    cursor: pointer;
    transition: background 140ms ease, border-color 140ms ease;
  }
  .sm-ytm-card:hover {
    background: var(--sm-hover-bg, rgb(255 255 255 / 0.1));
  }
  .sm-ytm-card--active {
    border-color: color-mix(in srgb, var(--sm-accent, #e2e8f0) 75%, transparent);
    background: color-mix(in srgb, var(--sm-accent, #e2e8f0) 16%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--sm-accent, #e2e8f0) 35%, transparent);
  }
  .sm-ytm-card-title {
    font-size: 14px;
    font-weight: 700;
  }
  .sm-ytm-card-desc {
    font-size: 12px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
  }

  /* Hairline Settings Rows */
  .sm-ytm-list {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--sm-divider, rgb(255 255 255 / 0.1));
  }
  .sm-ytm-srow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    min-height: 60px;
    padding: 12px 4px;
    border-bottom: 1px solid var(--sm-divider, rgb(255 255 255 / 0.1));
  }
  .sm-ytm-srow-text {
    min-width: 0;
  }
  .sm-ytm-srow-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-ytm-srow-sub {
    margin-top: 2px;
    font-size: 13px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.64));
  }
  .sm-ytm-srow-ctrl {
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  /* Switch */
  .sm-ytm-switch {
    position: relative;
    width: 42px;
    height: 24px;
    border-radius: 999px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.2));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.12));
    cursor: pointer;
    padding: 0;
    transition: background 150ms ease, border-color 150ms ease;
  }
  .sm-ytm-switch--on {
    background: var(--sm-accent, #e2e8f0);
    border-color: transparent;
  }
  .sm-ytm-switch-knob {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: #ffffff;
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.35);
    transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .sm-ytm-switch--on .sm-ytm-switch-knob {
    transform: translateX(18px);
    background: var(--sm-accent-ink, #09090b);
  }

  /* Slider */
  .sm-ytm-range {
    width: 180px;
    accent-color: var(--sm-accent, #e2e8f0);
    cursor: pointer;
  }

  /* 10-band EQ */
  .sm-ytm-eq {
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 8px;
    padding: 16px 14px;
    border-radius: 12px;
    background: var(--sm-surface-1, rgb(255 255 255 / 0.04));
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.1));
  }
  .sm-ytm-eq-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .sm-ytm-eq-val,
  .sm-ytm-eq-freq {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
  }
  .sm-ytm-eq-slider {
    writing-mode: vertical-lr;
    direction: rtl;
    height: 110px;
    accent-color: var(--sm-accent, #e2e8f0);
    cursor: pointer;
  }

  /* Tools & Quick Actions */
  .sm-ytm-timer-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.78));
  }
  .sm-ytm-tool-box {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .sm-ytm-action-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
  }
  .sm-ytm-action-btn {
    height: 44px;
    padding: 0 16px;
    border-radius: 10px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    background: var(--sm-surface-1, rgb(255 255 255 / 0.05));
    color: var(--sm-ink-1, #ffffff);
    font-size: 13.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    transition: background 140ms ease;
  }
  .sm-ytm-action-btn:hover {
    background: var(--sm-hover-bg, rgb(255 255 255 / 0.12));
  }
  .sm-ytm-discord-box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--sm-surface-1, rgb(255 255 255 / 0.04));
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.1));
  }
  .sm-ytm-discord-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sm-ytm-input {
    height: 36px;
    width: 210px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.14));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-1, #ffffff);
    font-size: 13.5px;
    outline: none;
  }
  .sm-ytm-input:focus {
    border-color: var(--sm-accent, #e2e8f0);
  }
  .sm-ytm-footer-links {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  /* Shared inner widget styles used by LanguageSelector, KeybindControls, ReviewPromptBanner, SupportLinksCard */
  .sm-section-label {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.55));
    margin-bottom: 6px;
  }
  .sm-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 0;
  }
  .sm-row-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .sm-row-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-row-sub {
    font-size: 12.5px;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.65));
  }
  .sm-select {
    height: 36px;
    min-width: 150px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.14));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-1, #ffffff);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    outline: none;
  }
  .sm-select option {
    background: var(--sm-surface-1, #141418);
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-toggle {
    position: relative;
    width: 38px;
    height: 22px;
    border-radius: 999px;
    border: none;
    background: var(--sm-border-subtle, rgb(255 255 255 / 0.2));
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
    transition: background 150ms ease;
  }
  .sm-toggle--on {
    background: var(--sm-accent, #e4e4e7);
  }
  .sm-toggle-knob {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 16px;
    height: 16px;
    border-radius: 999px;
    background: #ffffff;
    transition: transform 150ms ease, background 150ms ease;
  }
  .sm-toggle--on .sm-toggle-knob {
    transform: translateX(16px);
    background: var(--sm-accent-ink, #09090b);
  }
  .sm-keybind-box {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
    border-radius: 10px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    background: var(--sm-surface-1, rgb(255 255 255 / 0.04));
  }
  .sm-keybind-warn {
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid rgb(248 113 113 / 0.35);
    background: rgb(239 68 68 / 0.12);
    color: #fca5a5;
    font-size: 12.5px;
    font-weight: 500;
  }
  .sm-keybind-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .sm-keybind-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.08));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.04));
  }
  .sm-keybind-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .sm-kbd-btn {
    height: 30px;
    padding: 0 10px;
    border-radius: 6px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.16));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-1, #ffffff);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .sm-kbd-btn:hover {
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.16));
  }
  .sm-kbd-btn--recording {
    border-color: var(--sm-accent-border, var(--sm-accent, #e4e4e7));
    background: var(--sm-accent-soft, rgb(226 232 240 / 0.16));
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-kbd-clear {
    width: 26px;
    height: 26px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: var(--sm-ink-3, rgb(255 255 255 / 0.55));
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }
  .sm-kbd-clear:hover {
    background: var(--sm-hover-bg, rgb(255 255 255 / 0.1));
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-chip {
    height: 32px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-1, #ffffff);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }
  .sm-chip--active {
    background: var(--sm-pill-selected-bg, #ffffff);
    color: var(--sm-pill-selected-ink, #0f0f0f);
    border-color: transparent;
  }
  .sm-action-btn {
    height: 36px;
    padding: 0 14px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.14));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-1, #ffffff);
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    cursor: pointer;
    margin-top: 4px;
  }
  .sm-action-btn:hover {
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.16));
  }
  .sm-review-banner {
    padding: 14px 16px;
    border-radius: 10px;
    border: 1px solid var(--sm-accent-border, rgb(255 255 255 / 0.18));
    background: var(--sm-accent-soft, rgb(255 255 255 / 0.05));
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .sm-review-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .sm-review-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--sm-ink-1, #ffffff);
  }
  .sm-review-desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.72));
  }
  .sm-review-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .sm-tour-btn {
    height: 34px;
    padding: 0 14px;
    border-radius: 999px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.16));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.08));
    color: var(--sm-ink-1, #ffffff);
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }
  .sm-tour-btn:hover {
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.16));
  }
  .sm-tour-btn--primary {
    background: var(--sm-pill-selected-bg, #ffffff);
    color: var(--sm-pill-selected-ink, #09090b);
    border-color: transparent;
  }
  .sm-support-card {
    padding: 16px;
    border-radius: 10px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    background: var(--sm-surface-1, rgb(255 255 255 / 0.04));
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .sm-support-sub {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: var(--sm-ink-2, rgb(255 255 255 / 0.68));
  }
  .sm-support-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .sm-support-btn {
    height: 40px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.14));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.06));
    color: var(--sm-ink-1, #ffffff);
    font-size: 12.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    cursor: pointer;
  }
  .sm-support-btn:hover {
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.14));
  }
  .sm-support-btn--star {
    border-color: var(--sm-accent-border, rgb(255 255 255 / 0.25));
    background: var(--sm-accent-soft, rgb(255 255 255 / 0.1));
  }
  .sm-email-pill {
    width: 100%;
    height: 38px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    background: var(--sm-pill-bg, rgb(255 255 255 / 0.05));
    color: var(--sm-ink-2, rgb(255 255 255 / 0.78));
    font-size: 12.5px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }
  .sm-email-pill:hover {
    color: var(--sm-ink-1, #ffffff);
    border-color: var(--sm-accent-border, rgb(255 255 255 / 0.24));
  }
  .sm-email-copy {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 8px;
    border-radius: 6px;
    background: var(--sm-pill-hover, rgb(255 255 255 / 0.12));
    color: var(--sm-ink-1, #ffffff);
    font-size: 11px;
    font-weight: 600;
  }
  .sm-ytm-tool-box {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 10px;
  }
`;

export class SettingsPageController {
  private host: HTMLElement | null = null;
  private root: Root | null = null;
  private styleEl: HTMLStyleElement | null = null;
  private unsubStore: (() => void) | null = null;
  private guideObserver: MutationObserver | null = null;
  private onResize: (() => void) | null = null;
  private onNavigate: (() => void) | null = null;
  private onGuideClick: ((e: MouseEvent) => void) | null = null;

  constructor(private readonly audioEngine: AudioEngine) {}

  start(): void {
    this.ensureGlobalStyle();
    this.syncVisibility();

    this.unsubStore = useSuperMusicStore.subscribe((state, prev) => {
      if (state.settingsPageOpen !== prev.settingsPageOpen) {
        this.syncVisibility();
      } else if (
        state.settingsPageOpen &&
        state.playerUiState === 'PLAYER_PAGE_OPEN' &&
        prev.playerUiState !== 'PLAYER_PAGE_OPEN'
      ) {
        useSuperMusicStore.getState().setSettingsPageOpen(false);
      } else if (
        state.settingsPageOpen &&
        state.settings.polish.floatingPlayerBar !==
          prev.settings.polish.floatingPlayerBar
      ) {
        this.updateBounds();
      }
    });

    this.onResize = () => {
      if (useSuperMusicStore.getState().settingsPageOpen) {
        this.updateBounds();
      }
    };
    window.addEventListener('resize', this.onResize, { passive: true });

    this.onNavigate = () => {
      if (useSuperMusicStore.getState().settingsPageOpen) {
        useSuperMusicStore.getState().setSettingsPageOpen(false);
      }
    };
    window.addEventListener('yt-navigate-start', this.onNavigate);
    window.addEventListener('popstate', this.onNavigate);

    this.onGuideClick = (e: MouseEvent) => {
      if (!useSuperMusicStore.getState().settingsPageOpen) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('ytmusic-guide-entry-renderer')) {
        useSuperMusicStore.getState().setSettingsPageOpen(false);
      }
    };
    document.addEventListener('click', this.onGuideClick, true);

    const appLayout = document.querySelector<HTMLElement>(
      YTM_SELECTORS.appLayout
    );
    if (appLayout) {
      this.guideObserver = new MutationObserver(() => {
        if (useSuperMusicStore.getState().settingsPageOpen) {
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
    delete document.documentElement.dataset.smSettingsPageOpen;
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
    const open = useSuperMusicStore.getState().settingsPageOpen;
    if (open) {
      document.documentElement.dataset.smSettingsPageOpen = 'true';
      this.mount();
      this.updateBounds();
    } else {
      delete document.documentElement.dataset.smSettingsPageOpen;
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
    root.render(
      <AudioEngineContext.Provider value={this.audioEngine}>
        <NativeSettingsPage />
      </AudioEngineContext.Provider>
    );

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
