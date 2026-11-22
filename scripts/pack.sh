#!/bin/bash
# Builds share/AI-Buddy.zip to send to family: the extension + the shared endpoint/model + a
# double-click installer. No keys inside: each person enters their own API key on first launch.
# Usage (from the extension folder): bash scripts/pack.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CONFIG=assets/buddy.config.json
[ -f "$CONFIG" ] || { echo "Missing $CONFIG (copy scripts/buddy.config.example.json and fill it in)"; exit 1; }
node -e '
const c = require("./'"$CONFIG"'");
const missing = ["baseUrl", "model"].filter((k) => !c[k]);
if (missing.length) { console.error("buddy.config.json is missing: " + missing.join(", ")); process.exit(1); }
const keys = Object.keys(c).filter((k) => /key/i.test(k));
if (keys.length) { console.error("Remove keys from buddy.config.json (" + keys.join(", ") + "): users enter their own."); process.exit(1); }'

npx ray lint >/dev/null || { echo "Lint failed: run npx ray lint"; exit 1; }

OUT=share/AI-Buddy
rm -rf share && mkdir -p "$OUT/app"
cp -R src assets package.json package-lock.json tsconfig.json eslint.config.js .prettierrc "$OUT/app/"
cp scripts/install.sh "$OUT/Install AI Buddy.command"
chmod +x "$OUT/Install AI Buddy.command"
cp scripts/HUONG-DAN-CAI.txt "$OUT/HƯỚNG DẪN CÀI.txt"
(cd share && zip -qr AI-Buddy.zip AI-Buddy)
rm -rf "$OUT"
echo "✓ share/AI-Buddy.zip ($(du -h share/AI-Buddy.zip | cut -f1))"
