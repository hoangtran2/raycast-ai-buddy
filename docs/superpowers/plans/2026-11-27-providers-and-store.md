# Provider presets + Store release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user pick a provider (Gemini default, OpenAI, Claude, Groq, OpenRouter, Custom), get a key in a minute, and ship AI Buddy to the Raycast Store as `hoangtran2`.

**Architecture:** A provider table (`src/providers.ts`) resolves Settings into `{ protocol, baseUrl, model, apiKey }`. `src/llm.ts` streams over either the existing OpenAI-compatible path or a new Anthropic Messages path, behind the unchanged `streamChat()` signature. Home and the error views get a "get a key / open settings" onboarding.

**Tech Stack:** TypeScript, React, `@raycast/api`, Node fetch + SSE, tests in `test/run.ts` (esbuild bundle + fake `@raycast/api` + local mock HTTP server).

**Spec:** `docs/superpowers/specs/2026-11-27-providers-and-store-design.md`

## Global Constraints

- Providers, in dropdown order: Gemini (`gemini`, default), OpenAI (`openai`), Claude (`claude`), Groq (`groq`), OpenRouter (`openrouter`), Custom (`custom`).
- Base URLs: Gemini `https://generativelanguage.googleapis.com/v1beta/openai`, OpenAI `https://api.openai.com/v1`, Groq `https://api.groq.com/openai/v1`, OpenRouter `https://openrouter.ai/api/v1`, Claude `https://api.anthropic.com/v1`.
- Default models: Gemini `gemini-3.5-flash-lite`, OpenAI `gpt-5-mini`, Claude `claude-haiku-5-5`, Groq `openai/gpt-oss-20b`, OpenRouter `google/gemini-3.5-flash-lite`. Custom has none (Model or shared config required).
- Key pages: Gemini `https://aistudio.google.com/apikey`, OpenAI `https://platform.openai.com/api-keys`, Claude `https://platform.claude.com/settings/keys`, Groq `https://console.groq.com/keys`, OpenRouter `https://openrouter.ai/settings/keys`.
- Claude requests: `POST {baseUrl}/messages`, headers `x-api-key`, `anthropic-version: 2023-06-01`, body `{ model, max_tokens: 4096, stream: true, system, messages: [{ role: "user", content }] }`; no thinking parameter.
- `apiKey` preference is no longer `required`; one key field for all providers; `baseUrl` used only for Custom.
- `buddy.config.json` (installer shared setup) applies only when provider = `custom`.
- `author`: `hoangtran2`. No proxy endpoint and no Replace Immediately code anywhere in the shipped tree.
- Every UI string in both `vi` and `en` in `src/i18n.ts`.
- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` all pass at the end of every task.

## Review Focus

1. Key pasted with spaces/newline → trimmed, still works (Task 1 test).
2. Model field left over from another provider (e.g. `gpt-5-mini` with Claude) → 404/400 error says the Model field may belong to another provider and that empty = default (Task 3 test).
3. Claude stream ends with an `error` event (e.g. `overloaded_error`) after some text → throws with the message, does not return a half answer silently (Task 2 test).
4. Custom provider with no key (local Ollama) → request sent without `Authorization`, no "missing key" error (Task 1 + Task 3 tests).
5. Claude SSE event split across two network chunks → still parsed (Task 2 test).

---

### Task 1: Provider table and config resolution

**Files:**
- Create: `src/providers.ts`
- Modify: `src/llm.ts` (`Prefs`, `sharedConfig`, `getConfig`, `request`), `package.json` (`preferences`)
- Test: `test/run.ts`

**Interfaces:**
- Produces:
  - `type ProviderId = "gemini" | "openai" | "claude" | "groq" | "openrouter" | "custom"`
  - `type Protocol = "openai" | "anthropic"`
  - `type Provider = { id: ProviderId; name: string; baseUrl: string; defaultModel: string; keyUrl?: string; protocol: Protocol }`
  - `PROVIDERS: Record<ProviderId, Provider>`, `providerOf(id: string | undefined): Provider` (unknown/missing → `gemini`)
  - `Prefs` in llm.ts becomes `{ provider: Provider; baseUrl: string; apiKey: string; model: string; fastMode: boolean; mwKey?: string }`
  - `getConfig(): Prefs` resolves: non-custom → table baseUrl, `model` = Settings model || defaultModel; custom → Settings || shared config (existing per-field rule).

- [ ] **Step 1: Update existing tests and add new ones in `test/run.ts`**

Existing LLM tests set `provider: "custom"` in `__prefs`. Existing shared-config tests set `provider: "custom"`. Add:

```ts
(globalThis as any).__prefs = { provider: "gemini", apiKey: "  k \n", model: "", fastMode: true };
cfg = getConfig();
check("gemini preset: URL + default model", cfg.baseUrl === "https://generativelanguage.googleapis.com/v1beta/openai" && cfg.model === "gemini-3.5-flash-lite");
check("key trimmed", cfg.apiKey === "k");
(globalThis as any).__prefs = { provider: "claude", apiKey: "k", model: "claude-sonnet-5-5", fastMode: true };
check("model override kept", getConfig().model === "claude-sonnet-5-5" && getConfig().provider.protocol === "anthropic");
writeFileSync(join(environment.assetsPath, "buddy.config.json"), JSON.stringify({ baseUrl: "https://shared/v1", model: "shared-model" }));
(globalThis as any).__prefs = { provider: "openai", apiKey: "k", fastMode: true };
check("shared config ignored for presets", getConfig().baseUrl === "https://api.openai.com/v1");
(globalThis as any).__prefs = { apiKey: "k", fastMode: true };
check("missing provider → gemini", getConfig().provider.id === "gemini");
```

And a mock-server check: Custom with empty key → request has no `authorization` header (record `req.headers` alongside `lastBodies`).

- [ ] **Step 2: Run `npm test`** — Expected: the new checks fail (`provider` undefined).

- [ ] **Step 3: Implement `src/providers.ts` and the `getConfig()` changes**

Values from Global Constraints. `request()` sends `Authorization` only when `apiKey` is non-empty.

- [ ] **Step 4: Update `package.json` preferences**

Add `provider` dropdown (first after `language`, default `gemini`, titles "Google Gemini", "OpenAI", "Claude (Anthropic)", "Groq", "OpenRouter", "Custom (OpenAI-compatible)"). `apiKey`: `required: false`, description "Key for the chosen provider. Buddy Home links to where to get one (Gemini is free)." `baseUrl`: title "Base URL (Custom only)", placeholder drops "shared setup". `model`: placeholder "Empty = the provider's default model".

- [ ] **Step 5: Run `npm test && npx tsc --noEmit && npm run lint`** — Expected: all pass.

- [ ] **Step 6: Commit** `feat: provider presets (Gemini, OpenAI, Claude, Groq, OpenRouter, Custom)`

---

### Task 2: Claude (Anthropic Messages) streaming

**Files:**
- Modify: `src/llm.ts`
- Test: `test/run.ts`

**Interfaces:**
- Consumes: `Prefs`, `Provider.protocol` from Task 1.
- Produces: `streamChat(model, system, user, signal)` unchanged; internally dispatches on `getConfig().provider.protocol`. Idle timeout, `HTTP_HINTS`, truncated error body apply to both paths. `fastMode`/`reasoning_effort` only on the `openai` path.

- [ ] **Step 1: Add Anthropic mock scenarios and tests**

Mock server: route `/v1/messages` (check `req.url`) to Anthropic SSE scenarios. Helper `ev(type, data)` → `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`. Set `__prefs.provider = "claude"` and point Claude at the mock by assigning `PROVIDERS.claude.baseUrl = \`http://127.0.0.1:${port}/v1\`` in the test (no test-only branch in src).

