#!/bin/bash
# Makes a clean copy of the extension for the Raycast Store PR: only committed files, without scripts/
# and without anything local (node_modules, dist, raycast-env.d.ts).
# Usage: bash scripts/store-copy.sh [dest]
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=${1:-../ai-buddy-store}
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first (the copy takes HEAD)."; exit 1; }
[ ! -e "$DEST" ] || { echo "$DEST already exists: remove it or pass another folder."; exit 1; }
mkdir -p "$DEST"
git archive HEAD | tar -x -C "$DEST" --exclude scripts
# Safety net: the old personal proxy host must never reach the Store.
if grep -rIl "cliproxy" "$DEST"; then echo "Private host found in the files above."; exit 1; fi
# `npm run publish` copies every file in the folder (it does not read .gitignore) and checks git state,
# so the copy is its own small repo with one commit, by the same author as this one.
NAME=$(git config user.name); EMAIL=$(git config user.email)
(cd "$DEST" && git init -q && git add -A && git -c user.name="$NAME" -c user.email="$EMAIL" commit -qm "AI Buddy for the Raycast Store")
echo "✓ Store copy in $DEST (add metadata/ screenshots, then: npm ci && npm run build && rm -rf dist && npm run publish)"
