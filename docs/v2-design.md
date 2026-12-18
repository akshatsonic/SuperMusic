# SuperMusic v2 — Design & Architecture

## Understanding Summary
- **Goal**: Upgrade SuperMusic into a full Spotify/Apple-Music-grade desktop platform on top of YouTube Music (`https://music.youtube.com/*`).
- **Core v2 Capabilities**:
  1. **Maximized Stage (`Shift+F`)**: Full-viewport (`100vw × 100vh`) split layout with hi-res album art & visualizer on the left, time-synced click-to-seek lyrics or live Up-Next Queue on the right, auto-hiding transport scrubber, and optional OS fullscreen.
  2. **Synced Lyrics Engine**: LRCLIB public API (`https://lrclib.net`) with local LRU cache (`chrome.storage.local`) and YouTube Music DOM fallback.
  3. **Document Picture-in-Picture Mini-Player (`Alt+P`)**: Always-on-top floating window via React `createPortal` with live synced 2-line lyric ticker and transport controls (with Side Panel fallback if unsupported).
  4. **Audio Studio Pro**: 10-band EQ (`32Hz–16kHz`), Vibe presets (`Slowed + Reverb`, `Nightcore`, `Concert Hall`, `Studio`, `Normal`), Playback Speed, Pitch preservation toggle, procedural Reverb (`ConvolverNode`), Mid/Side Stereo Width, and Loudness Normalization.
  5. **Spotlight Command Palette (`Ctrl+K`)**: Keyboard-first launcher for themes, audio vibes, EQ, timers, stage, PiP, and playback.
  6. **Lyric Share Cards & Local Listening Stats**: On-device `1080×1350` PNG quote card export + local listening history/top tracks/top artists dashboard.

## Assumptions & NFRs
- **Performance**: 60fps Canvas visualizers and `120ms` lyric highlight ticker run only while the Stage or PiP is visible (`!document.hidden`).
- **Privacy**: Zero backend servers or tracking. Only track title/artist/album/duration are sent to LRCLIB. All listening stats stay in `chrome.storage.local` (capped at top 200 tracks, 100 artists, 30 days).
- **DOM Isolation**: In-page UI uses Shadow DOM (`createShadowRootUi`) with pure `px`-based CSS so YouTube Music's `html { font-size: 10px }` never distorts layout.

## Decision Log
| # | Decision | Alternatives Considered | Rationale |
|---|---|---|---|
| 1 | Build complete v2 suite | Single-feature subset | User requested full premium platform experience |
| 2 | Dedicated `100vw × 100vh` Stage overlay (`Shift+F`) + optional OS fullscreen | Forced OS fullscreen; permanent Player Page hijack | Cleanest visual polish without breaking normal YTM browsing |
| 3 | LRCLIB API + local LRU cache + YTM DOM fallback | YTM DOM only | Millisecond-synced click-to-seek lyrics for broad catalog |
| 4 | Approach A: Unified Shadow-DOM Shell + Headless Engines + React Portal Document PiP | Multi-root micro-UIs; Polymer CSS hijacking | Single focus/Esc stack, instant PiP state sync, zero Polymer fragility |
