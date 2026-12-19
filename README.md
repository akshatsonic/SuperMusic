<p align="center">
  <img src="store-assets/promo-marquee-1400x560.png" alt="SuperMusic for YouTube Music" width="100%" />
</p>

<h1 align="center">SuperMusic for YouTube Music</h1>

<p align="center">
  Turn <strong>YouTube Music</strong> into a studio-grade audio &amp; visual music platform — with adaptive OKLCH &amp; Spicetify themes, Cinema Studio mode, beat-reactive synced lyrics, 10-band EQ + DJ Mashup Crossfade + Smart Volume Normalizer, playlist search/sort/folders &amp; True Shuffle, live Stats/Last.fm, a floating HyperOS Dynamic Island, and Discord Rich Presence.
</p>

---

## Showcase

| Cinema Studio Mode | Big Lyrics Stage |
| :---: | :---: |
| ![Cinema Studio Mode](store-assets/01-cinema-studio.png) | ![Big Lyrics Stage](store-assets/02-lyrics-stage.png) |

| 10-Band EQ &amp; Audio Engine | Adaptive OKLCH &amp; Spicetify Themes |
| :---: | :---: |
| ![Audio Equalizer & Effects](store-assets/03-audio-equalizer.png) | ![Adaptive OKLCH Themes](store-assets/04-adaptive-themes.png) |

<p align="center">
  <img src="store-assets/05-island-and-popup.png" alt="HyperOS Dynamic Island & Extension Popup" width="85%" />
</p>

---

## Key Features

- **Adaptive OKLCH &amp; Spicetify Skins:** Cover-matched `Ambient`, `OLED Noir`, `Dynamic`, and `Frosted` themes paired with Spicetify-inspired UI skins (`Bloom`, `Comfy`, `Sleek`, `Catppuccin`) and **Live Video Frame Ambience**.
- **Cinema Studio Mode (`Shift + C`):** Full-width 3/4 view combining a maximized video / hi-res cover switcher with an embedded **Artist Profile** (Top Songs, Albums/Singles, Videos, Related Artists, inline playable album viewer, and multi-artist switcher).
- **Beat-Reactive Stage &amp; Synced Lyrics (`Shift + F`):** Word/line-synced lyrics via LRCLIB with native YouTube Music lyrics fallback, customizable geometric fonts, beat-bouncing artwork, and shareable quote cards.
- **Studio Audio Engine:** 10-band EQ presets, Slowed + Reverb / Nightcore vibe modes, **Smart Loudness Normalizer**, **DJ Mashup Crossfade** (low-pass filter sweep + stereo echo tail), and 60fps canvas visualizers.
- **Playlist &amp; Queue Superpowers:** Native-styled **Search inside playlists**, **Sort** (A–Z, Artist, Duration, Reverse), **Duplicate Finder**, collapsible **Sidebar Playlist Folders**, and unbiased **Fisher-Yates True Shuffle**.
- **Live Listening Stats, Recap PNG &amp; Last.fm:** Dedicated **Stats** tab in the left sidebar (`Upgrade → Stats`), popup, and in-page menu with 7-day charts, searchable play history, downloadable Recap PNG cards, and live Last.fm scrobbling.
- **HyperOS Dynamic Island (Browser + Windows Desktop):** Cross-tab floating top pill in Chrome/Brave/Edge/Opera/Firefox + optional **frameless Windows Desktop Companion** with CoreAudio volume &amp; **Discord Rich Presence**.
- **Ad &amp; Promo Blocker:** Declarative ad-blocking + UI cleanup + custom keyboard shortcuts (`Shift + K` quick command search).

---

## Compatibility

- **Operating Systems:** Windows 10/11, macOS, and Linux *(the browser extension works on all three OSes; the optional `SuperMusicIsland.exe` desktop pill + Discord Rich Presence companion is Windows-only)*.
- **Browsers:** Google Chrome, Brave, Microsoft Edge, Opera, Vivaldi, Chromium (`114+`), and Mozilla Firefox (`128+`).

---

## 1. Install the Browser Extension

### Step 1: Clone &amp; Install Dependencies

Requires **Node.js 18+** and **npm**.

```bash
git clone https://github.com/madireis/SuperMusic.git
cd SuperMusic
npm install
```

### Step 2: Build for Your Browser

```bash
# Chrome, Brave, Edge, Opera, Vivaldi, Chromium (.output/chrome-mv3)
npm run build

# Mozilla Firefox 128+ (.output/firefox-mv3)
npm run build:firefox
```

