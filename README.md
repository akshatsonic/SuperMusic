<p align="center">
  <img src="store-assets/promo-marquee-1400x560.png" alt="SuperMusic for YouTube Music" width="100%" />
</p>

<h1 align="center">SuperMusic for YouTube Music</h1>

<p align="center">
  <a href="https://github.com/madireis/SuperMusic/actions/workflows/ci.yml">
    <img src="https://github.com/madireis/SuperMusic/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  &nbsp;
  <a href="https://github.com/madireis/SuperMusic/releases/tag/v2.5.1">
    <img src="https://img.shields.io/badge/version-2.5.1-white?style=flat" alt="Version 2.5.1" />
  </a>
</p>

<p align="center">
  A free browser extension (plus an optional floating Desktop Pill for <strong>Windows &amp; Linux</strong>) that upgrades <strong>YouTube Music</strong> with matching song colors, full-screen synced lyrics, Cinema mode, a 10-band equalizer, playlist tools, true shuffle, listening stats, ad blocking, and Discord Rich Presence.
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/supermusic-%E2%80%94-premium-yout/dplgmiaecghigpbjlmmjfoojlidkjbim"><strong>Install on Chrome Web Store</strong></a> &nbsp;•&nbsp;
  <a href="https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Setup-2.5.1.exe"><strong>Windows (.exe)</strong></a> &nbsp;•&nbsp;
  <a href="https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.5.1-linux-x86_64.tar.gz"><strong>Linux Desktop Pill</strong></a> &nbsp;•&nbsp;
  <a href="https://github.com/madireis/SuperMusic/releases/latest"><strong>All Downloads (v2.5.1)</strong></a>
</p>

---

## What's New in v2.5.0

- **One clean, matching look:** Rebuilt the popup, welcome screen, settings, and stats pages with a single color system that follows your current song. No more random rainbow colors or mismatched buttons.
- **New `SuperMusic` and `Stats` pages in the left sidebar:** Open both pages straight from YouTube Music's left menu, styled to fit right in with the site. We also removed the old top-right SuperMusic button to keep the navbar clean.
- **PC Performance Profiles &amp; FPS control:** Choose **Low**, **Medium**, or **High** just like a game setting. You can also pick **15, 24, 30, or 60 FPS** to make animations smoother and sharper — or lighter on battery.
- **Simpler Full-Screen Lyrics menu:** One **Lyrics** toggle button, plus one clean **Customize** bar for Scene, Lyrics, Visuals, and Layout. You can now turn off **Circles** and **Bubbles** and tune **Blur** beat effects.
- **Linux Desktop Pill &amp; smarter Discord:** The floating Desktop Pill now works on **Linux** as well as **Windows**. Discord Rich Presence now only shows **YouTube Music** (and ignores regular YouTube).
- **Helpful extras &amp; bug fixes:** Added a **Pitch Shifter** (`-12` to `+12` semitones, works separately from song speed), a quick **Mixer** button inside Stage and Cinema mode, a **Hide Like** button, fixed album covers not loading past the first 15 songs in `Up Next`, fixed black hover play buttons and the black **True Shuffle ON** button, and fixed the mini-player getting stuck behind the Settings and Stats pages.

---

## Screenshots

| Cinema Mode | Full-Screen Lyrics |
| :---: | :---: |
| ![Cinema Mode](store-assets/01-cinema-studio.png) | ![Full-Screen Lyrics](store-assets/02-lyrics-stage.png) |

| Equalizer &amp; Audio Effects | Cover-Matched Themes |
| :---: | :---: |
| ![Equalizer & Audio Effects](store-assets/03-audio-equalizer.png) | ![Cover-Matched Themes](store-assets/04-adaptive-themes.png) |

<p align="center">
  <img src="store-assets/05-island-and-popup.png" alt="Floating Desktop Pill" width="85%" />
</p>

| Desktop HyperIsland | Discord Rich Presence |
| :---: | :---: |
| <img src="store-assets/07-desktop-hyperisland.png" alt="Desktop HyperIsland" /> | <img src="store-assets/06-discord-presence.png" alt="Discord Rich Presence" width="260" /> |

---

## What SuperMusic Does

### Look &amp; Speed
- **Colors match your music:** Picks colors from the current song cover (or live music video) so the whole page changes smoothly when the track changes.
- **Theme modes:** `Ambient`, `OLED Noir` (pure black), `Dynamic`, `Frosted` (light mode), or `Off` (default YouTube Music).
- **UI skins:** `Bloom Glass`, `Comfy Rounded`, `Sleek Studio`, `Catppuccin Velvet`, or `Native Clean`.
- **Performance Profiles &amp; FPS:** Pick `Low`, `Medium`, or `High` (or your own custom FPS: `15` / `24` / `30` / `60`) so the background animation matches your PC.
- **Cleaner player:** Block ads and "Get Premium" popups, turn on a floating bottom player bar, and hide the **Cast**, **Like**, or **Dislike** buttons if you want a minimal bar.

