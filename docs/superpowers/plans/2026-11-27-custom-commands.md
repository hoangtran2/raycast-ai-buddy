# Custom commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use `- [ ]`.

**Goal:** Users create, edit, delete and run their own prompt commands, with a hotkey each via Quicklink.
**Architecture:** `src/custom-commands.ts` (storage + prompt + deeplink, pure, tested) and
`src/commands.tsx` (new view command "commands": list, form, runner). The result view reuses
`useLLM` through a new `custom` mode of `LLMRequest`.
**Spec:** `docs/superpowers/specs/2026-11-27-custom-commands-design.md`

## Global Constraints
- Command name in package.json: `commands`, title "Buddy Commands", mode `view`.
- File `commands.json` in `environment.supportPath`; seeds: "Summarize" (📝), "Make It Formal" (👔).
- `{language}` → `yourLanguage().name`. Deeplink: `raycast://extensions/${environment.ownerOrAuthorName}/${environment.extensionName}/commands?context=${encodeURIComponent(JSON.stringify({ commandId }))}`.
- English UI; npm test, tsc, lint, build pass at every commit.

## Review Focus
1. Malformed / hand-edited commands.json → ignored entries, no crash (Task 1 test).
2. Deleting the last command → empty list stays empty (no re-seed) (Task 1 test).
3. Quicklink for a deleted command → clear "Command not found" message (Task 2, manual).
4. Prompt text with `<text>` tags → still data-defused by dataBlock (Task 1 test on the user block).
5. No selection, no search text → input form, not an empty request (Task 2, manual).

### Task 1: storage, prompt, deeplink (src/custom-commands.ts)
Produces: `type CustomCommand = { id: string; name: string; icon: string; prompt: string }`,
`loadCommands(): CustomCommand[]`, `saveCommand(c: CustomCommand): void` (insert or replace by id),
`deleteCommand(id: string): void`, `newCommandId(): string`, `customSystemPrompt(c: CustomCommand): string`,
`quicklinkFor(id: string): string`.
- [ ] Tests in test/run.ts: seeds on first load; save/replace/delete; deleting all stays empty;
  malformed file / entries ignored; `{language}` replaced and contract appended; deeplink shape.
- [ ] Run npm test → fail; implement; run → pass; commit `feat: custom command storage and prompt`.

### Task 2: UI (src/commands.tsx, llm-view custom mode, package.json, Home item, docs)
Consumes Task 1. `LLMRequest` gains `custom?: CustomCommand` with `mode: "custom"`; `buildPrompt` uses
`customSystemPrompt`; a `CustomResult` Detail view (↵ Copy, ⌘⇧V Paste, ⌘R Regenerate).
- [ ] List: Create Command, items (Run, Edit, Create Quicklink, Delete with confirm), search text = input.
- [ ] Form: Name, Icon dropdown (12 emoji), Prompt (with `{language}` hint).
- [ ] launchContext `{ commandId }` → run on selected text (or input form; "Command not found" if deleted).
- [ ] Home "My Commands" item; README, CHANGELOG, guide.
- [ ] tsc, lint, build, test pass; commit `feat: Buddy Commands (user-made prompt commands)`.
