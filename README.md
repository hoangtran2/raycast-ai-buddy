# AI Buddy (Raycast extension)

Raycast extension for daily chat work between English and your language (Vietnamese, Chinese, Japanese, Korean, Thai, Indonesian, Hindi, Russian, Spanish, French, German, Portuguese), backed by Google Gemini, OpenAI, Claude, Groq, OpenRouter or any OpenAI-compatible endpoint (Ollama, LiteLLM…). macOS only (uses the system voice and the selected text).

| Command | Default hotkey | What it does |
|---|---|---|
| Buddy Translate | ⌃⌘T | English ⇄ your language, for the selected / typed text |
| Buddy Draft Reply | ⌃⌘R | Drafts a reply for the selected messages; refine with an idea |
| Buddy Polish English | ⌃⌘E | Polishes an English draft and lists grammar lessons |
| Buddy Custom Commands | – | Your own AI commands: a name + a prompt, run on the selected text; a hotkey each via ⌘K → Create Quicklink |
| Buddy Models | – | Checks the API key and picks the AI model for all commands or each one (also in Buddy Home → Models) |
| Buddy Home | – | Guide, settings, quick run; also the result view opened by the commands above |

## Setup

Pick a **Provider** in Settings and paste its **API Key**. Gemini is the default and has a free key.

Settings (Raycast → Extensions → AI Buddy):

- **Provider**: Google Gemini (default, free key), OpenAI, Claude, Groq, OpenRouter, or Custom.
- **API Key**: the chosen provider's key.
- **Models** (Buddy Home → Models, not in Settings): one model for all commands or a different one per command, picked from the provider's list (loading it also checks the API key). Not chosen = the provider's default (Gemini `gemini-3.5-flash-lite`, OpenAI `gpt-5-mini`, Claude `claude-haiku-5-5`, Groq `openai/gpt-oss-20b`, OpenRouter `google/gemini-3.5-flash-lite`).
- **Native Language**: Translate goes English ⇄ it; word meanings and grammar lessons use it (default Vietnamese).
- **API Host**: Provider Custom only, your own proxy or a local LLM: any OpenAI-compatible endpoint (Ollama `http://localhost:11434/v1` needs no key). Empty = the installer's shared setup.
- **Speed**: skip model thinking (faster).

Buddy Translate also shows IPA for the English side (whole text if ≤3 words, otherwise up to 5 hard words; source: Wiktionary → AI) and can read it aloud with the macOS system voice from Read & Speak (⌘L, slow ⌘⇧L) or open Cambridge (⌘O).

Prompts: every buddy's instructions can be edited in Buddy Home → Prompts (saved to `prompts.json` in the extension's data folder). The output format the app needs is added by the code and stays fixed.

## Share with family (one-click install)

1. `npm run share`: tests, lint, builds `share/AI-Buddy.zip` and shows it in Finder, ready to drag into chat. (First time only: copy `scripts/buddy.config.example.json` to `assets/buddy.config.json` with the endpoint URL and model; no keys, the pack script refuses them.)
2. Create one API key per person on the endpoint and send it separately (chat), never inside the zip.
3. On their Mac (Raycast installed), following `HUONG-DAN-CAI.txt` in the zip: unzip, then in Terminal type `bash ` and drag in **Install AI Buddy.command** (avoids the Gatekeeper block on downloaded scripts; double-click also works after System Settings → Privacy & Security → Open Anyway). It downloads Node.js into `~/.ai-buddy` if needed, installs to `~/.ai-buddy/app` and loads AI Buddy into Raycast. On first launch Raycast asks for their own API key (Merriam-Webster key optional, in Settings).
4. Updates: `npm run share` again and send the new zip and run the installer again; hotkeys and settings are kept.

The family zip sets Provider to Custom, so the shared API Host and model apply; an API Host typed in Settings or a model chosen in Buddy Home → Models wins.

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