### Big Views
- **Full-Screen Lyrics Stage (`Shift + F`):** Album art on the left, live scrolling lyrics on the right (synced via LRCLIB, with YouTube Music lyrics as backup). Open the **Customize** dock to tweak Scene, Lyrics, Visuals, and Layout, toggle **Circles** / **Bubbles** / **Blur** heat &amp; beat, or save a shareable lyric image.
- **Cinema Mode (`Shift + C`):** Large rounded video or cover on top with the artist's full YouTube Music page below (top songs, albums, singles, videos, bio, and related artists). Play songs right inside Cinema Mode without leaving it.

### Sound &amp; Visualizers
- **1-click sound modes:** `Slowed + Reverb`, `Nightcore`, `Concert Hall`, and `Studio Wide`.
- **Real-time Pitch Shifter:** Raise or lower any song's key from **`-12` to `+12` semitones** (`0.5 st` steps) without changing playback speed — bypassed cleanly at `0 st` so there's zero delay or CPU cost when off.
- **10-band equalizer:** Ready presets (`Normal`, `Bass+`, `Clear Voice`, `Late Night`, `Party`, `Acoustic`) or custom sliders, plus speed, pitch, hall echo, and stereo width controls.
- **Smart Volume Normalizer:** Balances quiet and loud tracks automatically.
- **Smooth transitions &amp; DJ crossfade:** Fades or overlaps one song smoothly into the next.
- **Beat visuals:** 4 reactive styles (`Glow Pulse`, `Beat Bars`, `Sound Wave`, `Spinning Rings`).

### Playlists, Queue &amp; Stats
- **Search, sort &amp; find duplicates:** Quickly search any playlist or your `Up Next` queue, sort tracks, or spot duplicate songs in one click.
- **Sidebar playlist folders:** Group playlists into collapsible colored folders in the left sidebar.
- **True Shuffle:** Plays every loaded song in random order before repeating anything.
- **Listening Stats page:** Click **Stats** in the left sidebar to see total time, today's time, play counts, a 7 / 14 / 30-day activity chart, top artists, searchable history, and a downloadable recap PNG.

### Floating Mini-Players &amp; Discord
- **Browser Top Mini-Bar:** A small pill at the top of every browser tab with play/pause, skip, like, progress bar, and scroll-wheel volume.
- **Mini Floating Window (`Shift + I`):** Pops out a tiny always-on-top Picture-in-Picture window (Chrome, Brave, Edge, Opera).
- **Desktop Pill (`Windows` &amp; `Linux`):** Optional standalone app that floats on top of any app or borderless fullscreen game without stealing clicks.
- **Discord Rich Presence:** While the Desktop Pill is running, it shows your song, cover art, progress bar, and quick buttons on Discord — and **only tracks YouTube Music** (not regular YouTube videos).

### Everyday Tools
- **Quick Command Search (`Shift + K`):** Type to switch themes, turn on effects, or control music fast.
- **Sleep Timer:** Pause after `15m`, `30m`, `45m`, `60m`, or when the song ends.
- **Shortcuts, Tour &amp; Languages:** Custom keyboard shortcuts, a short welcome guide, and 22 languages.

---

## Easy Setup Guide

