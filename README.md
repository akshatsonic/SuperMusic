# SuperMusic

Transform **YouTube Music** into a premium audio & visual platform — featuring cover-matched ambient OKLCH themes, beat-reactive Maximized Stage & Cinema Studio modes, synced lyrics with native YTM fallback, 10-band EQ + DJ Mashup Crossfade, ad-blocking, a beginner-friendly welcome tour, and a borderless **HyperOS Dynamic Island** (both cross-tab in your browser and as a native Windows desktop companion).

---

## Prerequisites

- **Chrome, Brave, Edge, or any Chromium-based browser**
- **Node.js 18+** and **npm** (to build the browser extension)
- *(Optional — for the native Windows Desktop Island)* **Rust toolchain** ([rustup.rs](https://rustup.rs)) + **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 10/11)

---

## 1. Install the Browser Extension

### Step 1: Clone the repository

```bash
git clone https://github.com/madireis/SuperMusic.git
cd SuperMusic
```

### Step 2: Install dependencies & build

```bash
npm install
npm run build
```

This compiles the MV3 extension into `.output/chrome-mv3/`.

### Step 3: Load into Chrome / Brave / Edge

1. Open your browser and go to `chrome://extensions` (or `brave://extensions` / `edge://extensions`).
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the `.output/chrome-mv3` folder inside your cloned `SuperMusic` directory.
5. Open [YouTube Music](https://music.youtube.com) — SuperMusic activates automatically and shows a quick 4-step welcome tour on your first visit.

---

## 2. Install the Native Windows Desktop Island *(Optional)*

The Windows Desktop Island floats 100% framelessly at the top-center of your screen over **any Windows app or borderless fullscreen game**, synced via Windows SMTC and CoreAudio.

### Step 1: Build the companion app

```bash
cd desktop-island
cargo build --release
```

`build.rs` automatically copies `vendor/WebView2Loader.dll` next to the compiled executable.

### Step 2: Run it

Launch:

```text
desktop-island/target/release/SuperMusicIsland.exe
```

*(Keep `WebView2Loader.dll` in the same folder if you move `SuperMusicIsland.exe` elsewhere.)*

### System Tray & Auto-Start

Right-click the purple **EQ** icon in your Windows system tray to:
- **Show / Hide** the island
- Toggle **Auto-Hide When Idle**
- **Snap to Top-Center**
- Enable **Start with Windows**
- **Quit**

---

## Useful Shortcuts *(Customizable in Tools)*

All default shortcuts use `Shift` so they never hijack Chrome/Edge menus, the address bar, or YouTube playback keys. You can remap or disable any shortcut anytime in **Tools -> Keyboard Shortcuts**.

| Shortcut | Action |
| --- | --- |
| `Shift + M` | Open / close SuperMusic Menu |
| `Shift + F` | Toggle Big Lyrics Stage (fullscreen lyrics & visualizer) |
| `Shift + C` | Toggle Cinema Mode (video/cover + foldable Artist Page) |
| `Shift + V` | Toggle 60fps Audio Visualizer |
| `Shift + I` | Toggle Mini Floating Window (Document PiP) |
| `Shift + K` | Open Quick Command Search |
| `Shift + H` | Open Quick Welcome Tour & Help |

---

## Development Scripts

```bash
npm run dev        # Start WXT dev server with hot reload
npm run build      # Production MV3 build (.output/chrome-mv3)
npm run zip        # Package extension as a distributable .zip
npm run typecheck  # TypeScript strict check
npm run test       # Run Vitest unit test suite
```
