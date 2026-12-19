# Privacy Policy for SuperMusic

**Effective Date:** December 19, 2026  
**Contact:** championabood10@gmail.com

## Overview
SuperMusic is a browser extension that enhances YouTube Music (`https://music.youtube.com`) with adaptive visual themes, synced lyrics, Cinema View, real-time Web Audio effects, and cross-tab playback mini-controls. We respect your privacy and designed SuperMusic to operate locally on your device without user accounts, tracking servers, or analytics.

## Data Handled Locally
All settings and preferences — including visual theme and skin choices, 10-band equalizer and audio presets, custom keyboard shortcuts, selected language, sleep timer state, cached lyrics, and listening statistics (top tracks, top artists, and daily listening seconds) — are stored locally in your browser using `chrome.storage.local` and are never uploaded to developer-owned servers. You can clear all local data at any time via **Reset Everything to Defaults** or by uninstalling the extension.

## External Network Requests
SuperMusic makes limited network requests strictly required for its features:
- **lrc.red (`https://lrc.red`) & LRCLIB (`https://lrclib.net`)**: When you play a track, SuperMusic queries these community lyrics providers with only the public track title, artist name, album name, and track duration to fetch word-synced or line-synced lyrics. No personal user identifiers, browser cookies, or listening history are included.
- **YouTube Music & Google Image CDNs (`https://music.youtube.com`, `https://i.ytimg.com`, `https://*.googleusercontent.com`)**: Reads public track/artist metadata and fetches album cover artwork in the extension background worker solely to extract color palettes for adaptive themes and generate offline PNG lyric share cards without CORS canvas restrictions.

## Data Sharing & Selling
SuperMusic does **not** sell, rent, trade, or transfer any user data to third parties, advertisers, or data brokers, and uses no third-party analytics SDKs.

## Permissions Summary
- **`storage`**: Persists settings, cached lyrics metadata, and local listening statistics on-device.
- **`notifications`**: Shows optional desktop song-change notifications when enabled by the user.
- **`tabs`**: Finds/focuses your YouTube Music tab to deliver playback commands from the Popup or Top Mini-Bar.
- **`scripting`**: Mounts the optional cross-tab Top Mini-Bar into eligible open HTTP/HTTPS tabs and triggers native navigation when selecting tracks in Cinema View.
- **`declarativeNetRequest`**: Applies the bundled static `rules/adblock.json` ruleset when the built-in Ad & Promo Blocker toggle is enabled.
- **Host permissions**: Limited to YouTube Music enhancement, cover artwork CORS-safe color extraction, `lrc.red` and LRCLIB lyrics lookups, and the optional cross-tab Top Mini-Bar (`http://*/*`, `https://*/*`).

## Contact
Questions or privacy inquiries: **championabood10@gmail.com**