No coding tools needed. All **v2.5.1** downloads are built by GitHub Actions with SHA-256 checksums on the **[Releases (v2.5.1)](https://github.com/madireis/SuperMusic/releases/tag/v2.5.1)** page:

| What you use | Direct Download |
| --- | --- |
| **Chrome / Brave / Edge / Opera / Vivaldi (Recommended)** | [**`SuperMusic-2.5.1-Chrome-Brave-Edge-Opera.zip`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.5.1-Chrome-Brave-Edge-Opera.zip) |
| **Firefox (128+)** | [**`SuperMusic-2.5.1-Firefox.zip`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.5.1-Firefox.zip) |
| **Windows 1-Click Installer (Extension + Desktop Pill)** | [**`SuperMusic-Setup-2.5.1.exe`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Setup-2.5.1.exe) |
| **Windows Desktop Pill Only (Portable)** | [**`SuperMusic-Desktop-Island-2.5.1-win64-portable.zip`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.5.1-win64-portable.zip) |
| **Linux Desktop Pill (`x86_64`)** | [**`SuperMusic-Desktop-Island-2.5.1-linux-x86_64.tar.gz`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.5.1-linux-x86_64.tar.gz) |

> **Good to know:** Until the store listings are live, Chrome, Brave, and Edge may show a small *"Disable developer mode extensions"* message when you open the browser. That is normal for unpacked extensions.

### 1. Browser Extension (Windows, macOS &amp; Linux)

- **Chrome / Brave / Edge / Opera / Vivaldi:**
  1. Download **[SuperMusic-2.5.1-Chrome-Brave-Edge-Opera.zip](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.5.1-Chrome-Brave-Edge-Opera.zip)** and unzip it.
  2. Open `chrome://extensions` *(or `brave://extensions` / `edge://extensions` / `opera://extensions`)*.
  3. Turn **Developer mode** ON (top right) → click **Load unpacked** → pick the unzipped folder.
  4. Open **[music.youtube.com](https://music.youtube.com)** and click **SuperMusic** or **Stats** in the left sidebar (or click the extension icon in your toolbar).
- **Firefox (`128+`):**
  1. Download **[SuperMusic-2.5.1-Firefox.zip](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.5.1-Firefox.zip)** and unzip it.
  2. Open `about:debugging#/runtime/this-firefox` → click **Load Temporary Add-on…** → select `manifest.json`.

<details>
<summary>Optional macOS / Linux terminal installer</summary>

You can read [`scripts/install.sh`](https://github.com/madireis/SuperMusic/blob/main/scripts/install.sh) first, then run:

```bash
curl -fsSL https://github.com/madireis/SuperMusic/releases/latest/download/install.sh | bash
```

*(Add `-s -- --firefox` at the end if you use Firefox.)*

</details>

### 2. Windows 1-Click Installer *(Extension + Desktop Pill)*

1. Download **[SuperMusic-Setup-2.5.1.exe](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Setup-2.5.1.exe)** and run it.
2. When setup finishes, it starts the **Desktop Pill** and opens your browser's Extensions page + the `Extension` folder.
3. Turn **Developer mode** ON (top right) and drag the `Extension` folder onto the page *(or click **Load unpacked** → paste the path → **Enter**)*.
4. Open **[music.youtube.com](https://music.youtube.com)** and click **SuperMusic** in the left sidebar!

> *(Want only the Windows Desktop Pill? Download [`SuperMusic-Desktop-Island-2.5.1-win64-portable.zip`](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.5.1-win64-portable.zip), unzip it, and run `SuperMusicIsland.exe`.)*

### 3. Linux Desktop Pill *(Optional)*

1. Download **[SuperMusic-Desktop-Island-2.5.1-linux-x86_64.tar.gz](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.5.1-linux-x86_64.tar.gz)** and extract it.
2. Open a terminal in that folder and run:

```bash
chmod +x SuperMusicIsland
./SuperMusicIsland --show
```

### 4. Discord Rich Presence *(Windows &amp; Linux Desktop Pill)*

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application** → name it **`YouTube Music`** → copy the **Application ID**.
2. Make sure the **Desktop Pill** (`SuperMusicIsland`) is running.
3. Open **SuperMusic → Tools** → paste the ID into **`Discord App Client ID`** → click **Link RPC**.
4. In Discord: **User Settings → Activity Privacy → Share your detected activities with others** → ON.

> Only **YouTube Music** (`music.youtube.com`) shows up on Discord — normal YouTube videos are ignored.

---

<details>
<summary><strong>For Developers: Build from Source</strong></summary>

Requirements: **Node.js 18+** (and **Rust** if you want to build `desktop-island`).

```bash
git clone https://github.com/madireis/SuperMusic.git
cd SuperMusic
npm install
npm run build        # or: npm run build:firefox / npm run build:all
```

Load `.output/chrome-mv3` (or `.output/firefox-mv3/manifest.json`) in your browser. Run `npm run release:build` to package the extension `.zip`s and `SuperMusic-Setup-2.5.1.exe`.

For the Linux/Windows Desktop Pill:

```bash
cargo build --release --manifest-path desktop-island/Cargo.toml
```

</details>

---

## Keyboard Shortcuts

Change or turn off any shortcut inside **SuperMusic → Tools → Keyboard Shortcuts**:

| Shortcut | What it does |
| --- | --- |
| `Shift + M` | Open / close SuperMusic menu |
| `Shift + F` | Open / close Full-Screen Lyrics Stage |
| `Shift + C` | Turn Cinema Mode on / off |
| `Shift + V` | Turn beat visuals on / off |
| `Shift + I` | Pop out Mini Floating Window |
| `Shift + K` | Open Quick Command Search |
| `Shift + H` | Replay Welcome Tour |

---

## Privacy

All your stats, history, themes, EQ settings, and playlist folders stay on your own device (`chrome.storage.local`). Nothing is tracked or sent anywhere unless you turn on synced lyrics (which looks up lyrics on LRCLIB). See [PRIVACY.md](PRIVACY.md).
