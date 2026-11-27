# Provider presets + Raycast Store release: design

Date: 2026-11-27

## Intent

Publish AI Buddy to the Raycast Store soon, under Hoang's name, to establish authorship
(a colleague's clone is being prepared for the Store). Before that, make it usable by people
who have no Base URL or API key yet: they pick a provider and get a key in about a minute,
ideally free (Gemini via Google AI Studio).

## Goals

- A **Provider** setting: Gemini (default), OpenAI, Claude, Groq, OpenRouter, Custom.
  Picking one fills in Base URL and a default model; the user only pastes a key.
- A user with no key is guided: "Get a free Gemini key" opens Google AI Studio's key page,
  "Open Settings" opens the extension preferences. Shown in Buddy Home and in the error view
  when the key is missing or rejected (401/403).
- Custom keeps today's behaviour: any OpenAI-compatible Base URL + key (+ model), including
  local Ollama, where the key may be empty.
- Store-ready extension: metadata, screenshots, README, CHANGELOG, `npm run build` and
  `npm run lint` clean.

## Non-goals

- No sign-in with Claude Pro/Max, ChatGPT/Codex or Gemini subscriptions (see Approaches).
- No new commands. Translate, Draft Reply, Polish English and Home stay as they are.
- No backend server.

## Anti-goals

- Anything that breaks a provider's terms or Raycast's review (borrowed OAuth client IDs,
  reading other apps' tokens).
- Shipping the personal proxy endpoint, or the colleague's code, in the public repo or Store build.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Provider presets + one-click link to get a free Gemini key | Within every provider's terms, passes Store review, fast (direct API). User still pastes a key once; paid Claude/ChatGPT subscriptions cannot be used. |
| B | Call the user's installed CLIs (`claude -p`, `codex exec`, `gemini -p`) | Uses subscriptions, but several seconds per call, needs CLIs installed, a grey area under Anthropic's terms for third-party products. Not Store material. |
| C | Own OAuth flow reusing Claude Code / Codex client IDs | What "sign in" would feel like, but impersonates those apps: against terms, tokens can be revoked, breaks without notice, Raycast would reject it. |

Verified in Anthropic docs (2026-11-27): Claude Platform OAuth exists but needs a back end with
an identity provider and only links organizations that pay for the API; subscription-only
organizations cannot link. It does not fit a local Raycast extension.

## Design

### Settings (package.json preferences)

- `provider` dropdown, default `gemini`: Gemini, OpenAI, Claude, Groq, OpenRouter, Custom.
- `apiKey` password, **no longer required** by Raycast (so Ollama works and the onboarding
  screen can explain where to get a key instead of Raycast's bare prompt). Missing key is
  checked in code.
- `baseUrl` textfield, used only when provider = Custom.
- `model` textfield, optional: empty = the provider's default model.
- `fastMode`, `language`, `mwKey` unchanged.
- One key field for all providers (switching provider means pasting that provider's key).
  Builder's call recorded here: simpler Settings beats keeping one key per provider.

### Provider table (src/providers.ts, new)

Each entry: id, display name, base URL, default model, "get a key" URL, protocol.
- Gemini: OpenAI-compatible endpoint `https://generativelanguage.googleapis.com/v1beta/openai`,
  key page `https://aistudio.google.com/apikey`.
- OpenAI: `https://api.openai.com/v1`.
- Groq: `https://api.groq.com/openai/v1`.
- OpenRouter: `https://openrouter.ai/api/v1`.
- Claude: native Messages API `https://api.anthropic.com/v1/messages`
  (Anthropic calls its OpenAI-compatibility layer a testing aid, not for production),
  default model `claude-haiku-5-5`.
- Custom: Base URL from Settings.

Default model IDs: the builder checks each provider's current docs for a small, fast,
cheap model and records it in the table; not guessed.

### LLM layer (src/llm.ts)

- `getConfig()` resolves provider → base URL, model, protocol.
- `streamChat()` keeps its signature, idle timeout, error hints and the `reasoning_effort`
  retry for OpenAI-compatible providers.
- New Claude path: POST `/v1/messages` with `x-api-key`, `anthropic-version`, `stream: true`,
  `system` + one user message, `max_tokens`; parse SSE `content_block_delta` text deltas and
  `error` events. Fast mode = no extended thinking (the default), so nothing extra is sent.
- Error hints name the provider and, for 401/403, point to the key page.

### Onboarding

- Buddy Home, when no key (and provider ≠ Custom): top item "Set up AI Buddy" with actions
  "Get a free Gemini key" (or the chosen provider's key page) and "Open Settings".
- The result/error view for a missing or rejected key shows the same two actions.
- vi + en strings in i18n.ts; guide text updated (no more "shared setup").

### Family installer

`scripts/install.sh` + `pack.sh` keep working: the shared `buddy.config.json` (gitignored)
applies when provider = Custom and Base URL is empty. `pack.sh` sets the provider default to
`custom` in the packed copy of package.json, so family members still only enter a key.

### Store release

- `author` = `hoangtran2` (Hoang's Raycast username); description no longer says "OpenAI-compatible only".
- `metadata/` with 3-6 screenshots (2000×1250) of Translate, Draft Reply, Polish, Home.
- README (setup: pick provider, get key), CHANGELOG `## [Initial Version] - {PR_MERGE_DATE}`.
- `npm run build`, `npm run lint`, `npm test` all pass.
- Public GitHub repo for the source, history cleaned of the personal proxy endpoint and the
  colleague's commit (see Open questions).

## Tests

Extend test/run.ts: provider resolution (defaults, Custom, shared config fallback), Claude SSE
parsing (deltas, error event, split chunks), missing-key error, OpenAI-compatible path unchanged.

## Open questions (for Hoang)

1. ~~Raycast username for `author`~~: `hoangtran2`.
2. Public repo history (decided at release time, before anything is pushed): rewrite it to drop the proxy endpoint (commits bbf1f9f/4374477) and the
   Replace Immediately commit pair (696e3bd/593a3fd) while keeping the original dates, or publish
   a fresh single-commit history.
