#!/bin/bash
# AI Buddy installer: double-click "Install AI Buddy.command" (or run: bash install.sh).
# Needs only Raycast. Node.js is downloaded privately into ~/.ai-buddy if missing.
# Running it again updates AI Buddy and keeps hotkeys and settings.
set -euo pipefail

APP_DIR="$HOME/.ai-buddy/app"
NODE_DIR="$HOME/.ai-buddy/node"
NODE_VERSION="v22.12.0"
SRC="$(cd "$(dirname "$0")" && pwd)"

say_step() { printf "\n\033[1;35m▸ %s\033[0m\n" "$1"; }
fail() { printf "\n\033[1;31m✗ %s\033[0m\n" "$1"; read -r -p "Press Enter to close…"; exit 1; }

say_step "Checking Raycast"
[ -d "/Applications/Raycast.app" ] || { open "https://www.raycast.com"; fail "Please install Raycast first (raycast.com), open it once, then run this installer again."; }

say_step "Checking Node.js"
node_ok() { command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ]; }
if ! node_ok; then
  export PATH="$NODE_DIR/bin:$PATH"
  if ! node_ok; then
    ARCH=$([ "$(uname -m)" = "arm64" ] && echo arm64 || echo x64)
    echo "Downloading Node.js $NODE_VERSION ($ARCH)…"
    FILE="node-$NODE_VERSION-darwin-$ARCH.tar.gz"
    TMP="$(mktemp -d)"
    curl -fsSL -o "$TMP/$FILE" "https://nodejs.org/dist/$NODE_VERSION/$FILE" &&
      curl -fsSL -o "$TMP/SHASUMS256.txt" "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt" ||
      fail "Could not download Node.js. Check the internet connection."
    # Only unpack a file that matches the checksum published by nodejs.org.
    (cd "$TMP" && grep " $FILE\$" SHASUMS256.txt | shasum -a 256 -c -) >/dev/null ||
      fail "Node.js download is corrupted (checksum mismatch). Run the installer again."
    mkdir -p "$NODE_DIR"
    tar -xzf "$TMP/$FILE" -C "$NODE_DIR" --strip-components 1
    rm -rf "$TMP"
  fi
fi
echo "Node $(node -v)"

say_step "Copying AI Buddy to $APP_DIR"
mkdir -p "$APP_DIR"
rsync -a --delete --exclude node_modules --exclude "Install AI Buddy.command" "$SRC/app/" "$APP_DIR/"

say_step "Installing (about a minute the first time)"
cd "$APP_DIR"
npm ci --no-audit --no-fund --loglevel=error --update-notifier=false || fail "npm install failed."

say_step "Adding AI Buddy to Raycast"
open -a Raycast
LOG="$(mktemp)"
npx ray develop >"$LOG" 2>&1 &
DEV_PID=$!
for _ in $(seq 1 90); do
  grep -q "built extension" "$LOG" && break
  kill -0 "$DEV_PID" 2>/dev/null || break
  sleep 1
done
pkill -f "ray develop" 2>/dev/null || true
grep -q "built extension" "$LOG" || { cat "$LOG"; fail "Raycast could not load AI Buddy (see the log above)."; }

printf "\n\033[1;32m✓ AI Buddy is installed.\033[0m\n"
cat <<'EOF'

Next, in Raycast:
  1. Type "Buddy Home" and press Enter: Raycast asks for your API key the first time.
  2. Optional hotkeys: Raycast Settings → Extensions → AI Buddy →
     Buddy Translate ⌃⌘T · Buddy Draft Reply ⌃⌘R · Buddy Polish English ⌃⌘E

EOF
read -r -p "Press Enter to close…"