```ts
// claude-normal: message_start, content_block_start, delta "Xin", ping, delta " chào", content_block_stop, message_delta, message_stop
check("claude: text deltas joined", (await collect()) === "Xin chào");
check("claude: headers", lastHeaders["x-api-key"] === "k" && lastHeaders["anthropic-version"] === "2023-06-01");
check("claude: body", lastBodies.at(-1).system === "sys" && lastBodies.at(-1).messages[0].content === "user" && lastBodies.at(-1).max_tokens === 4096 && !("reasoning_effort" in lastBodies.at(-1)));
// claude-split: one event's bytes written in two res.write() calls 20 ms apart
check("claude: event split across chunks", (await collect()) === "ab");
// claude-error: delta "part", then event: error {type:"error", error:{type:"overloaded_error", message:"Overloaded"}}
→ collect() throws, message matches /Overloaded/
// claude-401: status 401 JSON error → throws, message starts with "401" and contains the 401 hint
```

- [ ] **Step 2: Run `npm test`** — Expected: claude checks fail.

- [ ] **Step 3: Implement the anthropic path in `src/llm.ts`**

Split SSE line handling by protocol: openai keeps today's `parse`; anthropic reads `data:` lines, yields `delta.text` when `type === "content_block_delta"` and `delta.type === "text_delta"`, throws on `type === "error"`, returns at `message_stop`. Ignore `event:` lines (the JSON `type` is enough).

- [ ] **Step 4: Run `npm test && npx tsc --noEmit`** — Expected: all pass.

- [ ] **Step 5: Commit** `feat: Claude via the Anthropic Messages API`

---

### Task 3: Missing key, clearer errors, onboarding UI

**Files:**
- Modify: `src/llm.ts` (errors), `src/home.tsx`, `src/llm-view.tsx` (error action panels, both places that render `settingsAction` on error), `src/i18n.ts`, `README.md`, `CHANGELOG.md`
- Test: `test/run.ts`

