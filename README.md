# AI Buddy

Your English buddy for everyday work chat, in your own language. Translate a message, draft a reply, or polish what you wrote, and learn as you go: every translation of a word comes with a dictionary card (IPA, meaning, examples) you can listen to, and every polished draft comes with short grammar lessons explained in your native language.

| Command | What it does |
|---|---|
| **Buddy Translate** | English ⇄ your language for the selected or typed text. Single words and short phrases get a dictionary card; sentences get a vocabulary panel with IPA. Read aloud with the macOS voice. |
| **Buddy Draft Reply** | Drafts a reply to the selected chat messages. Add your own idea and it rewrites the draft around it. |
| **Buddy Polish English** | Corrects grammar and makes your English draft sound natural, then lists the lessons behind each fix. |
| **AI Buddy** | Run any buddy on typed text, check your API key, choose models and edit prompts. |

Select text in any app and run a command (assign hotkeys in Raycast Settings → Extensions → AI Buddy). With nothing selected, a form opens with the clipboard text ready.

On a result, **Continue With…** (⌘B) hands it to the next buddy: translate a message, then draft the reply; translate your sentence into English, then polish it; or translate a reply or polished draft to check what it says.

## Setup

1. Open the extension's Settings and pick a **Provider**: Google Gemini, OpenAI, Claude (Anthropic), Groq, OpenRouter, or **Custom** for any OpenAI-compatible server (your own proxy, Ollama, LM Studio).
2. Paste the provider's **API Key**. For Custom, also fill in **API Host** (for example `http://localhost:11434/v1`; a local server may need no key).
3. Choose your **Native Language** (12 languages). Translate goes between English and it; meanings and lessons are written in it.
4. Open **AI Buddy**: the Connection row checks the key. Each provider starts on a fast, low-cost model; to change it, press ↵ on the Connection row (all commands) or ⌘M on a buddy (that buddy only).

**Speed** (on by default) asks the model to skip its thinking step, which makes answers faster. Turn it off if your model gives poor results.

## Customize

In **AI Buddy**, on a buddy:

- **⌘M** chooses its model.
- **⌘E** edits its prompt (tone, style, extra rules). The output format the extension needs is added automatically.
- **⌘⇧R** on Buddy Polish English opens Settings, where **Quick Replace** sits under the Buddy Polish English command (off by default): the hotkey then replaces the selected draft right away, without the result view and lessons. Undo with ⌘Z.

## Privacy

Text is sent only to the provider you choose, with your own key. Word pronunciations come from Wiktionary via [dictionaryapi.dev](https://dictionaryapi.dev) (only the word is sent), otherwise from your provider. Settings, chosen models and edited prompts stay on your Mac.

## Develop

```bash
npm install
npm run dev        # hot-reload into Raycast
npm run lint
npm test           # logic tests with a mock LLM server
npm run build
```
