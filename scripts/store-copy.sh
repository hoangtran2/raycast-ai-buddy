#!/bin/bash
# Makes the Raycast Store copy of the extension: committed files only, minus what stays in this repo
# (tests, scripts, CI, LICENSE, DEVELOPMENT.md), with the test script and test-only dependency removed.
# Raycast's review asks for exactly this. See DEVELOPMENT.md → Releasing.
# Usage: bash scripts/store-copy.sh [dest]
set -euo pipefail
cd "$(dirname "$0")/.."
DEST=${1:-../ai-buddy-store}
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first (the copy takes HEAD)."; exit 1; }
[ ! -e "$DEST" ] || { echo "$DEST already exists: remove it or pass another folder."; exit 1; }
mkdir -p "$DEST"
git archive HEAD | tar -x -C "$DEST" \
  --exclude test --exclude scripts --exclude .github --exclude LICENSE --exclude DEVELOPMENT.md

# No test script, no test-only dependency, and a lockfile that matches.
node -e '
const fs = require("fs"), p = process.argv[1], j = JSON.parse(fs.readFileSync(p, "utf8"));
delete j.scripts.test;
delete j.devDependencies.esbuild;
fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");' "$DEST/package.json"
(cd "$DEST" && npm install --package-lock-only --ignore-scripts --no-audit --no-fund --silent)

# Safety nets: nothing private, nothing that belongs to this repo only.
if grep -rIl "cliproxy" "$DEST"; then echo "Private host found in the files above."; exit 1; fi
for f in test scripts .github LICENSE DEVELOPMENT.md dist node_modules; do
  [ ! -e "$DEST/$f" ] || { echo "$f should not be in the Store copy"; exit 1; }
done

# `npm run publish` copies every file in the folder (it does not read .gitignore) and checks git state,
# so the copy is its own small repo with one commit, by the same author as this one.
NAME=$(git config user.name || echo "AI Buddy"); EMAIL=$(git config user.email || echo "ci@localhost")
(cd "$DEST" && git init -q && git config user.name "$NAME" && git config user.email "$EMAIL" &&
  git add -A && git commit -qm "AI Buddy for the Raycast Store")
echo "✓ Store copy in $DEST"
# publish commits in its own checkout with the global git identity: pass this repo's identity on.
echo "  Next: cd $DEST && npm ci && npm run build && rm -rf dist && \\"
echo '    GIT_AUTHOR_NAME="$(git config user.name)" GIT_AUTHOR_EMAIL="$(git config user.email)" \'
echo '    GIT_COMMITTER_NAME="$(git config user.name)" GIT_COMMITTER_EMAIL="$(git config user.email)" npm run publish'
