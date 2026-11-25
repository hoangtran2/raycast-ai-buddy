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

/** "/.../" keeping **bold** (sentence stress) but no other markdown, or "" when the model gave none. */
const formatIpa = (ipa: string) => {
  let core = ipa.replace(/[_`]/g, "").trim();
  if (/^\*\*\/.*\/\*\*$/.test(core)) core = core.slice(2, -2); // bold wrapped around the slashes
  core = core.replace(/^\/+|\/+$/g, "").trim();
  return core ? `/${core}/` : "";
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
        if (en && result.examples.length < 3) result.examples.push({ en, ipa: formatIpa(ipa), vi }); // ⌘1-⌘3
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
