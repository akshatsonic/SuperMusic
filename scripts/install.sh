#!/usr/bin/env bash
set -euo pipefail

REPO="madireis/SuperMusic"
BROWSER="chromium"
INSTALL_EXTENSION=1
INSTALL_ISLAND=1

for arg in "$@"; do
  case "$arg" in
    --firefox) BROWSER="firefox" ;;
    --no-island) INSTALL_ISLAND=0 ;;
    --island-only) INSTALL_EXTENSION=0 ;;
    --help|-h)
      echo "Usage: install.sh [--firefox] [--no-island] [--island-only]"
      echo ""
      echo "Options:"
      echo "  --firefox      Install the Firefox extension instead of Chrome/Brave/Edge/Opera"
      echo "  --no-island    Skip installing the Linux Desktop Island binary"
      echo "  --island-only  Install only the Linux Desktop Island binary"
      exit 0
      ;;
  esac
done

OS="$(uname -s)"
ARCH="$(uname -m)"
if [ "$OS" = "Darwin" ]; then
  INSTALL_DIR="$HOME/Applications/SuperMusic"
else
  INSTALL_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/SuperMusic"
fi
BIN_DIR="${XDG_BIN_HOME:-$HOME/.local/bin}"

API_URL="https://api.github.com/repos/$REPO/releases/latest"
fetch_text() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$1"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO- "$1"
  else
    echo "Error: curl or wget is required." >&2
    exit 1
  fi
}

download_file() {
  local url="$1"
  local dest="$2"
  if command -v curl >/dev/null 2>&1; then
    curl -fL --progress-bar "$url" -o "$dest"
  else
    wget -q --show-progress "$url" -O "$dest"
  fi
}

RELEASE_JSON="$(fetch_text "$API_URL")"
RELEASE_URLS="$(printf "%s\n" "$RELEASE_JSON" | grep -oE '"browser_download_url": *"[^"]+"' | cut -d'"' -f4 || true)"

TMP_DIR="$(mktemp -d -t supermusic.XXXXXX)"
trap 'rm -rf "$TMP_DIR"' EXIT

TARGET_DIR=""
if [ "$INSTALL_EXTENSION" -eq 1 ]; then
  if [ "$BROWSER" = "firefox" ]; then
    ASSET_PATTERN="SuperMusic-.*-Firefox\.zip"
    TARGET_DIR="$INSTALL_DIR/extension-firefox"
  else
    ASSET_PATTERN="SuperMusic-.*-Chrome-Brave-Edge-Opera\.zip"
    TARGET_DIR="$INSTALL_DIR/extension"
  fi

  DOWNLOAD_URL="$(printf "%s\n" "$RELEASE_URLS" | grep -E "$ASSET_PATTERN" | head -n 1 || true)"
  if [ -z "$DOWNLOAD_URL" ]; then
    echo "Error: Could not find extension release zip on GitHub ($API_URL)."
    exit 1
  fi

  mkdir -p "$TARGET_DIR"
  TMP_ZIP="$TMP_DIR/extension.zip"
  echo "Downloading SuperMusic extension from $DOWNLOAD_URL..."
  download_file "$DOWNLOAD_URL" "$TMP_ZIP"

  rm -rf "${TARGET_DIR:?}"/*
  if command -v unzip >/dev/null 2>&1; then
    unzip -oq "$TMP_ZIP" -d "$TARGET_DIR"
  elif command -v python3 >/dev/null 2>&1; then
    python3 -m zipfile -e "$TMP_ZIP" "$TARGET_DIR"
  else
    echo "Error: unzip or python3 is required to extract $TMP_ZIP."
    exit 1
  fi

  if command -v pbcopy >/dev/null 2>&1; then
    printf "%s" "$TARGET_DIR" | pbcopy
  elif command -v wl-copy >/dev/null 2>&1; then
    printf "%s" "$TARGET_DIR" | wl-copy
  elif command -v xclip >/dev/null 2>&1; then
    printf "%s" "$TARGET_DIR" | xclip -selection clipboard
  elif command -v xsel >/dev/null 2>&1; then
    printf "%s" "$TARGET_DIR" | xsel --clipboard --input
  fi
fi

ISLAND_BIN=""
if [ "$INSTALL_ISLAND" -eq 1 ] && [ "$OS" = "Linux" ]; then
  if [ "$ARCH" = "x86_64" ] || [ "$ARCH" = "amd64" ]; then
    ISLAND_URL="$(printf "%s\n" "$RELEASE_URLS" | grep -E "SuperMusic-Desktop-Island-.*-linux-x86_64\.tar\.gz" | head -n 1 || true)"
    if [ -n "$ISLAND_URL" ]; then
      TMP_TAR="$TMP_DIR/island.tar.gz"
      echo "Downloading SuperMusic Desktop Island from $ISLAND_URL..."
      download_file "$ISLAND_URL" "$TMP_TAR"

      mkdir -p "$BIN_DIR"
      tar -xzf "$TMP_TAR" -C "$TMP_DIR"
      install -m 755 "$TMP_DIR/SuperMusicIsland" "$BIN_DIR/SuperMusicIsland"
      ISLAND_BIN="$BIN_DIR/SuperMusicIsland"

      APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
      mkdir -p "$APPS_DIR"
      cat > "$APPS_DIR/supermusic-island.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=SuperMusic Island
Comment=Frameless HyperOS Dynamic Island for YouTube Music
Exec="$ISLAND_BIN" %u
Terminal=false
Categories=AudioVideo;Audio;Player;
MimeType=x-scheme-handler/supermusic-island;
EOF
      if command -v xdg-mime >/dev/null 2>&1; then
        xdg-mime default supermusic-island.desktop x-scheme-handler/supermusic-island >/dev/null 2>&1 || true
      fi
    else
      echo "Note: Linux Desktop Island binary not found in latest release; skipping."
    fi
  else
    echo "Note: Prebuilt Linux Desktop Island is currently x86_64 only (detected $ARCH); skipping."
  fi
fi

if [ -n "$TARGET_DIR" ]; then
  if [ "$OS" = "Darwin" ]; then
    open "$TARGET_DIR" >/dev/null 2>&1 || true
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$TARGET_DIR" >/dev/null 2>&1 || true
  fi
fi

echo ""
if [ -n "$TARGET_DIR" ]; then
  echo "SuperMusic extension extracted to: $TARGET_DIR"
  if [ "$BROWSER" = "firefox" ]; then
    echo "Next steps (Firefox):"
    echo "  1. Open about:debugging#/runtime/this-firefox"
    echo "  2. Click 'Load Temporary Add-on...' and pick: $TARGET_DIR/manifest.json"
  else
    echo "Next steps (Chrome / Brave / Edge / Opera / Vivaldi):"
    echo "  1. Open chrome://extensions (or brave://extensions / edge://extensions)"
    echo "  2. Turn Developer mode ON (top right)"
    echo "  3. Click 'Load unpacked' and select: $TARGET_DIR"
  fi
fi

if [ -n "$ISLAND_BIN" ]; then
  echo ""
  echo "SuperMusic Desktop Island installed to: $ISLAND_BIN"
  echo "  Run: \"$ISLAND_BIN\" --show   (or launch 'SuperMusic Island' from your app menu)"
fi
