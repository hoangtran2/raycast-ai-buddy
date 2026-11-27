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
const api = {
  getPreferenceValues: () => globalThis.__prefs,
  Cache,
  LocalStorage,
  environment: {
    supportPath: support,
    assetsPath: support,
  },
};
// UI components / enums are only touched at import time: a harmless stub for each of them.
const stub = new Proxy(function () {}, { get: () => stub });
const UI = "Action ActionPanel Alert Clipboard Color Detail Form Icon Keyboard LaunchType List Toast";
const FNS = "closeMainWindow confirmAlert getSelectedText showHUD launchCommand openExtensionPreferences showToast useNavigation";
for (const name of `${UI} ${FNS}`.split(" ")) api[name] = stub;
module.exports = api;
