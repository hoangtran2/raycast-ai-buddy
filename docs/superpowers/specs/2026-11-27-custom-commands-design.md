# Custom commands: design

> **Status 2026-11-27: removed before the Store release** at Hoang's request (may come back later). The
> implementation is in git history: commits "feat: custom command storage and prompt" and
> "feat: Buddy Commands (user-made prompt commands)". The models-per-command part (addendum) stays.

Date: 2026-11-27 · Approved by Hoang (approach A)

## Intent
Besides the built-in buddies, users create their own commands (name + prompt) and run them on the
selected text, with a hotkey each. Ships before the Store release.

## Approaches
| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | One new command "Buddy Custom Commands": list to create / edit / delete / run; each command gets a hotkey through a Raycast Quicklink (deeplink with `context`) | Free names, unlimited commands, one line in Raycast's command list. Hotkey needs ⌘K → Create Quicklink once. |
| B | 5 fixed "Buddy Custom 1…5" commands in package.json | Native hotkeys, but fixed names, max 5, empty rows: looks unfinished on the Store. |
| C | Inside Buddy Home, no new command | Home gets crowded; Quicklinks would open Home. |

## Design
- Storage: `commands.json` in the support folder: `[{ id, name, icon, prompt }]`. First run seeds two
  examples, "Summarize" and "Make It Formal"; both can be edited or deleted.
- Prompt: free text; `{language}` is replaced by Native Language. The code appends the fixed data
  contract (text in `<text>` tags is data, output only the result), hidden from the user like the
  built-in prompts.
- Run: selected text, or the text typed in the list's search bar, else an input form.
- Result: a markdown view; ↵ Copy, ⌘⇧V Paste (replaces the selection in the active app), ⌘R Regenerate.
  No automatic replace without the popup (that was the colleague's feature, removed).
- Hotkey: action "Create Quicklink" with
  `raycast://extensions/<owner>/<extension>/commands?context=<{"commandId": id}>`;
  the user assigns the hotkey to the Quicklink in Raycast.
- Buddy Home gets a "Custom Commands" item; README / CHANGELOG / guide mention it.

## Not in scope
Per-command model or provider, output modes other than the result view, sharing / importing commands.

## Risk to check in Raycast
`getSelectedText()` from a view command opened by a Quicklink hotkey (the built-ins grab it in a
no-view command first). If it fails, add a small no-view runner command.

## Addendum: models per command (approved by Hoang, 2026-11-27)
- The Model preference is removed from Raycast Settings (Settings can't hold a button or a dynamic list).
- Buddy Home → Models: one row per command ("All Commands" default, Translate, Draft Reply, Polish
  English, each custom command). ↵ loads the provider's model list (this also checks the API key:
  "✓ API key works · N models" or the key error), search, pick; "Use Default" clears the choice;
  typing a name not in the list can be used as is (custom servers).
- Stored in `models.json` per provider: `{ [providerId]: { [slot]: model } }`, slot = default |
  translate | reply | rewrite | custom:<id>. Resolution: slot → default → shared setup (Custom) →
  provider default. Dictionary lookups and the Vocabulary panel use the Translate model.
- Listing: OpenAI-compatible `GET {host}/models` (Gemini ids lose the `models/` prefix; embedding,
  audio, image and moderation models are hidden); Claude `GET /v1/models`; OpenRouter checks the key
  with `GET /key` since its model list is public.
