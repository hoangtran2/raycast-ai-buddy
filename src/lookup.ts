import { Cache } from "@raycast/api";
import { promptHash } from "./prompts";

/**
 * Dictionary lookup for a word / short phrase: ONE AI call (prompt "lookup") returns every section
 * as tagged lines, so it can be rendered progressively while it streams and cached as a whole.
 */
export const isLookupText = (text: string) => text.trim().split(/\s+/).length <= 3;

export type Lookup = {
  meaning: string;
  meaningDone: boolean; // the MEANING line is complete (safe to use its first item)
  context: string;
  phrases: string[];
  examples: { en: string; ipa: string; vi: string }[];
};

const VOWELS = new Set("aeiouæɑɒɔəɛɜɪʊʌɐɚɝɘɵɨʉyøœ");
const bare = (token: string) => token.replace(/[*ˈˌːˑ]/g, "");
const isVowel = (c = "") => VOWELS.has(c);
const isConsonant = (c = "") => /\p{L}/u.test(c) && !isVowel(c);

/** Linking across words: consonant → vowel ("ˈriːtʃ‿aʊər") and the same consonant twice ("bʌɡ‿ɡoʊ"). */
function links(a: string, b: string) {
  const end = bare(a).at(-1);
  const start = bare(b)[0];
  return isConsonant(end) && (isVowel(start) || end === start);
}

/**
 * Makes the connected-speech marks always visible, whatever the model managed: ˈ for stress,
 * | at the commas of the sentence, ‿ for linking, and **bold** on the sentence stress (by default
 * the last stressed word, as in most neutral English sentences). Small models often skip these.
 */
function annotateIpa(core: string, en: string, complete: boolean) {
  const tokens = core
    .replace(/['’ʼ]/g, "ˈ")
    .replace(/‿/g, " ") // recomputed below
    .split(/\s+/)
    .filter(Boolean);
  if (complete && !tokens.includes("|")) {
    const words = en.replace(/\*\*/g, "").split(/\s+/);
    if (words.length === tokens.length)
      for (let i = words.length - 2; i >= 0; i--) if (/[,;:—–]$/.test(words[i])) tokens.splice(i + 1, 0, "|");
  }
  if (complete && !core.includes("**")) {
    const i = tokens.findLastIndex((t) => t.includes("ˈ"));
    if (i >= 0) tokens[i] = `**${tokens[i]}**`;
  }
  return tokens.reduce((out, t, i) => {
    if (i === 0) return t;
    const prev = tokens[i - 1];
    return out + (t !== "|" && prev !== "|" && links(prev, t) ? "‿" : " ") + t;
  }, "");
}

/** "/.../" with the connected-speech marks, keeping **bold** but no other markdown; "" when the model gave none. */
const formatIpa = (ipa: string, en: string, complete: boolean) => {
  let core = ipa.replace(/[_`]/g, "").trim();
  if (/^\*\*\/.*\/\*\*$/.test(core)) core = core.slice(2, -2); // bold wrapped around the slashes
  core = core.replace(/^\/+|\/+$/g, "").trim();
  return core ? `/${annotateIpa(core, en, complete)}/` : "";
};

/** Parses the (possibly still streaming) tagged lines; untagged output is treated as the meaning. */
export function parseLookup(raw: string): Lookup {
  const result: Lookup = { meaning: "", meaningDone: false, context: "", phrases: [], examples: [] };
  const lines = raw.split("\n");
  let tagged = false;
  lines.forEach((line, i) => {
    const m = line.match(/^\s*(MEANING|CONTEXT|PHRASES|EX)\s*:\s*(.*)$/i);
    if (!m) return;
    tagged = true;
    const [, tag, value] = m;
    const v = value.trim();
    switch (tag.toUpperCase()) {
      case "MEANING":
        result.meaning = v;
        result.meaningDone = i < lines.length - 1;
        break;
      case "CONTEXT":
        result.context = v;
        break;
      case "PHRASES":
        result.phrases = v
          .split("|")
          .map((p) => p.trim())
          .filter(Boolean);
        break;
      case "EX": {
        // "en || ipa || vi". Two parts: "en || /ipa…" still streaming, or an older "en || vi" with no IPA.
        const parts = v.split("||").map((p) => p.trim());
        const second = parts[1] ?? "";
        const [en, ipa, vi] =
          parts.length >= 3 ? parts : second.startsWith("/") ? [parts[0], second, ""] : [parts[0], "", second];
        if (en && result.examples.length < 3)
          result.examples.push({ en, ipa: formatIpa(ipa, en, parts.length >= 3), vi }); // ⌘1-⌘3
        break;
      }
    }
  });
  if (!tagged) result.meaning = raw.trim(); // model ignored the format: still show something useful
  return result;
}

const cache = new Cache({ namespace: "lookup-v1" }); // bump when the prompt / format changes

// Keyed by prompt too: editing the lookup prompt looks words up again.
const key = (text: string, system: string) => `${promptHash(system)}|${text.trim().toLowerCase()}`;
export const getCachedLookup = (text: string, system: string) => cache.get(key(text, system));
export const setCachedLookup = (text: string, system: string, raw: string) => cache.set(key(text, system), raw);

/** Also drops the cache of the older separate "usage" call. */
export function clearLookupCache() {
  cache.clear();
  new Cache({ namespace: "usage-v1" }).clear();
}
