import { useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  ArrowLeft,
  AudioLines,
  ChevronDown,
  Disc3,
  ExternalLink,
  Film,
  Music2,
  Play,
  Shuffle,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  AlbumDetailData,
  ArtistProfileData,
  ArtistRelease,
  TrackArtistCandidate,
} from '../../lib/artist/ytmArtistParser';
import {
  ensureShadowPlusJakartaCss,
  UI_FONT_FAMILY,
} from '../../lib/fonts/fontLoader';
import { safeCall } from '../../shared/safeRun';
import { sendRuntimeMessage, useSuperMusicStore } from '../../shared/store';
import {
  YTM_SELECTORS,
  getVideoElement,
  getVideoIdFromPage,
  syncNativeAvMode,
} from '../dom/ytmSelectors';
import {
  AudioMixerPanel,
  isAudioMixerModified,
} from '../audio/AudioMixerPanel';
import {
  fetchAlbumDetail,
  fetchArtistProfileByBrowseId,
  fetchArtistProfileForCandidate,
  fetchArtistProfileForTrack,
  resolveTrackArtists,
} from './ArtistProfileService';

const MEDIA_HOST_ID = 'sm-cinema-media-host';
const ARTIST_HOST_ID = 'sm-cinema-artist-host';

type ArtistSectionTab = 'all' | 'songs' | 'albums' | 'videos' | 'similar' | 'about';

const CINEMA_MEDIA_CSS = /* css */ `
  :host {
    all: initial;
    font-family: ${UI_FONT_FAMILY} !important;
    -webkit-font-smoothing: antialiased;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
    font-family: inherit;
  }
  button {
    font-family: inherit;
    -webkit-font-smoothing: antialiased;
  }

  .sm-cm-cover-stage {
    position: absolute;
    inset: 0;
    z-index: 6;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 24px;
    background: #0a0a10;
    pointer-events: auto;
  }

  .sm-cm-cover-bg {
    position: absolute;
    inset: -14%;
    width: 128%;
    height: 128%;
    object-fit: cover;
    filter: blur(42px) saturate(145%) brightness(0.55);
    transform: scale(1.06);
    pointer-events: none;
  }

  .sm-cm-cover-scrim {
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at 50% 45%,
      transparent 20%,
      rgb(6 6 12 / 0.62) 100%
    );
    pointer-events: none;
  }

  .sm-cm-cover-card {
    position: relative;
    z-index: 2;
    height: min(82%, 340px);
    aspect-ratio: 1 / 1;
    border-radius: 20px;
    overflow: hidden;
    border: 1px solid rgb(255 255 255 / 0.22);
    box-shadow: 0 18px 44px rgb(0 0 0 / 0.52);
    transition:
      height 420ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sm-cm-cover-stage--expanded .sm-cm-cover-card {
    height: min(74%, 520px);
  }

  .sm-cm-cover-card:hover {
    transform: scale(1.025);
  }

  .sm-cm-cover-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .sm-cm-back-btn {
    position: absolute;
    top: 14px;
    left: 14px;
    z-index: 12;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 38px;
    padding: 0 14px 0 11px;
    border-radius: 999px;
    background: rgb(10 10 16 / 0.72);
    border: 1px solid rgb(255 255 255 / 0.16);
    backdrop-filter: blur(18px) saturate(170%);
    -webkit-backdrop-filter: blur(18px) saturate(170%);
    color: rgb(255 255 255 / 0.9);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: -0.01em;
    cursor: pointer;
    pointer-events: auto;
    transition:
      background 180ms ease,
      color 180ms ease,
      border-color 180ms ease,
      transform 160ms ease;
  }

  .sm-cm-back-btn:hover {
    color: #ffffff;
    background: rgb(24 24 34 / 0.86);
    border-color: rgb(255 255 255 / 0.28);
    transform: translateY(-1px);
  }

  .sm-cm-switcher {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 12;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 4px;
    border-radius: 999px;
    background: rgb(10 10 16 / 0.72);
    border: 1px solid rgb(255 255 255 / 0.16);
    backdrop-filter: blur(18px) saturate(170%);
    -webkit-backdrop-filter: blur(18px) saturate(170%);
    pointer-events: auto;
  }

  .sm-cm-switch-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid transparent;
    background: transparent;
    color: rgb(255 255 255 / 0.74);
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    cursor: pointer;
    transition:
      background 180ms ease,
      color 180ms ease,
      border-color 180ms ease;
  }

  .sm-cm-switch-btn:hover {
    color: #ffffff;
    background: rgb(255 255 255 / 0.1);
  }

  .sm-cm-switch-btn--active {
    background: var(--sm-accent, #e2e8f0);
    color: var(--sm-accent-ink, #09090d);
  }

  .sm-cm-switch-btn--active:hover {
    background: var(--sm-accent, #e2e8f0);
    color: var(--sm-accent-ink, #09090d);
  }
  .sm-cm-switch-sep {
    width: 1px;
    height: 14px;
    margin: 0 2px;
    background: rgb(255 255 255 / 0.16);
    flex-shrink: 0;
  }

  .sm-cm-switch-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--sm-accent, #e2e8f0);
    flex-shrink: 0;
  }

  .sm-cm-switch-btn--active .sm-cm-switch-dot {
    background: var(--sm-accent-ink, #09090d);
  }
`;

