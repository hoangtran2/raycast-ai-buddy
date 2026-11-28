# Developing AI Buddy

This repository is the source of truth. The Raycast Store copy lives in
[raycast/extensions](https://github.com/raycast/extensions/tree/main/extensions/ai-buddy) and is
produced from here by `scripts/store-copy.sh`.

## Setup

```bash
npm install
npm run dev        # hot-reload into Raycast
npm run lint       # ray lint: ESLint, Prettier, manifest
npm run build      # distribution build with type checks
npm test           # logic tests: mock LLM server and a fake @raycast/api
```

`npm test` bundles `test/run.ts` with esbuild and replaces `@raycast/api` / `@raycast/utils` with the
mocks in `test/`. It plays a short sound (the `say` tests), so run it on a Mac. CI runs lint, build,
tests and a Store-copy build on every push and pull request.

## What ships to the Store

The Store copy is the extension only: `src/`, `assets/`, `metadata/`, `package.json`,
`package-lock.json`, `README.md`, `CHANGELOG.md` and the lint/TS configs. `scripts/store-copy.sh`
leaves out `test/`, `scripts/`, `.github/`, `LICENSE` and this file, removes the `test` script and the
test-only `esbuild` dependency, and regenerates the lockfile. Raycast's review asks for exactly this:
no tests, dev docs or per-extension license inside the extension folder.

## Provider logos

`assets/provider-*.png` come from [LobeHub Icons](https://github.com/lobehub/lobe-icons)
(`@lobehub/icons-static-png` 2.12.0, MIT), resized to 256 px; `@dark` files are the dark-theme variants
Raycast picks automatically. The logos remain trademarks of their owners and only identify the provider.

## Releasing

1. Update `CHANGELOG.md`: one new entry on top, `## [Short Description] - {PR_MERGE_DATE}`.
2. Screenshots (new views only): Raycast → Window Capture (⌘⇧⌥M), "Save to Metadata". 2000×1250 PNG,
   same background in every shot, no API keys.
3. `bash scripts/store-copy.sh ../ai-buddy-store`, copy `metadata/` in, then
   `cd ../ai-buddy-store && npm ci && npm run build && rm -rf dist`, then `npm run publish` with the
   `GIT_AUTHOR_*` / `GIT_COMMITTER_*` variables the script prints. `publish` opens or updates the pull
   request in raycast/extensions and commits with the global git identity unless they are set.
4. After the merge, tag the commit here and publish a GitHub release with the changelog entry:
   `git tag -a v1.0.0 -m "Initial Store release" && git push origin v1.0.0`.
5. Bring back what changed in the monorepo (the merge date in `CHANGELOG.md`, optimized images,
   fixes by others): `npx @raycast/api@latest pull-contributions`, then commit here.

Versions are only for this repository (the Store has none): minor for new features, patch for fixes.
