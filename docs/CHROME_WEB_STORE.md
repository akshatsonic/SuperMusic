# Chrome Web Store Publishing Guide — SuperMusic v2.2.0

## 1. Package Artifact
Run from the workspace root:

```bash
npm run typecheck
npm run test
npm run build
npm run zip
```

Upload `.output/supermusic-2.2.0-chrome.zip` in the **Chrome Web Store Developer Dashboard**.

---

## 2. Manifest & Policy Checklist
- **Manifest Version**: MV3 (`manifest_version: 3`, `minimum_chrome_version: "114"`)
- **Name**: `SuperMusic — Premium YouTube Music` (34 / 45 chars; note: consider `"SuperMusic — Studio for YouTube Music"` if reviewers request clearer separation from "YouTube Music Premium")
- **Short Name**: `SuperMusic`
- **Description (`extDesc`)**: 128 / 132 chars (`<= 132` Chrome Web Store hard limit)
- **Icons**: `16x16`, `32x32`, `48x48`, `128x128` PNGs under `icon/`
- **Remote Hosted Code**: None — all scripts, UI styles, fonts (`woff2`), and declarative ad-block rules (`rules/adblock.json`) are statically bundled inside the extension package.
- **First-Run Onboarding**: Opens `/welcome.html` on `chrome.runtime.onInstalled` (`reason === "install"`).

---

## 3. Store Listing Single Purpose & Permission Justifications
Copy these into the Chrome Web Store **Privacy practices** tab:

### Single Purpose Description
> SuperMusic enhances the YouTube Music web player with cover-matched visual themes, Cinema and synced lyrics views, real-time audio effects (10-band equalizer, reverb, crossfade, visualizer), playback customization, ad blocking, and synchronized browser mini-player controls.

### Permission Justifications
- **`storage`**: Persists user preferences (themes, sound equalizer presets, custom keyboard shortcuts, sleep timer state), cached lyrics metadata, and local listening statistics exclusively in `chrome.storage.local`.
- **`notifications`**: Displays optional desktop track-change notifications (`Track Notifications`, disabled by default) with a quick skip button.
- **`tabs`**: Finds and focuses the user's active YouTube Music tab from the Popup, Welcome page, or Mini-Island, and delivers playback commands to that tab.
- **`scripting`**: Mounts the HyperOS Mini-Player Island cleanly into already-open tabs upon install/activation and dispatches native SPA navigation when selecting songs/albums inside Cinema Mode.
- **`declarativeNetRequest`**: Enables the static `rules/adblock.json` ruleset to block YouTube Music ad domains when the user's Ad Blocker toggle is enabled.
- **Host Permissions (`music.youtube.com`, `googleusercontent.com`, `i.ytimg.com`, `lrclib.net`, `http://*/*`, `https://*/*`)**:
  - `music.youtube.com`: Core theme styling, Cinema Mode, AudioContext effects, and player synchronization.
  - `googleusercontent.com`, `i.ytimg.com`: Extracts cover art color palettes in Canvas cleanly without CORS tainting via background image fetches.
  - `lrclib.net`: Fetches time-synced LRC and plain lyrics for the currently playing song.
  - `http://*/*`, `https://*/*`: Displays the user's optional synchronized floating Top Mini-Bar (HyperOS Island) across open browser tabs so playback controls remain accessible while browsing.

### Data Usage Certification
- **Collects personal user data / telemetry?**: **No** (zero analytics, zero tracking, zero ads). All listening history and settings remain local on the user's device in `chrome.storage.local`. Lyrics queries send only non-identifying track title, artist, album, and duration to `lrclib.net` and `music.youtube.com`.

---

## 4. Chrome Web Store Listing Copy (Ready to Paste)
- **Category**: `Productivity` or `Entertainment`
- **Support Email**: `championabood10@gmail.com`

### Store Description (Plain Text — No Markdown)
```text
SuperMusic enhances the YouTube Music web player with cover-matched color themes, a fullscreen synced lyrics stage, Cinema View, real-time audio studio effects, and multi-tab playback controls.

Designed to stay clean and easy to navigate, SuperMusic works out of the box with a 4-step interactive walkthrough and conflict-free keyboard shortcuts.

KEY FEATURES

1. Cover-Matched Visual Themes & UI Skins
• Automatically extracts ambient OKLCH color palettes from the current album art to style backgrounds, cards, and navigation bars with legible contrast.
• Choose from Ambient Glow, OLED Black, Dynamic, Bright Frosted Glass, or Original YouTube Music styling, plus Bloom, Comfy, Sleek, and Catppuccin skin presets.

2. Cinema View & Foldable Artist Bio (Shift + C)
• Combines a widescreen Cover / Video switcher with a collapsible Artist Page drawer below the player and a spaced control bar.
• Includes Back navigation and smooth fold/expand transitions when browsing music on music.youtube.com.

3. Fullscreen Synced Lyrics Stage & Share Cards (Shift + F)
• Opens a focused full-screen view with time-synced LRC lyrics from LRCLIB and automatic fallback to native YouTube Music lyrics.
• Click any lyric line to seek directly to that moment, switch to the Up Next queue tab, or export selected lyric lines as an offline 1080x1350 PNG image card.

4. 10-Band Equalizer, Acoustic Vibes & Audio Visualizer (Shift + V)
• Real-time 10-band parametric equalizer (32 Hz to 16 kHz) with built-in presets (Flat, Bass Boost, Vocal, Late Night, Electronic, Acoustic).
• One-click sound presets including Slowed + Reverb, Nightcore, Concert Hall, and Studio Clean, plus playback speed, pitch, hall reverb, stereo width, loudness normalization, and equal-power track crossfade.
• Four optional real-time audio visualizers synced to beat energy.

5. Multi-Tab Top Mini-Bar & Floating Mini Window (Shift + I)
• Optional Top Mini-Bar stays accessible at the top center of other browser tabs so you can pause, skip tracks, like songs, or jump back to YouTube Music without losing focus.
• Always-on-top Document Picture-in-Picture mini window displays cover art, live synced lyrics, and playback controls in supported browsers.

6. Ad & Promo Filter, Sleep Timer, Stats & 22 Languages
• Declarative request rules and automatic promo skip toggles help keep playback uninterrupted.
• Includes a sleep timer (preset countdown or end of current track), a local listening stats dashboard with JSON/CSV export, a quick Command Palette (Shift + K), and an interactive Welcome Tour (Shift + H).
• Remappable Shift-based shortcuts avoid conflicting with standard browser or video player hotkeys.
• Localized across 22 languages with automatic browser detection and full RTL layout support for Arabic, Persian, and Hebrew.

PRIVACY & PERMISSIONS
SuperMusic has no tracking servers, no analytics, and no behavioral telemetry. Your preferences, themes, shortcuts, and listening stats stay locally in Chrome storage. When lyrics are requested, only the song title, artist, album, and track length are sent to lrclib.net and music.youtube.com.

SUPPORT & FEEDBACK
For bug reports, feature requests, or collaboration inquiries, contact: championabood10@gmail.com

DISCLAIMER
SuperMusic is an independent third-party extension and is not affiliated with, endorsed by, or sponsored by Google LLC or YouTube Music. YouTube Music is a trademark of Google LLC.
```