const CINEMA_ARTIST_CSS = /* css */ `
  :host {
    all: initial;
    display: block;
    width: 100%;
    height: 100%;
    font-family: ${UI_FONT_FAMILY} !important;
    -webkit-font-smoothing: antialiased;
    --ca-bg: var(--sm-bg-playerbar, rgb(14 14 22 / 0.72));
    --ca-border: var(--sm-border-subtle, rgb(255 255 255 / 0.12));
    --ca-divider: var(--sm-divider, rgb(255 255 255 / 0.08));
    --ca-ink-1: var(--sm-ink-1, #f8fafc);
    --ca-ink-2: var(--sm-ink-2, rgb(241 245 249 / 0.72));
    --ca-ink-3: var(--sm-ink-3, rgb(241 245 249 / 0.48));
    --ca-accent: var(--sm-accent, #e2e8f0);
    --ca-accent-ink: var(--sm-accent-ink, #09090d);
    --ca-accent-soft: var(--sm-accent-soft, rgb(226 232 240 / 0.16));
    --ca-accent-border: var(--sm-accent-border, rgb(226 232 240 / 0.36));
    --ca-tile-bg: var(--sm-pill-bg, rgb(255 255 255 / 0.06));
    --ca-tile-hover: var(--sm-pill-hover, rgb(255 255 255 / 0.14));
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
    font-family: inherit;
  }
  button, a {
    font-family: inherit;
    -webkit-font-smoothing: antialiased;
  }

  .sm-ca-shell {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .sm-ca-shell--collapsed {
    pointer-events: none;
  }

  .sm-ca-fold-clip {
    width: 100%;
    height: 100%;
    border-radius: 24px;
    overflow: hidden;
  }

  .sm-ca-card {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: 24px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--ca-bg, rgb(14 14 22 / 0.72));
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.12));
    backdrop-filter: blur(20px) saturate(165%);
    -webkit-backdrop-filter: blur(20px) saturate(165%);
    box-shadow: none;
    color: var(--ca-ink-1, #f8fafc);
    transition:
      background 420ms ease,
      border-color 300ms ease,
      opacity 260ms ease,
      transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sm-ca-shell--collapsed .sm-ca-card {
    opacity: 0;
    transform: translateY(18px) scale(0.985);
    pointer-events: none;
  }

  .sm-ca-fold-btn {
    position: absolute;
    top: 5px;
    left: 50%;
    transform: translate(-50%, 0);
    z-index: 25;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 22px;
    padding: 0 11px;
    border-radius: 999px;
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.14));
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.08));
    color: var(--ca-ink-2, rgb(241 245 249 / 0.78));
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    cursor: pointer;
    pointer-events: auto;
    white-space: nowrap;
    max-width: 240px;
    transition:
      transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
      height 300ms ease,
      padding 300ms ease,
      background 260ms ease,
      border-color 220ms ease,
      color 220ms ease,
      box-shadow 260ms ease;
  }

  .sm-ca-fold-btn:hover {
    background: var(--ca-tile-hover, rgb(255 255 255 / 0.16));
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.34));
    color: var(--ca-ink-1, #ffffff);
  }

  .sm-ca-fold-btn--collapsed {
    transform: translate(-50%, -46px);
    height: 28px;
    padding: 0 13px;
    font-size: 11.5px;
    background: rgb(10 10 16 / 0.74);
    border-color: rgb(255 255 255 / 0.18);
    color: rgb(255 255 255 / 0.92);
    backdrop-filter: blur(18px) saturate(170%);
    -webkit-backdrop-filter: blur(18px) saturate(170%);
    box-shadow: 0 10px 28px rgb(0 0 0 / 0.42);
  }

  .sm-ca-fold-btn--collapsed:hover {
    transform: translate(-50%, -47px);
    background: rgb(18 18 28 / 0.86);
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.36));
    color: #ffffff;
  }

  .sm-ca-fold-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sm-ca-fold-btn--collapsed .sm-ca-fold-icon {
    transform: rotate(180deg);
  }

  /* Pinned Artist Page Header */
  .sm-ca-top {
    flex-shrink: 0;
    padding: 26px 20px 12px;
    border-bottom: 1px solid var(--ca-divider, rgb(255 255 255 / 0.08));
    display: flex;
    flex-direction: column;
    gap: 11px;
  }

  .sm-ca-header {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .sm-ca-avatar-wrap {
    width: 56px;
    height: 56px;
    border-radius: 16px;
    overflow: hidden;
    flex-shrink: 0;
    border: 1.5px solid var(--ca-accent-border, rgb(255 255 255 / 0.24));
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.08));
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .sm-ca-avatar {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .sm-ca-info {
    flex: 1;
    min-width: 0;
  }

  .sm-ca-kicker {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--ca-accent, #e2e8f0);
    margin-bottom: 1px;
  }

  .sm-ca-name {
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.025em;
    line-height: 1.15;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-ca-sub {
    margin-top: 2px;
    font-size: 12px;
    font-weight: 500;
    color: var(--ca-ink-2, rgb(241 245 249 / 0.72));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-ca-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .sm-ca-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 13px;
    border-radius: 999px;
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.16));
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.08));
    color: var(--ca-ink-1, #ffffff);
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    transition: transform 140ms ease, background 150ms ease, border-color 150ms ease;
  }

  .sm-ca-btn:hover {
    transform: translateY(-1px);
    background: var(--ca-tile-hover, rgb(255 255 255 / 0.16));
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.3));
  }

  .sm-ca-btn--primary {
    background: var(--ca-accent, #ffffff);
    color: var(--ca-accent-ink, #09090d);
    border-color: transparent;
  }

  .sm-ca-btn--primary:hover {
    background: var(--ca-accent, #ffffff);
    color: var(--ca-accent-ink, #09090d);
    filter: brightness(1.06);
  }

  /* Artist Page Section Tabs */
  .sm-ca-tabs {
    display: flex;
    align-items: center;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .sm-ca-tabs::-webkit-scrollbar {
    display: none;
  }

  .sm-ca-tab {
    height: 28px;
    padding: 0 12px;
    border-radius: 999px;
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.12));
    background: transparent;
    color: var(--ca-ink-2, rgb(241 245 249 / 0.72));
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
  }

  .sm-ca-tab:hover {
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.08));
    color: var(--ca-ink-1, #ffffff);
  }

  .sm-ca-tab--active {
    background: var(--ca-accent-soft, rgb(255 255 255 / 0.16));
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.36));
    color: var(--ca-ink-1, #ffffff);
  }

  /* Multi-Artist Switcher Strip */
  .sm-ca-artists-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .sm-ca-artists-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ca-ink-3, rgb(241 245 249 / 0.52));
    margin-right: 2px;
  }

  .sm-ca-artist-pill {
    height: 26px;
    padding: 0 11px;
    border-radius: 999px;
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.14));
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.06));
    color: var(--ca-ink-2, rgb(241 245 249 / 0.8));
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: background 140ms ease, color 140ms ease, border-color 140ms ease, transform 120ms ease;
  }

  .sm-ca-artist-pill:hover {
    background: var(--ca-tile-hover, rgb(255 255 255 / 0.14));
    color: var(--ca-ink-1, #ffffff);
    transform: translateY(-1px);
  }

  .sm-ca-artist-pill--active {
    background: var(--ca-accent, #ffffff);
    border-color: transparent;
    color: var(--ca-accent-ink, #09090d);
  }

  .sm-ca-artist-pill--active:hover {
    background: var(--ca-accent, #ffffff);
    color: var(--ca-accent-ink, #09090d);
  }

  /* Scrollable Artist Page Body */
  .sm-ca-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 16px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 22px;
    scrollbar-width: thin;
    scrollbar-color: var(--ca-border) transparent;
  }

  .sm-ca-scroll::-webkit-scrollbar {
    width: 6px;
  }
  .sm-ca-scroll::-webkit-scrollbar-thumb {
    background: var(--ca-border);
    border-radius: 999px;
  }

  .sm-ca-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .sm-ca-section-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .sm-ca-section-title {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: -0.015em;
    color: var(--ca-ink-1, #ffffff);
  }

  .sm-ca-count {
    font-size: 11px;
    font-weight: 600;
    color: var(--ca-ink-3, rgb(241 245 249 / 0.45));
  }

  /* Top Songs Grid (2 columns on desktop) */
  .sm-ca-songs-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 8px;
  }

  .sm-ca-song-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px 10px;
    border-radius: 13px;
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.08));
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.05));
    color: inherit;
    text-align: left;
    cursor: pointer;
    transition:
      background 150ms ease,
      border-color 150ms ease,
      transform 140ms ease;
  }

  .sm-ca-song-row:hover {
    background: var(--ca-tile-hover, rgb(255 255 255 / 0.12));
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.3));
    transform: translateY(-1px);
  }

  .sm-ca-song-idx {
    width: 18px;
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--ca-ink-3, rgb(241 245 249 / 0.5));
    flex-shrink: 0;
  }

  .sm-ca-song-thumb-wrap {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 9px;
    overflow: hidden;
    flex-shrink: 0;
    background: rgb(255 255 255 / 0.08);
  }

  .sm-ca-song-thumb {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .sm-ca-song-play-badge {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgb(0 0 0 / 0.5);
    color: #ffffff;
    opacity: 0;
    transition: opacity 140ms ease;
  }

  .sm-ca-song-row:hover .sm-ca-song-play-badge {
    opacity: 1;
  }

  .sm-ca-song-meta {
    flex: 1;
    min-width: 0;
  }

  .sm-ca-song-title {
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-ca-song-sub {
    margin-top: 2px;
    font-size: 11px;
    font-weight: 500;
    color: var(--ca-ink-2, rgb(241 245 249 / 0.65));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-ca-song-dur {
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--ca-ink-3, rgb(241 245 249 / 0.55));
    flex-shrink: 0;
  }

  .sm-ca-album-tracks {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  /* Tight, Proportional Albums / Singles Grid (zero empty vertical stretching) */
  .sm-ca-releases-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
    gap: 12px;
    align-items: start;
  }

  .sm-ca-album {
    display: flex;
    flex-direction: column;
    gap: 7px;
    padding: 8px;
    border-radius: 16px;
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.05));
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.09));
    cursor: pointer;
    text-align: left;
    color: inherit;
    transition:
      transform 180ms cubic-bezier(0.22, 1, 0.36, 1),
      background 160ms ease,
      border-color 160ms ease;
  }

  .sm-ca-album:hover {
    transform: translateY(-2px);
    background: var(--ca-tile-hover, rgb(255 255 255 / 0.12));
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.3));
  }

  .sm-ca-album-art-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 11px;
    overflow: hidden;
    background: rgb(255 255 255 / 0.06);
  }

  .sm-ca-album-art {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .sm-ca-album-play {
    position: absolute;
    right: 7px;
    bottom: 7px;
    width: 30px;
    height: 30px;
    border-radius: 999px;
    border: none;
    background: var(--ca-accent, #ffffff);
    color: var(--ca-accent-ink, #09090d);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transform: translateY(4px) scale(0.92);
    cursor: pointer;
    transition: opacity 160ms ease, transform 160ms ease;
  }

  .sm-ca-album:hover .sm-ca-album-play {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  .sm-ca-album-title {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sm-ca-album-sub {
    font-size: 10.5px;
    font-weight: 500;
    color: var(--ca-ink-2, rgb(241 245 249 / 0.64));
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Music Videos Widescreen 16:9 Grid */
  .sm-ca-videos-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 12px;
    align-items: start;
  }

  .sm-ca-video-thumb-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 11px;
    overflow: hidden;
    background: rgb(255 255 255 / 0.06);
  }

  /* Similar Artists Circular Cards */
  .sm-ca-similar-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
    gap: 12px;
    align-items: start;
  }

  .sm-ca-similar-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    padding: 10px 8px;
    border-radius: 16px;
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.05));
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.09));
    cursor: pointer;
    text-align: center;
    color: inherit;
    transition: transform 160ms ease, background 150ms ease, border-color 150ms ease;
  }

  .sm-ca-similar-card:hover {
    transform: translateY(-2px);
    background: var(--ca-tile-hover, rgb(255 255 255 / 0.12));
    border-color: var(--ca-accent-border, rgb(255 255 255 / 0.3));
  }

  .sm-ca-similar-avatar {
    width: 72px;
    height: 72px;
    border-radius: 999px;
    object-fit: cover;
    display: block;
    border: 1.5px solid var(--ca-border, rgb(255 255 255 / 0.16));
  }

  .sm-ca-bio-box {
    padding: 14px 16px;
    border-radius: 16px;
    background: var(--ca-tile-bg, rgb(255 255 255 / 0.05));
    border: 1px solid var(--ca-border, rgb(255 255 255 / 0.09));
    font-size: 12.5px;
    line-height: 1.65;
    color: var(--ca-ink-2, rgb(241 245 249 / 0.78));
    white-space: pre-line;
  }

  .sm-ca-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    color: var(--ca-ink-2, rgb(241 245 249 / 0.62));
    font-size: 12.5px;
    font-weight: 600;
    text-align: center;
    padding: 20px;
  }
`;