**Interfaces:**
- Consumes: `getConfig()`, `Provider.keyUrl`, `Provider.name`.
- Produces:
  - `class SetupError extends Error { kind: "missing-key" | "missing-model" }` exported from llm.ts, thrown by `streamChat` before any request: non-custom provider with empty key → `missing-key`; custom with empty baseUrl or model → `missing-model` (replaces today's "not set up" error).
  - `KeyActions({ provider }: { provider: Provider })`: Raycast `ActionPanel.Section` with "Get a {name} key" (`Action.OpenInBrowser`, only when `keyUrl`) and "Open Settings"; exported from a new `src/setup-actions.tsx`, used by Home and both error views.

- [ ] **Step 1: Tests**

```ts
(globalThis as any).__prefs = { provider: "gemini", apiKey: "", fastMode: true };
→ collect() throws SetupError with kind "missing-key", message names "Google Gemini" and contains "aistudio.google.com/apikey"
(globalThis as any).__prefs = { provider: "custom", apiKey: "", fastMode: true };  // shared config "{}"
→ throws SetupError kind "missing-model"
// mock returns 404 for provider "claude" with model "gpt-5-mini":
→ message contains the 404 hint, which now reads: "Model not found at {provider}: the Model field may be for another provider. Leave it empty to use the default."
```

- [ ] **Step 2: Run `npm test`** — Expected: fail.

- [ ] **Step 3: Implement `SetupError`, the hint text (provider-aware 401/403/404 hints; 401/403 add "Get a key: {keyUrl}")**

- [ ] **Step 4: UI**

Home: when `getConfig()` would throw `SetupError` (expose `setupProblem(): SetupError | undefined` from llm.ts), show a first section "Set up AI Buddy" / "Cài đặt AI Buddy" with one item: title "Get a free Gemini key" when provider is Gemini, otherwise "Add your {name} key"; detail markdown = 3 steps (open key page → create key → paste in Settings → API Key) in vi and en; actions `KeyActions`. The subtitle under Settings shows `{provider.name} · {model}` instead of the host. Error views: when the error is a `SetupError` or the status is 401/403, put `KeyActions` first. Update i18n guide/settings text: remove "shared setup", describe Provider. README/CHANGELOG: list providers and the free Gemini key.

- [ ] **Step 5: Verify** — `npm test && npx tsc --noEmit && npm run lint && npm run build`; then `npm run dev`, set provider Gemini with an empty key, open Buddy Home: setup item shows, "Get a free Gemini key" opens AI Studio; paste a real key, Buddy Translate answers. Ask Hoang to do the real-key run if no key is at hand.

- [ ] **Step 6: Commit** `feat: onboarding for users without a key`

---

### Task 4: Family installer keeps working

**Files:**
- Modify: `scripts/pack.sh`, `scripts/install.sh` (text only if it mentions Base URL), `scripts/HUONG-DAN-CAI.txt`

- [ ] **Step 1:** In `pack.sh`, after copying `package.json` into `$OUT/app/`, set the `provider` preference `default` to `custom` in that copy with a `node -e` JSON edit; fail the pack if the preference is not found.
- [ ] **Step 2: Verify** — create `assets/buddy.config.json` from the example if missing, run `bash scripts/pack.sh`, then `unzip -p share/AI-Buddy.zip AI-Buddy/app/package.json | grep -A3 '"name": "provider"'` shows `"default": "custom"`, and the repo's own `package.json` still says `gemini`.
- [ ] **Step 3: Commit** `chore(pack): family zip defaults to the shared Custom setup`

---

### Task 5: Store metadata

**Files:**
- Modify: `package.json` (`author: "hoangtran2"`, `description`: "Translate Vietnamese ⇄ English, draft replies and polish English with Gemini, OpenAI, Claude, Groq, OpenRouter or any OpenAI-compatible model"), `README.md`, `CHANGELOG.md` (`## [Initial Version] - {PR_MERGE_DATE}`)
- Create: `metadata/ai-buddy-1.png` … `ai-buddy-4.png` (2000×1250, Raycast window capture: Translate word card, Translate sentence, Draft Reply, Polish English)

- [ ] **Step 1:** Edit package.json/README/CHANGELOG.
- [ ] **Step 2:** Screenshots: `npm run dev`, Raycast → Window Capture (⌘⇧⌥M) with "Save to Metadata". Needs Hoang at the keyboard; ask him.
- [ ] **Step 3: Verify** — `npm run lint && npm run build && npm test`; `grep -rniE "cliproxy|polishMode" src package.json README.md CHANGELOG.md` returns nothing.
- [ ] **Step 4: Commit** `chore: Raycast Store metadata`

---

Not in this plan (needs Hoang's decision first, see spec Open question 2): publishing the public GitHub repo and its history, and opening the PR to `raycast/extensions`.
