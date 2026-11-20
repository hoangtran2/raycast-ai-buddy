# AI Buddy (Raycast extension)

Personal Raycast extension for daily chat work, backed by any OpenAI-compatible LLM endpoint.

| Command | Default hotkey | What it does |
|---|---|---|
| Buddy Translate | ⌃⌘T | Vietnamese ⇄ English translation of the selected / typed text |
| Buddy Draft Reply | ⌃⌘R | Drafts a reply for the selected messages; refine with an idea |
| Buddy Polish English | ⌃⌘E | Polishes an English draft and lists grammar lessons |
| Buddy Home | – | Guide, settings, quick run; also the result view opened by the commands above |

Settings (Raycast → Extensions → AI Buddy): Base URL, API Key, Model, Speed (skip model thinking), Merriam-Webster Key (optional, free Learner's Dictionary key from dictionaryapi.com; IPA only).

Buddy Translate also shows IPA for the English side (whole text if ≤3 words, otherwise up to 5 hard words; source: Merriam-Webster → Wiktionary → AI) and can read it aloud with the macOS system voice from Read & Speak (⌘L, slow ⌘⇧L) or open Cambridge (⌘O).

## Develop

```bash
npm install
npm run dev        # ray develop: hot-reload into Raycast
npm run lint       # ray lint (ESLint + Prettier + manifest checks)
npm run build      # ray build -e dist
swift scripts/make-icons.swift   # regenerate the icon set in assets/
```