### Step 3: Load the Extension

- **Chrome / Brave / Edge / Opera / Vivaldi / Chromium:**
  1. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`, `opera://extensions`).
  2. Enable **Developer mode** (top-right toggle).
  3. Click **Load unpacked** and select `.output/chrome-mv3/`.
  4. *(Optional)* Click **Details → Allow access to file URLs** if you want the browser HyperOS Island on local `file://` pages.
- **Mozilla Firefox (`128+`):**
  1. Open `about:debugging#/runtime/this-firefox`.
  2. Click **Load Temporary Add-on…** and select `.output/firefox-mv3/manifest.json`.

Open **[music.youtube.com](https://music.youtube.com)** — SuperMusic activates automatically and launches a short 4-step welcome tour.

---

## 2. Install the Windows Desktop HyperOS Island *(Optional)*

Floats 100% framelessly at top-center over **any Windows app or borderless fullscreen game** via Windows SMTC + CoreAudio, and powers **Discord Rich Presence**.

### Prerequisites
- **Rust toolchain** ([rustup.rs](https://rustup.rs))
- **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 10/11)

### Build &amp; Run

```bash
cd desktop-island
cargo build --release
```

`build.rs` automatically copies `vendor/WebView2Loader.dll` beside the binary. Launch:

```text
desktop-island/target/release/SuperMusicIsland.exe
```

*(Keep `WebView2Loader.dll` in the same folder if you move `SuperMusicIsland.exe` elsewhere.)*

### System Tray Controls
Right-click the purple **EQ** icon in the Windows notification area to:
- **Show / Hide** the island
- Toggle **Auto-Hide When Idle**
- Toggle **Discord Rich Presence**
- **Snap to Top-Center**
- Enable **Start with Windows**
- **Quit**

---

## 3. Setup Integrations *(Optional)*

### Discord Rich Presence (Windows Desktop Island)
Displays **"Listening to &lt;Song Title&gt;"**, high-res album art, live progress bar, and clickable **`Listen on YouTube Music`** / **`Search Lyrics`** buttons on Discord:
1. Open **[discord.com/developers/applications](https://discord.com/developers/applications)** → **New Application** → name it **`YouTube Music`** → copy the **Application ID**.
2. Keep `SuperMusicIsland.exe` running.
3. Open **SuperMusic → Tools** → paste the ID into **`Discord App Client ID`** → click **Link RPC**.
4. Ensure **Discord → User Settings → Activity Privacy → Share your detected activities with others** is enabled.

### Last.fm Scrobbling
1. Open **SuperMusic → Stats → Last.fm** (from the left sidebar `Stats` button, in-page menu, or extension popup).
2. Enter your Last.fm **API Key**, **Shared Secret**, **Username**, and **Password** *(used once to obtain a reusable session token; your password is never stored)* → **Sign In &amp; Save Session**.

---

## Default Keyboard Shortcuts

All defaults use `Shift` so they never hijack Chrome/Edge menus or YouTube player hotkeys. Remap anytime under **Tools → Keyboard Shortcuts**:

| Shortcut | Action |
| --- | --- |
| `Shift + M` | Open / close SuperMusic Menu |
| `Shift + F` | Toggle Big Lyrics Stage |
| `Shift + C` | Toggle Cinema Studio Mode |
| `Shift + V` | Toggle Audio Visualizer |
| `Shift + I` | Toggle Mini Floating Window (Document PiP) |
| `Shift + K` | Open Quick Command Search |
| `Shift + H` | Open Quick Welcome Tour &amp; Help |

---

## Development Scripts

```bash
npm run dev            # Start WXT dev server with hot reload
npm run build          # Production build (.output/chrome-mv3)
npm run build:firefox  # Firefox MV3 build (.output/firefox-mv3)
npm run build:edge     # Edge MV3 build (.output/edge-mv3)
npm run build:opera    # Opera MV3 build (.output/opera-mv3)
npm run build:all      # Build Chrome, Firefox, Edge & Opera targets
npm run zip            # Package distributable extension zip
npm run typecheck      # Strict TypeScript check
npm run test           # Run Vitest unit test suite
```

## Privacy

All listening history, stats, themes, EQ presets, and folders stay strictly **on your device** (`chrome.storage.local`). Read full details in [PRIVACY.md](PRIVACY.md).
