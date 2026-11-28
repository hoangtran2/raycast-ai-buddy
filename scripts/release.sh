#!/bin/bash
# One step to the Raycast Store: rebuilds the Store copy from HEAD, checks it (lint, build), then
# opens or updates the pull request in raycast/extensions. Run it from this repo: npm run release
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=../ai-buddy-store

# The Store copy is generated: always start from a fresh one.
rm -rf "$DEST"
bash scripts/store-copy.sh "$DEST" >/dev/null
echo "✓ Store copy of $(git rev-parse --short HEAD) in $DEST"

cd "$DEST"
npm ci --silent --no-audit --no-fund
npm run lint
npm run build
rm -rf dist

# publish commits in its own checkout with the global git identity, which may be another account:
# use this repo's identity instead.
NAME=$(git config user.name); EMAIL=$(git config user.email)
echo
echo "Ready to publish as $NAME <$EMAIL>."
read -r -p "Open or update the pull request in raycast/extensions now? [y/N] " answer
[ "$answer" = y ] || [ "$answer" = Y ] || { echo "Not published. The checked copy is in $DEST."; exit 0; }
GIT_AUTHOR_NAME="$NAME" GIT_AUTHOR_EMAIL="$EMAIL" GIT_COMMITTER_NAME="$NAME" GIT_COMMITTER_EMAIL="$EMAIL" \
  npm run publish
