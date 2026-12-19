<p align="center">
  <img src="store-assets/promo-marquee-1400x560.png" alt="SuperMusic for YouTube Music" width="100%" />
</p>

<h1 align="center">SuperMusic for YouTube Music</h1>

<p align="center">
  <a href="https://github.com/madireis/SuperMusic/actions/workflows/ci.yml">
    <img src="https://github.com/madireis/SuperMusic/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
</p>

<p align="center">
  A free browser extension (plus an optional tiny Windows desktop bar) that gives <strong>YouTube Music</strong> better themes, full-screen synced lyrics, Cinema mode, a 10-band equalizer, playlist search &amp; folders, true shuffle, listening stats, ad blocking, and Discord Rich Presence.
</p>

<p align="center">
  <sub>Originally built and refined privately before open-sourcing on GitHub.</sub>
</p>

<p align="center">
  <a href="https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Setup-2.3.0.exe"><strong>Download Windows 1-Click Installer (.exe)</strong></a> &nbsp;•&nbsp;
  <a href="https://github.com/madireis/SuperMusic/releases/latest"><strong>All Downloads (Chrome, Brave, Edge, Opera, Firefox)</strong></a>
</p>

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

## Everything SuperMusic Does

> **Feature Tiers:**
> - **Core (always prioritized):** Adaptive cover/video themes, Full-Screen Lyrics Stage (`Shift + F`), Cinema Mode (`Shift + C`), Playlist search / sort / duplicate finder / folders, True Shuffle, and Ad &amp; promo blocker. Each module runs in an isolated error boundary so one YouTube Music DOM change never breaks the rest.
> - **Optional / Extras (best-effort):** 10-band EQ &amp; DJ crossfade/mashup DSP, Listening Stats &amp; Recap PNGs, Top Mini-Bar &amp; PiP mini-window, Windows Desktop Pill (`SuperMusicIsland.exe`), and Discord Rich Presence.

### Look &amp; Themes
- **Colors match your music:** Picks colors from the current song cover (or live music video) and themes the whole YouTube Music page automatically.
- **Theme modes:** Switch between `Ambient`, `OLED Noir` (pure black), `Dynamic`, `Frosted` (light mode), or `Off` (default YouTube Music).
- **UI styles:** Spicetify-inspired looks (`Bloom`, `Comfy`, `Sleek`, `Catppuccin`) with glass playlist boxes, card hover lift, compact rows, and clean rounded text (`Plus Jakarta Sans`).
- **Block ads &amp; clutter:** Skips/blocks ads, removes "Get Music Premium" popups, and lets you hide the Cast button or Thumbs-Down button.
- **Floating player bar:** Turns the bottom play bar into a clean rounded dock.

