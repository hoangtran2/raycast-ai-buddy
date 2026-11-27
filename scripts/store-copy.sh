#!/bin/bash
# Makes a clean copy of the extension for the Raycast Store PR: only committed files, without the
# family build (scripts/) or local-only files (assets/buddy.config.json is gitignored, so never in it).
# Usage: bash scripts/store-copy.sh [dest]   then: cd dest && npm ci && npm run build && npm run publish
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=${1:-../ai-buddy-store}
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first (the copy takes HEAD)."; exit 1; }
[ ! -e "$DEST" ] || { echo "$DEST already exists: remove it or pass another folder."; exit 1; }
mkdir -p "$DEST"
git archive HEAD | tar -x -C "$DEST" --exclude scripts
grep -rIl "cliproxy\|buddy.config.json" "$DEST" --exclude-dir=node_modules | grep -v "src/llm.ts" && { echo "Unexpected private reference found above."; exit 1; } || true
echo "✓ Store copy in $DEST"
