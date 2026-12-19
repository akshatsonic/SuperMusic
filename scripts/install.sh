#!/usr/bin/env bash
set -euo pipefail

REPO="madireis/SuperMusic"
BROWSER="chromium"
for arg in "$@"; do
  case "$arg" in
    --firefox) BROWSER="firefox" ;;
    --help|-h)
      echo "Usage: install.sh [--firefox]"
      exit 0
      ;;
  esac
done

OS="$(uname -s)"
if [ "$OS" = "Darwin" ]; then
  INSTALL_DIR="$HOME/Applications/SuperMusic"
else
  INSTALL_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/SuperMusic"
fi

if [ "$BROWSER" = "firefox" ]; then
  ASSET_PATTERN="SuperMusic-.*-Firefox\.zip"
  TARGET_DIR="$INSTALL_DIR/extension-firefox"
else
  ASSET_PATTERN="SuperMusic-.*-Chrome-Brave-Edge-Opera\.zip"
  TARGET_DIR="$INSTALL_DIR/extension"
fi

mkdir -p "$TARGET_DIR"

API_URL="https://api.github.com/repos/$REPO/releases/latest"
if command -v curl >/dev/null 2>&1; then
  DOWNLOAD_URL="$(curl -fsSL "$API_URL" | grep -oE '"browser_download_url": *"[^"]+"' | cut -d'"' -f4 | grep -E "$ASSET_PATTERN" | head -n 1 || true)"
elif command -v wget >/dev/null 2>&1; then
  DOWNLOAD_URL="$(wget -qO- "$API_URL" | grep -oE '"browser_download_url": *"[^"]+"' | cut -d'"' -f4 | grep -E "$ASSET_PATTERN" | head -n 1 || true)"
else
  echo "Error: curl or wget is required."
  exit 1
fi

if [ -z "$DOWNLOAD_URL" ]; then
  echo "Error: Could not find release zip on GitHub ($API_URL)."
  exit 1
fi

TMP_ZIP="$(mktemp -t supermusic.XXXXXX.zip)"
trap 'rm -f "$TMP_ZIP"' EXIT

echo "Downloading SuperMusic from $DOWNLOAD_URL..."
if command -v curl >/dev/null 2>&1; then
  curl -fL --progress-bar "$DOWNLOAD_URL" -o "$TMP_ZIP"
else
  wget -q --show-progress "$DOWNLOAD_URL" -O "$TMP_ZIP"
fi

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

if [ "$OS" = "Darwin" ]; then
  open "$TARGET_DIR" >/dev/null 2>&1 || true
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$TARGET_DIR" >/dev/null 2>&1 || true
fi

echo ""
echo "SuperMusic extracted to: $TARGET_DIR"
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
