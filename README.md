<p align="center">
  <img src="store-assets/promo-marquee-1400x560.png" alt="SuperMusic for YouTube Music" width="100%" />
</p>

<h1 align="center">SuperMusic for YouTube Music</h1>

<p align="center">
  A free browser extension (plus an optional tiny Windows desktop bar) that gives <strong>YouTube Music</strong> better themes, full-screen synced lyrics, Cinema mode, a 10-band equalizer, playlist search &amp; folders, true shuffle, listening stats, ad blocking, and Discord Rich Presence.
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
  <img src="store-assets/05-island-and-popup.png" alt="Floating Top Pill and Menu" width="85%" />
</p>

---

## Everything SuperMusic Does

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

### Listening Stats &amp; Last.fm
- **Stats page in the sidebar:** Click **Stats** right under **Upgrade** in the left menu (or inside the SuperMusic menu) to see your total listening time, today's time, play counts per song, and a 7-day bar chart.
- **Searchable play history:** Look up songs you listened to earlier and click play to jump right back to them.
- **Recap image download:** Export a clean PNG summary card of your top tracks and top artist anytime.
- **Last.fm scrobbling:** Connect your Last.fm account in **Stats → Last.fm** to scrobble tracks automatically.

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

### What You Need
- **Browser:** Chrome, Brave, Edge, Opera, Vivaldi, Chromium (`114+`), or Firefox (`128+`) on **Windows**, **macOS**, or **Linux**
- **Node.js 18+:** [Download Node.js here](https://nodejs.org/) if you don't have it yet

---

### Part 1: Install the Browser Extension (2 Minutes)

**1. Download the code**

Open your terminal (or Command Prompt / PowerShell) and run:

```bash
git clone https://github.com/madireis/SuperMusic.git
cd SuperMusic
```

*(Don't use git? Click the green **Code** button at the top of this page → **Download ZIP**, then unzip it and open a terminal inside that folder.)*

**2. Build the extension**

```bash
npm install
npm run build
```

*Using **Firefox** instead? Run `npm run build:firefox` instead of `npm run build`.*

**3. Add it to your browser**

- **Chrome / Brave / Edge / Opera / Vivaldi:**
  1. Go to `chrome://extensions` *(or `brave://extensions` / `edge://extensions` / `opera://extensions`)* in your address bar.
  2. Turn **Developer mode** ON (top right).
  3. Click **Load unpacked**.
  4. Pick the `.output/chrome-mv3` folder inside `SuperMusic`.
- **Firefox (`128+`):**
  1. Open `about:debugging#/runtime/this-firefox`.
  2. Click **Load Temporary Add-on…** and pick `.output/firefox-mv3/manifest.json`.

**4. Open YouTube Music**

Go to **[music.youtube.com](https://music.youtube.com)** — you'll see the **SuperMusic** button at the top right and a quick 4-step tour.

> **Tip:** To see the Browser Top Mini-Bar on local files (`file://`), go to `chrome://extensions` → **Details** on SuperMusic → turn ON **Allow access to file URLs**.

---

### Part 2: Windows Desktop Pill &amp; Discord Status *(Optional, Windows Only)*

Want the mini pill to float over games and show live album art on Discord?

1. Install **Rust** from [rustup.rs](https://rustup.rs/) (Microsoft WebView2 is already built into Windows 10/11).
2. Build and run it:

```bash
cd desktop-island
cargo build --release
```

3. Double-click `desktop-island/target/release/SuperMusicIsland.exe` *(keep `WebView2Loader.dll` in the same folder if you move the `.exe`)*.
4. Right-click the purple **EQ** icon in your Windows taskbar tray anytime to hide/show it, auto-hide when idle, snap back to top-center, turn Discord status on/off, or start it automatically with Windows.

#### Link Discord (takes 20 seconds)
1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application** → name it **`YouTube Music`** → copy the **Application ID**.
2. Keep `SuperMusicIsland.exe` open.
3. Open **SuperMusic → Tools** → paste the ID into **`Discord App Client ID`** → click **Link RPC**.
4. In Discord: **User Settings → Activity Privacy → Share your detected activities with others** → ON.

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

All your stats, play history, themes, EQ settings, and playlist folders stay on your own device (`chrome.storage.local`). Nothing is tracked or sent anywhere unless you turn on synced lyrics (queries LRCLIB) or Last.fm scrobbling yourself. See [PRIVACY.md](PRIVACY.md).
