import type { Mode } from "./llm-view";
import { yourLanguage } from "./language";
import type { PromptId } from "./prompts";

/** The app's own labels and guides (English); `lang` = Settings → Native Language. */
const strings = (lang: string) => ({
  featuresSection: "Buddies",
  runWith: (text: string): string => `Run with: "${text}"`,
  hotkeyHint: "Suggested hotkey",
  inputHint: "Selected text, or type in the search bar",
  settingsSection: "Settings",
  featureSubtitle: { translate: `English ⇄ ${lang}`, reply: "Draft a reply", rewrite: "Fix English + learn" } as Record<
    Mode,
    string
  >,
  guide: {
    translate: `## 🌐 Buddy Translate
Fast translation with language detection: ${lang} → English, anything else → ${lang}. Tech terms (PR, deploy, ticket…) are kept as they are.

### How to use
1. Select text in any app (Slack, Teams, browser…)
2. Press the hotkey: the result shows with the original

Or type / paste text in the search bar above and press **↵**.

### 🔤 Pronunciation (English side)
- Word / short phrase: a dictionary card with part of speech (n, v…), IPA, meaning, usage and 3 examples
- Sentence: **Vocabulary** in the side panel: part of speech, IPA and meaning
- Listen (⌘L, slowly ⌘⇧L) with the macOS system voice

### In the result
- **↵** Copy translation · **⌘L** Listen to the English side
- Word: **⌘1 ⌘2 ⌘3** listen to each example
- **⌘⇧V** Paste in app · **⌘O** Open Cambridge · **⌘R** Translate again`,
    reply: `## ↩️ Buddy Draft Reply
Suggests a reply to a message, in the language of that message.

### How to use
1. Select the message (or the last few, for context)
2. Press the hotkey: the suggested reply shows and can be edited
3. Not quite right? Type the key point in **💡 Idea** (${lang} is fine) and press **↵**. Each idea revises the current version.

### In the result
- **↵** Copy the reply (or apply the idea while typing one)
- **⌘⇧V** Paste into the chat box
- **⌘R** Start over`,
    rewrite: `## ✏️ Buddy Polish English
Rewrites an English draft into correct, natural English. Plus **📘 Lessons**: the mistakes fixed and the grammar rules behind them.

### How to use
1. Type the draft in the chat box and select it
2. Press the hotkey: the rewrite shows and can be edited
3. Want to add a point or change the tone? Type it in **💡 Idea** and press **↵**
4. **↵** replaces the selected draft with the new version

### In the result
- **↵** Replace draft (or apply the idea while typing one)
- **⌘⇧C** Copy
- **⌘R** Start over`,
  },
  modelsSubtitle: "A model for each command",
  modelsGuide: `## 🧠 Models
Choose the AI model for all commands, or a different one for each command (built-in and custom). Also as **Buddy Models** in Raycast.

1. Press **↵**, pick **All Commands** or a command
2. The provider's models load: this also checks your **API key** ✓
3. Search, then **↵** to use a model · **Use Default** to go back

Not chosen = the provider's default model. Each provider remembers its own choices.`,
  commandsSubtitle: "Your own AI commands",
  commandsGuide: `## ✨ Custom Commands
Make your own AI commands: a name and a prompt, run on the selected text. Also as **Buddy Custom Commands** in Raycast.

### How to use
1. Press **↵** → **Create Command** (⌘N): name, icon and what the AI should do
2. Select text in any app, open Buddy Custom Commands, pick the command and press **↵**
3. Hotkey: on a command, **⌘K → Create Quicklink**, then give the Quicklink a hotkey in Raycast

Write \`{language}\` in a prompt for your Native Language (${lang} now). Two examples to start: Summarize and Make It Formal.

### In the result
- **↵** Copy · **⌘⇧V** Paste in the active app · **⌘R** Regenerate`,
  promptsSubtitle: "Customize each buddy's prompt",
  promptsGuide: `## ✍️ Prompts
Press **↵** to view and edit each buddy's prompt: role, tone, rules, examples…

- **Translate** - sentences and paragraphs
- **Dictionary Lookup** - the dictionary card for words / phrases of ≤ 3 words
- **Draft Reply** - reply drafts
- **Polish English** - English fixes + lessons
- **Vocabulary** - the Vocabulary panel for sentences

The output format is kept fixed by the code, so edits can't break the screens. The default can always be restored (**⌃X**).

Saved in \`prompts.json\` in the Data Folder.`,
  settingsSubtitle: "Provider, API key, native language, hotkeys",
  settingsGuide: `## ⚙️ Settings
Press **↵** to open AI Buddy's settings in Raycast:

- **Provider** - Google Gemini, OpenAI, Claude, Groq, OpenRouter, or Custom
- **API Host** - Provider Custom only: your own proxy or a local LLM (Ollama, LM Studio…)
- **API Key** - the chosen provider's key, stored by Raycast (Keychain). The **API Key** row at the top of Home checks it
- **Native Language** - ${lang} now: Translate goes English ⇄ it; meanings and lessons use it
- **Speed** - skip model thinking for faster answers
- **Hotkey** - assign a hotkey to each command in the right column
- **Voice** - the macOS system voice (Accessibility → Read & Speak)

### Data on this Mac
- **Looked-up words** (meaning, IPA, usage, examples) - kept so they show instantly next time ⚡
- **Edited prompts** - \`prompts.json\`
- ⌘K → **Show Data Folder** to view · **Clear Dictionary Cache** to delete

Suggested hotkeys: **⌃⌘T** Translate · **⌃⌘R** Draft Reply · **⌃⌘E** Polish English`,

  promptSubtitle: {
    translate: "Sentences and paragraphs",
    lookup: "Words / phrases of ≤ 3 words",
    reply: "Reply drafts",
    rewrite: "English fixes + lessons",
    vocab: "Vocabulary panel for sentences",
  } as Record<PromptId, string>,
  edited: "Edited",
  instructions: "Instructions",
  instructionsState: (edited: boolean): string => (edited ? "(edited)" : "(default)"),
  formNoteTitle: "Note",
  formNote:
    "Describe the role, tone, rules and examples. The answer format is handled for you. Save empty = use the default. ⌘↵ to save.",

  ideaPlaceholder: {
    reply: "Input idea (e.g. not yet, will send at 9am), then ↵",
    rewrite: "Input idea (e.g. add a point, more polite), then ↵",
  },
  applied: "Applied",
  direction: "Direction",
  vocabulary: "Vocabulary",
  usage: "Usage",
  phrases: "Common phrases",
  examples: "Examples",
  listenHint: (keys: string): string => `${keys} to listen to each one`,
  clipped: (max: string): string => `Text too long: only the first ${max} characters are sent`,
  insecure: "API Host uses http://: the API key and your text are sent unencrypted",
  insecureShort: "⚠️ http, not encrypted",
});

/** UI strings, read on each render so a Settings change applies on reopen. */
export const ui = () => strings(yourLanguage().name);
