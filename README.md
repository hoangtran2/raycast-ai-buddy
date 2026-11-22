# AI Buddy (Raycast extension)

Raycast extension for daily chat work between Vietnamese and English, backed by any OpenAI-compatible LLM endpoint (OpenAI, OpenRouter, Ollama, LiteLLM…). macOS only (uses the system voice and the selected text).

| Command | Default hotkey | What it does |
|---|---|---|
| Buddy Translate | ⌃⌘T | Vietnamese ⇄ English translation of the selected / typed text |
| Buddy Draft Reply | ⌃⌘R | Drafts a reply for the selected messages; refine with an idea |
| Buddy Polish English | ⌃⌘E | Polishes an English draft and lists grammar lessons |
| Buddy Home | – | Guide, settings, quick run; also the result view opened by the commands above |

Settings (Raycast → Extensions → AI Buddy): API Key (required), Base URL and Model (empty = shared setup from the installer), Speed (skip model thinking), Merriam-Webster Key (optional, free Learner's Dictionary key from dictionaryapi.com; IPA only).

Buddy Translate also shows IPA for the English side (whole text if ≤3 words, otherwise up to 5 hard words; source: Merriam-Webster → Wiktionary → AI) and can read it aloud with the macOS system voice from Read & Speak (⌘L, slow ⌘⇧L) or open Cambridge (⌘O).

Prompts: every buddy's instructions can be edited in Buddy Home → Prompts (saved to `prompts.json` in the extension's data folder). The output format the app needs is added by the code and stays fixed.

## Share with family (one-click install)

1. `npm run share`: tests, lint, builds `share/AI-Buddy.zip` and shows it in Finder, ready to drag into chat. (First time only: copy `scripts/buddy.config.example.json` to `assets/buddy.config.json` with Base URL and model; no keys, the pack script refuses them.)
2. Create one API key per person on the endpoint and send it separately (chat), never inside the zip.
3. On their Mac (Raycast installed), following `HUONG-DAN-CAI.txt` in the zip: unzip, then in Terminal type `bash ` and drag in **Install AI Buddy.command** (avoids the Gatekeeper block on downloaded scripts; double-click also works after System Settings → Privacy & Security → Open Anyway). It downloads Node.js into `~/.ai-buddy` if needed, installs to `~/.ai-buddy/app` and loads AI Buddy into Raycast. On first launch Raycast asks for their own API key (Merriam-Webster key optional, in Settings).
4. Updates: `npm run share` again and send the new zip and run the installer again; hotkeys and settings are kept.

Settings typed in Raycast always win over the shared setup, field by field.

## Develop

```bash
npm install
npm run dev        # ray develop: hot-reload into Raycast
npm run lint       # ray lint (ESLint + Prettier + manifest checks)
npm test           # logic tests: mock LLM server + fake @raycast/api (plays a short sound)
npm run build      # ray build -e dist
npm run share      # test + pack share/AI-Buddy.zip for family
swift scripts/make-icons.swift   # regenerate the icon set in assets/
```
