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
# Family copy: Provider defaults to Custom (the shared Base URL + Model above) and Raycast asks for the key
# on first launch, as the Store build no longer requires one (it guides to a free Gemini key instead).
node -e '
const fs = require("fs"), p = process.argv[1], j = JSON.parse(fs.readFileSync(p, "utf8"));
const by = (n) => j.preferences.find((x) => x.name === n);
if (!by("provider") || !by("apiKey")) { console.error("pack: provider / apiKey preference not found"); process.exit(1); }
by("provider").default = "custom";
by("apiKey").required = true;
// Raycast keys a local extension by author + name: keep the author family installs were made with,
// so re-running the installer updates AI Buddy in place (key, hotkeys) instead of adding a second copy.
j.author = "hoang_tran";
fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");' "$OUT/app/package.json"
cp scripts/install.sh "$OUT/Install AI Buddy.command"
chmod +x "$OUT/Install AI Buddy.command"
cp scripts/HUONG-DAN-CAI.txt "$OUT/HUONG-DAN-CAI.txt"
(cd share && zip -qr AI-Buddy.zip AI-Buddy)
rm -rf "$OUT"
echo "✓ share/AI-Buddy.zip ($(du -h share/AI-Buddy.zip | cut -f1))"
