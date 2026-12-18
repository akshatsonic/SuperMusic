# SuperMusic HyperOS Island (Windows Companion)

A tiny, 100% frameless HyperOS Dynamic Island floating cleanly at the middle-top of your screen over **any Windows app or borderless fullscreen game** — zero titlebar, zero `music.youtube.com` bar, zero focus stealing.

## Features
- **Windows SMTC Integration**: Reads live Track Title, Artist, Album Art, Playback Status, and Timeline directly from Windows Global System Media Transport Controls (works with YouTube Music in Chrome/Edge/Brave/Firefox, Spotify, etc.).
- **Native Media & Volume Controls**: Play/Pause, Previous, Next, Click-to-Seek scrubber, plus real Windows CoreAudio system volume slider, mute toggle, and mouse-wheel volume HUD.
- **100% Frameless & Click-Through**: Snaps dead-center at the top of your screen (`WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`). Every pixel outside the compact pill is click-through, and clicking controls never steals focus from games or desktop apps.
- **Cover-Matched Ambient Glass**: Extracts dominant album art colors to tint and glow the pill with **Plus Jakarta Sans** embedded offline.
- **System Tray Controls**: Right-click the purple EQ icon in the Windows notification area to **Show/Hide**, toggle **Auto-Hide When Idle**, **Snap to Top-Center**, toggle **Start with Windows**, or **Quit**.

## Run
Double-click `target\release\SuperMusicIsland.exe` (or rebuild anytime with `cargo build --release`).
