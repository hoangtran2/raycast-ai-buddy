// Minimal stand-in for @raycast/api so src/ can run under plain Node in tests.
const os = require("os"),
  path = require("path"),
  fs = require("fs");
const support = fs.mkdtempSync(path.join(os.tmpdir(), "buddy-"));
globalThis.__prefs = {};
class Cache {
  constructor() {
    this.m = new Map();
  }
  get(k) {
    return this.m.get(k);
  }
  set(k, v) {
    this.m.set(k, v);
  }
  clear() {
    this.m.clear();
  }
}
const store = new Map();
const LocalStorage = {
  getItem: async (k) => store.get(k),
  setItem: async (k, v) => void store.set(k, String(v)),
  removeItem: async (k) => void store.delete(k),
};
// Raycast AI: globalThis.__raycastAI = { pro, chunks, error } drives it; __raycastAsk records the last call.
globalThis.__raycastAI = { pro: true, chunks: ["Hel", "lo"] };
const AI = {
  Model: { "Google_Gemini_3.5_Flash_Lite": "google-gemini-3.5-flash-lite", "Old_Alias": "google-gemini-3.5-flash-lite", "OpenAI_GPT-5.4_mini": "openai-gpt-5.4-mini" },
  ask(prompt, options) {
    globalThis.__raycastAsk = { prompt, options };
    const { chunks = [], error } = globalThis.__raycastAI;
    const listeners = [];
    const p = (async () => {
      for (const c of chunks) {
        await new Promise((r) => setTimeout(r, 5));
        listeners.forEach((l) => l(c));
      }
      if (error) throw new Error(error);
      return chunks.join("");
    })();
    p.on = (event, l) => event === "data" && listeners.push(l);
    return p;
  },
};
const api = {
  AI,
  getPreferenceValues: () => globalThis.__prefs,
  Cache,
  LocalStorage,
  environment: {
    supportPath: support,
    assetsPath: support,
    canAccess: (x) => x !== AI || globalThis.__raycastAI.pro,
  },
};
// UI components / enums are only touched at import time: a harmless stub for each of them.
const stub = new Proxy(function () {}, { get: () => stub });
const UI = "Action ActionPanel Alert Clipboard Color Detail Form Icon Keyboard LaunchType List Toast";
const FNS = "closeMainWindow confirmAlert getSelectedText showHUD launchCommand openExtensionPreferences showToast useNavigation";
for (const name of `${UI} ${FNS}`.split(" ")) api[name] = stub;
module.exports = api;