### Big Views
- **Full-Screen Lyrics Stage (`Shift + F`):** Album art on the left, live scrolling lyrics on the right (synced via LRCLIB, with YouTube Music's own lyrics as backup). Change lyric font, size, alignment, timing offset, or download a shareable lyric quote image.
- **Beat-reactive backgrounds:** Make the background glow, colors, and album art pulse with the bass and energy of the song.
- **Cinema Mode (`Shift + C`):** Shows a large rounded video/cover on top and the artist's full YouTube Music profile below it (top songs, albums, singles, videos, bio, and related artists). Open albums and play tracks right there without leaving Cinema Mode, and switch between featured artists on collab songs.

### Sound &amp; Visualizers
- **1-click sound modes:** `Slowed + Reverb`, `Nightcore`, `Concert Hall`, and `Studio Wide`.
- **10-band equalizer:** Built-in presets (`Normal`, `Bass+`, `Clear Voice`, `Late Night`, `Party`, `Acoustic`) or custom sliders, plus song speed, voice pitch, reverb, and stereo width controls.
- **Smart Volume Normalizer:** Boosts quiet tracks and softens loud peaks so every song plays at a steady volume.
- **Smooth transitions &amp; DJ crossfade:** Fades gently between tracks and overlaps the end of one song into the next.
- **Dancing beat visuals:** 4 live audio visualizers (`Glow Pulse`, `Beat Bars`, `Sound Wave`, `Spinning Rings`).

### Playlists &amp; Shuffle
- **Search inside playlists:** Filter any playlist or your `Up Next` queue instantly by song name or artist.
- **Sort playlists:** Sort by title (A–Z / Z–A), artist, shortest/longest song, or reverse order.
- **Find duplicates:** Spots duplicate songs in your playlist and lets you filter down to them in one click.
- **Sidebar playlist folders:** Create colored folders in the left sidebar to group your playlists together and collapse them.
- **True Shuffle:** Plays every loaded song in your queue in random order before repeating anything (instead of looping the same few songs).

### Listening Stats
- **Stats page in the sidebar:** Click **Stats** right under **Upgrade** in the left menu (or inside the SuperMusic menu) to see your total listening time, today's time, play counts per song, and a 7-day bar chart.
- **Searchable play history:** Look up songs you listened to earlier and click play to jump right back to them.
- **Recap image download:** Export a clean PNG summary card of your top tracks and top artist anytime.

### Floating Mini-Players &amp; Discord
- **Browser Top Mini-Bar:** A small pill at the top-center of every browser tab (even outside YouTube Music) with play/pause, skip, like, progress bar, and scroll-wheel volume.
- **Mini Floating Window (`Shift + I`):** Pops out a small always-on-top Picture-in-Picture player window (Chrome/Brave/Edge/Opera).
- **Windows Desktop Pill (`SuperMusicIsland.exe`):** Optional standalone Windows app that floats on top of any app or borderless fullscreen game without stealing clicks or focus.
- **Discord Rich Presence:** While the Windows Desktop Pill is running, it shows your current song, album art, progress bar, and clickable `Listen on YouTube Music` / `Search Lyrics` buttons on Discord.

### Everyday Tools
- **Quick Command Search (`Shift + K`):** Type to switch themes, turn on effects, or control playback without digging through menus.
- **Sleep Timer:** Pause music after `15m`, `30m`, `45m`, `60m`, or when the current song ends (with optional slow fade-out).
- **Notifications, Shortcuts &amp; Languages:** Optional song-change popups, custom keyboard shortcuts, a quick 4-step welcome tour, and 22 languages.

---

## Easy Installation Guide

No Node.js, Rust, or coding tools needed. Release builds can also be reproduced via GitHub Actions with SHA-256 verification under **[Releases (v2.3.0)](https://github.com/madireis/SuperMusic/releases/tag/v2.3.0)**:

| Platform / Browser | Direct Download |
| --- | --- |
| **Chrome / Brave / Edge / Opera / Vivaldi (Recommended Manual ZIP)** | [**`SuperMusic-2.3.0-Chrome-Brave-Edge-Opera.zip`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.3.0-Chrome-Brave-Edge-Opera.zip) |
| **Firefox (128+)** | [**`SuperMusic-2.3.0-Firefox.zip`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.3.0-Firefox.zip) |
| **Windows 1-Click Installer (Extension + Desktop Pill)** | [**`SuperMusic-Setup-2.3.0.exe`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Setup-2.3.0.exe) |
| **Windows Desktop Pill Only (Portable)** | [**`SuperMusic-Desktop-Island-2.3.0-win64-portable.zip`**](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.3.0-win64-portable.zip) |
| **macOS / Linux Optional Convenience Script** | [**`install.sh`**](https://github.com/madireis/SuperMusic/blob/main/scripts/install.sh) |

> **Heads-up:** Until Chrome Web Store and Firefox Add-ons listings are live, Chrome, Edge, and Brave will show a *"Disable developer mode extensions"* banner on startup for unpacked extensions.

### Option A: Browser Extension ZIP — Windows, macOS &amp; Linux *(Recommended)*

- **Chrome / Brave / Edge / Opera / Vivaldi:**
  1. Download **[SuperMusic-2.3.0-Chrome-Brave-Edge-Opera.zip](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.3.0-Chrome-Brave-Edge-Opera.zip)** and unzip it.
  2. Go to `chrome://extensions` *(or `brave://extensions` / `edge://extensions` / `opera://extensions`)*.
  3. Turn **Developer mode** ON (top right) → click **Load unpacked** → pick the unzipped folder.
- **Firefox (`128+`):**
  1. Download **[SuperMusic-2.3.0-Firefox.zip](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-2.3.0-Firefox.zip)** and unzip it.
  2. Open `about:debugging#/runtime/this-firefox` → click **Load Temporary Add-on…** → pick `manifest.json`.

<details>
<summary>Optional macOS / Linux terminal helper (unrecommended if you prefer manual inspect-first ZIPs)</summary>

You can read [`scripts/install.sh`](https://github.com/madireis/SuperMusic/blob/main/scripts/install.sh) first before running it:

```bash
curl -fsSL https://github.com/madireis/SuperMusic/releases/latest/download/install.sh | bash
```

*(Add `-s -- --firefox` at the end if you use Firefox.)*

</details>

> **Tip:** To see the Browser Top Mini-Bar on local files (`file://`), go to `chrome://extensions` → **Details** on SuperMusic → turn ON **Allow access to file URLs**.

---

### Option B: Windows 1-Click Installer *(Extension + Desktop Pill)*

1. Download **[SuperMusic-Setup-2.3.0.exe](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Setup-2.3.0.exe)** (check its SHA-256 against the release notes) and double-click it.
2. When setup finishes, it launches the **Desktop Pill** and opens your **Browser Extensions** page + the **Extension** folder.
3. Turn **Developer mode** ON (top right), then **drag the highlighted `Extension` folder onto the page** *(or click **Load unpacked** → press `Ctrl+V` → **Enter**)*.
4. Open **[music.youtube.com](https://music.youtube.com)** and click **SuperMusic** at the top right!

> *(Want only the standalone Windows Desktop Pill without the installer? Download [`SuperMusic-Desktop-Island-2.3.0-win64-portable.zip`](https://github.com/madireis/SuperMusic/releases/latest/download/SuperMusic-Desktop-Island-2.3.0-win64-portable.zip), unzip it, and double-click `SuperMusicIsland.exe`.)*

---

### Optional: Link Discord Rich Presence *(Windows Desktop Pill)*

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application** → name it **`YouTube Music`** → copy the **Application ID**.
2. Make sure the Windows Desktop Pill (`SuperMusicIsland.exe`) is running (purple **EQ** icon in your taskbar tray).
3. Open **SuperMusic → Tools** → paste the ID into **`Discord App Client ID`** → click **Link RPC**.
4. In Discord: **User Settings → Activity Privacy → Share your detected activities with others** → ON.

---

<details>
<summary><strong>For Developers: Build from Source</strong></summary>

Requirements: **Node.js 18+** (and **Rust** if building `desktop-island`).

```bash
git clone https://github.com/madireis/SuperMusic.git
cd SuperMusic
npm install
npm run build        # or: npm run build:firefox
```

Load `.output/chrome-mv3` (or `.output/firefox-mv3/manifest.json`) in your browser, and run `npm run release:build` to build all release `.zip`s and `SuperMusic-Setup-2.3.0.exe`.

</details>

---

## Keyboard Shortcuts

Every shortcut can be changed or turned off under **Tools → Keyboard Shortcuts**:

| Shortcut | What it does |
| --- | --- |
| `Shift + M` | Open / close SuperMusic menu |
| `Shift + F` | Open / close Full-Screen Lyrics Stage |
| `Shift + C` | Toggle Cinema Mode |
| `Shift + V` | Turn beat visuals on / off |
| `Shift + I` | Pop out Mini Floating Window |
| `Shift + K` | Open Quick Command Search |
| `Shift + H` | Replay Welcome Tour |

---

## Privacy

All your stats, play history, themes, EQ settings, and playlist folders stay on your own device (`chrome.storage.local`). Nothing is tracked or sent anywhere unless you turn on synced lyrics (queries LRCLIB). See [PRIVACY.md](PRIVACY.md).