function CinemaMediaOverlay() {
  const mediaView = useSuperMusicStore((s) => s.settings.polish.cinemaMediaView);
  const artistCollapsed = useSuperMusicStore(
    (s) => s.settings.polish.cinemaArtistCollapsed
  );
  const audio = useSuperMusicStore((s) => s.settings.audio);
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const [mixerOpen, setMixerOpen] = useState(false);
  const mixerModified = isAudioMixerModified(audio);

  const cover = nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;

  const stopPlayerEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const selectView = (next: 'cover' | 'video', e: React.MouseEvent) => {
    e.stopPropagation();
    updatePolish({ cinemaMediaView: next });
    syncNativeAvMode(next);
  };

  return (
    <div
      style={
        {
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        } as React.CSSProperties
      }
    >
      {mediaView === 'cover' && (
        <div
          className={`sm-cm-cover-stage ${
            artistCollapsed ? 'sm-cm-cover-stage--expanded' : ''
          }`}
          onClick={stopPlayerEvent}
          onMouseDown={stopPlayerEvent}
          onPointerDown={stopPlayerEvent}
        >
          {cover && (
            <img
              src={cover}
              alt=""
              className="sm-cm-cover-bg"
              aria-hidden="true"
            />
          )}
          <div className="sm-cm-cover-scrim" />
          <div className="sm-cm-cover-card">
            {cover ? (
              <img
                src={cover}
                alt={nowPlaying.title}
                className="sm-cm-cover-img"
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgb(255 255 255 / 0.08)',
                  color: 'rgb(255 255 255 / 0.5)',
                }}
              >
                <Disc3 size={48} />
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        className="sm-cm-back-btn"
        onMouseDown={stopPlayerEvent}
        onPointerDown={stopPlayerEvent}
        onClick={(e) => {
          e.stopPropagation();
          updatePolish({ cinemaMode: false });
        }}
        title="Exit Cinema Mode (Esc)"
        aria-label="Back to YouTube Music"
      >
        <ArrowLeft size={14} />
        <span>Back</span>
      </button>

      <div
        className="sm-cm-switcher"
        role="group"
        aria-label="Cinema media controls"
        onClick={stopPlayerEvent}
        onMouseDown={stopPlayerEvent}
        onPointerDown={stopPlayerEvent}
      >
        <button
          type="button"
          className={`sm-cm-switch-btn ${
            mixerOpen ? 'sm-cm-switch-btn--active' : ''
          }`}
          aria-pressed={mixerOpen}
          title="Audio Mixer (Pitch, Speed, Reverb, 10-Band EQ)"
          onMouseDown={stopPlayerEvent}
          onPointerDown={stopPlayerEvent}
          onClick={(e) => {
            e.stopPropagation();
            setMixerOpen((v) => !v);
          }}
        >
          <AudioLines size={12} />
          <span>Mixer</span>
          {mixerModified && <span className="sm-cm-switch-dot" aria-hidden="true" />}
        </button>
        <span className="sm-cm-switch-sep" aria-hidden="true" />
        <button
          type="button"
          className={`sm-cm-switch-btn ${
            mediaView === 'cover' ? 'sm-cm-switch-btn--active' : ''
          }`}
          onMouseDown={stopPlayerEvent}
          onPointerDown={stopPlayerEvent}
          onClick={(e) => selectView('cover', e)}
        >
          <Music2 size={12} />
          <span>Cover</span>
        </button>
        <button
          type="button"
          className={`sm-cm-switch-btn ${
            mediaView === 'video' ? 'sm-cm-switch-btn--active' : ''
          }`}
          onMouseDown={stopPlayerEvent}
          onPointerDown={stopPlayerEvent}
          onClick={(e) => selectView('video', e)}
        >
          <Film size={12} />
          <span>Video</span>
        </button>
      </div>

      {mixerOpen && (
        <AudioMixerPanel
          variant="popover"
          onClose={() => setMixerOpen(false)}
        />
      )}
    </div>
  );
}

function CinemaArtistProfileCard() {
  const nowPlaying = useSuperMusicStore((s) => s.nowPlaying);
  const artistCollapsed = useSuperMusicStore(
    (s) => s.settings.polish.cinemaArtistCollapsed
  );
  const updatePolish = useSuperMusicStore((s) => s.updatePolish);

  const [profile, setProfile] = useState<ArtistProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<ArtistSectionTab>('all');
  const [trackArtists, setTrackArtists] = useState<TrackArtistCandidate[]>([]);
  const [selectedArtistIdx, setSelectedArtistIdx] = useState(0);
  const [customArtist, setCustomArtist] = useState<{
    browseId: string;
    name: string;
  } | null>(null);
  const [openedAlbum, setOpenedAlbum] = useState<{
    release: ArtistRelease;
    detail: AlbumDetailData | null;
    loading: boolean;
  } | null>(null);

  const artistKey = nowPlaying.artist.trim();
  const videoId = nowPlaying.videoId || getVideoIdFromPage();

  // Resolve all artists credited on the track whenever song/artist changes
  useEffect(() => {
    setCustomArtist(null);
    setOpenedAlbum(null);
    setSelectedArtistIdx(0);

    if (!artistKey) {
      setTrackArtists([]);
      return;
    }

    let cancelled = false;
    void resolveTrackArtists(artistKey, videoId).then((list) => {
      if (!cancelled) setTrackArtists(list);
    });
    return () => {
      cancelled = true;
    };
  }, [artistKey, videoId]);

  useEffect(() => {
    setActiveTab('all');

    let cancelled = false;
    if (customArtist) {
      setLoading(true);
      void fetchArtistProfileByBrowseId(
        customArtist.browseId,
        customArtist.name
      ).then((data) => {
        if (cancelled) return;
        setProfile(data);
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    const picked = trackArtists[selectedArtistIdx];
    if (picked) {
      setLoading(true);
      void fetchArtistProfileForCandidate(picked).then((data) => {
        if (cancelled) return;
        setProfile(data);
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    if (!artistKey) {
      setProfile(null);
      return;
    }

    setLoading(true);
    void fetchArtistProfileForTrack(artistKey, videoId).then((data) => {
      if (cancelled) return;
      setProfile(data);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [artistKey, videoId, customArtist, trackArtists, selectedArtistIdx]);

  const playDirectly = (
    targetVideoId?: string | null,
    targetPlaylistId?: string | null
  ) => {
    if (!targetVideoId && !targetPlaylistId) return;
    void sendRuntimeMessage({
      type: 'PLAY_YTM_ENDPOINT',
      videoId: targetVideoId ?? null,
      playlistId: targetPlaylistId ?? null,
    });
  };

  const openBrowseInApp = (browseId: string) => {
    void sendRuntimeMessage({
      type: 'PLAY_YTM_ENDPOINT',
      browseId,
    });
  };

  const openAlbumInline = (release: ArtistRelease) => {
    if (!release.browseId) {
      if (release.playlistId) playDirectly(null, release.playlistId);
      return;
    }
    setOpenedAlbum({ release, detail: null, loading: true });
    void fetchAlbumDetail(
      release.browseId,
      release.title,
      release.artworkUrl
    ).then((detail) => {
      setOpenedAlbum((prev) =>
        prev && prev.release.browseId === release.browseId
          ? { ...prev, detail, loading: false }
          : prev
      );
    });
  };

  const selectedCandidate = trackArtists[selectedArtistIdx];
  const displayName =
    profile?.name ||
    customArtist?.name ||
    selectedCandidate?.name ||
    artistKey ||
    'Artist Profile';
  const displayAvatar =
    profile?.avatarUrl || nowPlaying.hiResArtworkUrl || nowPlaying.artworkUrl;

  const hasSongs = Boolean(profile && profile.topSongs.length > 0);
  const hasReleases = Boolean(profile && profile.releases.length > 0);
  const hasVideos = Boolean(profile && profile.videos.length > 0);
  const hasSimilar = Boolean(profile && profile.relatedArtists.length > 0);
  const hasBio = Boolean(profile?.bio);
  const hasAnySection =
    hasSongs || hasReleases || hasVideos || hasSimilar || hasBio;

  const showSection = (sec: Exclude<ArtistSectionTab, 'all'>) =>
    activeTab === 'all' || activeTab === sec;

  const toggleCollapsed = () => {
    const next = !artistCollapsed;
    const host = document.getElementById(ARTIST_HOST_ID);
    if (host) {
      host.dataset.collapsed = next ? 'true' : 'false';
    }
    updatePolish({ cinemaArtistCollapsed: next });
  };

  let cardInner: React.ReactNode;

  // Inline Album / Single View right inside the bottom Cinema card
  if (openedAlbum) {
    const albumArt =
      openedAlbum.detail?.artworkUrl || openedAlbum.release.artworkUrl;
    const albumTitle = openedAlbum.detail?.title || openedAlbum.release.title;
    const albumMeta = [
      openedAlbum.detail?.subtitle || openedAlbum.release.subtitle,
      openedAlbum.detail?.secondSubtitle,
    ]
      .filter(Boolean)
      .join(' • ');
    const albumPlaylistId =
      openedAlbum.detail?.playlistId || openedAlbum.release.playlistId;
    const tracks = openedAlbum.detail?.tracks ?? [];

    cardInner = (
      <>
        <div className="sm-ca-top">
          <div className="sm-ca-header">
            <button
              type="button"
              className="sm-ca-btn"
              onClick={() => setOpenedAlbum(null)}
              title="Back to Artist Page"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>

            <div className="sm-ca-avatar-wrap">
              {albumArt ? (
                <img src={albumArt} alt={albumTitle} className="sm-ca-avatar" />
              ) : (
                <Disc3 size={22} />
              )}
            </div>

            <div className="sm-ca-info">
              <div className="sm-ca-kicker">
                <Disc3 size={10} />
                <span>{openedAlbum.release.kind}</span>
              </div>
              <div className="sm-ca-name">{albumTitle}</div>
              <div className="sm-ca-sub">{albumMeta || displayName}</div>
            </div>

            <div className="sm-ca-header-actions">
              {(albumPlaylistId || tracks[0]?.videoId) && (
                <button
                  type="button"
                  className="sm-ca-btn sm-ca-btn--primary"
                  onClick={() =>
                    playDirectly(
                      tracks[0]?.videoId ?? null,
                      albumPlaylistId ?? tracks[0]?.playlistId ?? null
                    )
                  }
                >
                  <Play size={12} fill="currentColor" />
                  <span>Play</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {openedAlbum.loading ? (
          <div className="sm-ca-empty">
            <Sparkles size={20} />
            <span>Loading album tracks…</span>
          </div>
        ) : tracks.length > 0 ? (
          <div className="sm-ca-scroll">
            <div className="sm-ca-album-tracks">
              {tracks.map((track) => (
                <button
                  key={`${track.videoId ?? track.title}-${track.index}`}
                  type="button"
                  className="sm-ca-song-row"
                  onClick={() =>
                    playDirectly(
                      track.videoId,
                      track.playlistId ?? albumPlaylistId
                    )
                  }
                >
                  <span className="sm-ca-song-idx">{track.index}</span>
                  <div className="sm-ca-song-meta">
                    <div className="sm-ca-song-title">{track.title}</div>
                    {track.subtitle && (
                      <div className="sm-ca-song-sub">{track.subtitle}</div>
                    )}
                  </div>
                  {track.duration && (
                    <span className="sm-ca-song-dur">{track.duration}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="sm-ca-empty">
            <Disc3 size={22} />
            <span>No playable tracks found in this release</span>
          </div>
        )}
      </>
    );
  } else {
    cardInner = (
      <>
      <div className="sm-ca-top">
        <div className="sm-ca-header">
          {customArtist && (
            <button
              type="button"
              className="sm-ca-btn"
              onClick={() => setCustomArtist(null)}
              title="Back to playing artist"
            >
              <ArrowLeft size={13} />
              <span>Back</span>
            </button>
          )}

          <div className="sm-ca-avatar-wrap">
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={displayName}
                className="sm-ca-avatar"
              />
            ) : (
              <Sparkles size={22} />
            )}
          </div>

          <div className="sm-ca-info">
            <div className="sm-ca-kicker">
              <Sparkles size={10} />
              <span>Artist Page</span>
            </div>
            <div className="sm-ca-name">{displayName}</div>
            <div className="sm-ca-sub">
              {profile?.subscribers ||
                (loading
                  ? 'Loading YouTube Music artist page…'
                  : 'YouTube Music Artist')}
            </div>
          </div>

          <div className="sm-ca-header-actions">
            {profile?.shufflePlaylistId && (
              <button
                type="button"
                className="sm-ca-btn sm-ca-btn--primary"
                onClick={() => playDirectly(null, profile.shufflePlaylistId)}
              >
                <Shuffle size={12} />
                <span>Shuffle</span>
              </button>
            )}

            {profile?.browseId && (
              <button
                type="button"
                className="sm-ca-btn"
                onClick={() => openBrowseInApp(profile.browseId)}
              >
                <span>Full Page</span>
                <ExternalLink size={12} />
              </button>
            )}
          </div>
        </div>

        {trackArtists.length > 1 && (
          <div className="sm-ca-artists-bar" role="group" aria-label="Choose artist profile">
            <span className="sm-ca-artists-label">
              <Users size={11} />
              <span>Artists</span>
            </span>
            {trackArtists.map((cand, idx) => {
              const isSelected = !customArtist && idx === selectedArtistIdx;
              return (
                <button
                  key={`${cand.browseId ?? cand.name}-${idx}`}
                  type="button"
                  className={`sm-ca-artist-pill ${
                    isSelected ? 'sm-ca-artist-pill--active' : ''
                  }`}
                  onClick={() => {
                    setCustomArtist(null);
                    setOpenedAlbum(null);
                    setSelectedArtistIdx(idx);
                  }}
                >
                  {cand.name}
                </button>
              );
            })}
          </div>
        )}

        {hasAnySection && (
          <div className="sm-ca-tabs" role="tablist">
            <button
              type="button"
              className={`sm-ca-tab ${
                activeTab === 'all' ? 'sm-ca-tab--active' : ''
              }`}
              onClick={() => setActiveTab('all')}
            >
              Overview
            </button>
            {hasSongs && (
              <button
                type="button"
                className={`sm-ca-tab ${
                  activeTab === 'songs' ? 'sm-ca-tab--active' : ''
                }`}
                onClick={() => setActiveTab('songs')}
              >
                Top Songs ({profile!.topSongs.length})
              </button>
            )}
            {hasReleases && (
              <button
                type="button"
                className={`sm-ca-tab ${
                  activeTab === 'albums' ? 'sm-ca-tab--active' : ''
                }`}
                onClick={() => setActiveTab('albums')}
              >
                Albums &amp; Singles ({profile!.releases.length})
              </button>
            )}
            {hasVideos && (
              <button
                type="button"
                className={`sm-ca-tab ${
                  activeTab === 'videos' ? 'sm-ca-tab--active' : ''
                }`}
                onClick={() => setActiveTab('videos')}
              >
                Videos ({profile!.videos.length})
              </button>
            )}
            {hasSimilar && (
              <button
                type="button"
                className={`sm-ca-tab ${
                  activeTab === 'similar' ? 'sm-ca-tab--active' : ''
                }`}
                onClick={() => setActiveTab('similar')}
              >
                Fans Also Like
              </button>
            )}
            {hasBio && (
              <button
                type="button"
                className={`sm-ca-tab ${
                  activeTab === 'about' ? 'sm-ca-tab--active' : ''
                }`}
                onClick={() => setActiveTab('about')}
              >
                About
              </button>
            )}
          </div>
        )}
      </div>

      {loading && !profile ? (
        <div className="sm-ca-empty">
          <Sparkles size={20} />
          <span>Loading artist top songs, albums &amp; videos…</span>
        </div>
      ) : hasAnySection ? (
        <div className="sm-ca-scroll">
          {/* 1. Top Songs */}
          {hasSongs && showSection('songs') && (
            <section className="sm-ca-section">
              <div className="sm-ca-section-row">
                <span className="sm-ca-section-title">Top Songs</span>
                <span className="sm-ca-count">
                  Click any song to play
                </span>
              </div>
              <div className="sm-ca-songs-grid">
                {profile!.topSongs.map((song, idx) => (
                  <button
                    key={`${song.videoId ?? song.title}-${idx}`}
                    type="button"
                    className="sm-ca-song-row"
                    onClick={() => {
                      if (song.videoId) {
                        playDirectly(song.videoId, song.playlistId);
                      }
                    }}
                  >
                    <span className="sm-ca-song-idx">{idx + 1}</span>
                    <div className="sm-ca-song-thumb-wrap">
                      {song.artworkUrl ? (
                        <img
                          src={song.artworkUrl}
                          alt={song.title}
                          className="sm-ca-song-thumb"
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Music2 size={16} />
                        </div>
                      )}
                      <div className="sm-ca-song-play-badge">
                        <Play size={13} fill="currentColor" />
                      </div>
                    </div>
                    <div className="sm-ca-song-meta">
                      <div className="sm-ca-song-title">{song.title}</div>
                      <div className="sm-ca-song-sub">
                        {song.subtitle || displayName}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 2. Latest Albums & Singles */}
          {hasReleases && showSection('albums') && (
            <section className="sm-ca-section">
              <div className="sm-ca-section-row">
                <span className="sm-ca-section-title">
                  Albums &amp; Singles
                </span>
                <span className="sm-ca-count">
                  {profile!.releases.length} releases
                </span>
              </div>
              <div className="sm-ca-releases-grid">
                {profile!.releases.map((rel, idx) => (
                  <div
                    key={`${rel.browseId ?? rel.title}-${idx}`}
                    role="button"
                    tabIndex={0}
                    className="sm-ca-album"
                    title={`${rel.title}${rel.subtitle ? ` — ${rel.subtitle}` : ''}`}
                    onClick={() => openAlbumInline(rel)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openAlbumInline(rel);
                      }
                    }}
                  >
                    <div className="sm-ca-album-art-wrap">
                      {rel.artworkUrl ? (
                        <img
                          src={rel.artworkUrl}
                          alt={rel.title}
                          className="sm-ca-album-art"
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Disc3 size={26} />
                        </div>
                      )}

                      {rel.playlistId && (
                        <button
                          type="button"
                          className="sm-ca-album-play"
                          title={`Play ${rel.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            playDirectly(null, rel.playlistId);
                          }}
                        >
                          <Play
                            size={13}
                            fill="currentColor"
                            style={{ marginLeft: '1.5px' }}
                          />
                        </button>
                      )}
                    </div>

                    <div className="sm-ca-album-title">{rel.title}</div>
                    <div className="sm-ca-album-sub">
                      {rel.subtitle || rel.kind}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. Music Videos */}
          {hasVideos && showSection('videos') && (
            <section className="sm-ca-section">
              <div className="sm-ca-section-row">
                <span className="sm-ca-section-title">Videos</span>
                <span className="sm-ca-count">
                  {profile!.videos.length} videos
                </span>
              </div>
              <div className="sm-ca-videos-grid">
                {profile!.videos.map((vid, idx) => (
                  <button
                    key={`${vid.videoId ?? vid.title}-${idx}`}
                    type="button"
                    className="sm-ca-album"
                    onClick={() => {
                      if (vid.videoId) playDirectly(vid.videoId, null);
                    }}
                  >
                    <div className="sm-ca-video-thumb-wrap">
                      {vid.artworkUrl ? (
                        <img
                          src={vid.artworkUrl}
                          alt={vid.title}
                          className="sm-ca-album-art"
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Film size={24} />
                        </div>
                      )}
                    </div>
                    <div className="sm-ca-album-title">{vid.title}</div>
                    <div className="sm-ca-album-sub">
                      {vid.subtitle || 'Music Video'}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 4. Fans Might Also Like */}
          {hasSimilar && showSection('similar') && (
            <section className="sm-ca-section">
              <div className="sm-ca-section-row">
                <span className="sm-ca-section-title">
                  Fans Might Also Like
                </span>
              </div>
              <div className="sm-ca-similar-grid">
                {profile!.relatedArtists.map((art, idx) => (
                  <button
                    key={`${art.browseId ?? art.name}-${idx}`}
                    type="button"
                    className="sm-ca-similar-card"
                    onClick={() => {
                      if (art.browseId) {
                        setCustomArtist({
                          browseId: art.browseId,
                          name: art.name,
                        });
                      }
                    }}
                  >
                    {art.avatarUrl ? (
                      <img
                        src={art.avatarUrl}
                        alt={art.name}
                        className="sm-ca-similar-avatar"
                      />
                    ) : (
                      <div
                        className="sm-ca-similar-avatar"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Users size={24} />
                      </div>
                    )}
                    <div
                      className="sm-ca-album-title"
                      style={{ width: '100%' }}
                    >
                      {art.name}
                    </div>
                    {art.subscribers && (
                      <div
                        className="sm-ca-album-sub"
                        style={{ width: '100%' }}
                      >
                        {art.subscribers}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 5. About Artist */}
          {hasBio && showSection('about') && (
            <section className="sm-ca-section">
              <div className="sm-ca-section-row">
                <span className="sm-ca-section-title">About {displayName}</span>
              </div>
              <div className="sm-ca-bio-box">{profile!.bio}</div>
            </section>
          )}
        </div>
      ) : (
        <div className="sm-ca-empty">
          <Disc3 size={22} />
          <span>No linked artist catalog available for this track</span>
        </div>
      )}
      </>
    );
  }

  return (
    <div
      className={`sm-ca-shell ${
        artistCollapsed ? 'sm-ca-shell--collapsed' : ''
      }`}
    >
      <button
        type="button"
        className={`sm-ca-fold-btn ${
          artistCollapsed ? 'sm-ca-fold-btn--collapsed' : ''
        }`}
        onClick={toggleCollapsed}
        aria-expanded={!artistCollapsed}
        aria-label={artistCollapsed ? 'Show Artist Page' : 'Hide Artist Page'}
        title={
          artistCollapsed
            ? 'Show Artist Page'
            : 'Fold down Artist Page & expand video'
        }
      >
        <span className="sm-ca-fold-icon" aria-hidden="true">
          <ChevronDown size={13} />
        </span>
        <span>{artistCollapsed ? 'Show Artist' : 'Hide Artist'}</span>
      </button>

      <div className="sm-ca-fold-clip">
        <div className="sm-ca-card">{cardInner}</div>
      </div>
    </div>
  );
}

export class CinemaStudioController {
  private mediaHost: HTMLDivElement | null = null;
  private mediaRoot: Root | null = null;
  private artistHost: HTMLDivElement | null = null;
  private artistRoot: Root | null = null;
  private unsubStore: (() => void) | null = null;
  private checkTimer: number | null = null;
  private resizeTimer: number | null = null;
  private onNavigate: (() => void) | null = null;

  start(): void {
    this.syncMount();

    this.unsubStore = useSuperMusicStore.subscribe((state, prevState) => {
      if (
        state.settings.polish.cinemaMode !==
          prevState.settings.polish.cinemaMode ||
        state.playerUiState !== prevState.playerUiState
      ) {
        this.syncMount();
      } else if (
        state.settings.polish.cinemaMediaView !==
        prevState.settings.polish.cinemaMediaView
      ) {
        if (
          state.settings.polish.cinemaMode &&
          state.playerUiState === 'PLAYER_PAGE_OPEN' &&
          state.settings.polish.cinemaMediaView === 'video'
        ) {
          syncNativeAvMode('video');
        }
      } else if (
        state.settings.polish.cinemaArtistCollapsed !==
        prevState.settings.polish.cinemaArtistCollapsed
      ) {
        this.syncCollapsedAttr();
        if (this.resizeTimer !== null) {
          window.clearTimeout(this.resizeTimer);
        }
        this.resizeTimer = window.setTimeout(() => {
          this.resizeTimer = null;
          window.dispatchEvent(new Event('resize'));
        }, 440);
      }
    });

    this.onNavigate = () => window.setTimeout(() => this.syncMount(), 250);
    window.addEventListener('yt-navigate-finish', this.onNavigate);

    this.checkTimer = window.setInterval(() => {
      this.syncMount();
    }, 2000);
  }

  destroy(): void {
    this.unsubStore?.();
    if (this.onNavigate) {
      window.removeEventListener('yt-navigate-finish', this.onNavigate);
    }
    if (this.checkTimer !== null) {
      window.clearInterval(this.checkTimer);
      this.checkTimer = null;
    }
    if (this.resizeTimer !== null) {
      window.clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }
    this.unmountAll();
  }

  private syncCollapsedAttr(): void {
    if (!this.artistHost) return;
    const collapsed =
      useSuperMusicStore.getState().settings.polish.cinemaArtistCollapsed;
    this.artistHost.dataset.collapsed = collapsed ? 'true' : 'false';
  }

  private syncMount(): void {
    safeCall('CinemaStudio', 'syncMount', () => {
      const state = useSuperMusicStore.getState();
      const active =
        state.settings.polish.cinemaMode &&
        state.playerUiState === 'PLAYER_PAGE_OPEN';

      if (!active) {
        this.unmountAll();
        return;
      }

      const fontCss = ensureShadowPlusJakartaCss(document);

      const playerBox = document.querySelector<HTMLElement>(
        YTM_SELECTORS.cinemaPlayerBox
      );
      if (playerBox && (!this.mediaHost || !this.mediaHost.isConnected)) {
        document.getElementById(MEDIA_HOST_ID)?.remove();
        const host = document.createElement('div');
        host.id = MEDIA_HOST_ID;
        host.style.cssText =
          'position:absolute;inset:0;z-index:25;pointer-events:none;border-radius:24px;overflow:hidden;';
        const shadow = host.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = `${fontCss}\n${CINEMA_MEDIA_CSS}`;
        shadow.appendChild(style);
        const mount = document.createElement('div');
        mount.style.cssText = 'position:absolute;inset:0;';
        shadow.appendChild(mount);
        playerBox.appendChild(host);
        this.mediaHost = host;
        this.mediaRoot = createRoot(mount);
        this.mediaRoot.render(<CinemaMediaOverlay />);
      }

      const mainPanel = document.querySelector<HTMLElement>(
        YTM_SELECTORS.cinemaMainPanel
      );
      if (mainPanel && (!this.artistHost || !this.artistHost.isConnected)) {
        document.getElementById(ARTIST_HOST_ID)?.remove();
        const host = document.createElement('div');
        host.id = ARTIST_HOST_ID;
        host.dataset.collapsed = state.settings.polish.cinemaArtistCollapsed
          ? 'true'
          : 'false';
        const shadow = host.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = `${fontCss}\n${CINEMA_ARTIST_CSS}`;
        shadow.appendChild(style);
        const mount = document.createElement('div');
        mount.style.cssText = 'width:100%;height:100%;';
        shadow.appendChild(mount);
        mainPanel.appendChild(host);
        this.artistHost = host;
        this.artistRoot = createRoot(mount);
        this.artistRoot.render(<CinemaArtistProfileCard />);
      }

      this.syncCollapsedAttr();
    });
  }

  private unmountAll(): void {
    this.mediaRoot?.unmount();
    this.mediaRoot = null;
    this.mediaHost?.remove();
    this.mediaHost = null;

    this.artistRoot?.unmount();
    this.artistRoot = null;
    this.artistHost?.remove();
    this.artistHost = null;
  }
}
