#!/bin/bash
# Makes a clean copy of the extension for the Raycast Store PR: only committed files, without scripts/
# and without anything local (node_modules, dist, raycast-env.d.ts).
# Usage: bash scripts/store-copy.sh [dest]   then: cd dest && npm ci && npm run build && npm run publish
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=${1:-../ai-buddy-store}
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first (the copy takes HEAD)."; exit 1; }
[ ! -e "$DEST" ] || { echo "$DEST already exists: remove it or pass another folder."; exit 1; }
mkdir -p "$DEST"
git archive HEAD | tar -x -C "$DEST" --exclude scripts
# Safety net: the old personal proxy host must never reach the Store.
if grep -rIl "cliproxy" "$DEST"; then echo "Private host found in the files above."; exit 1; fi
echo "✓ Store copy in $DEST"
