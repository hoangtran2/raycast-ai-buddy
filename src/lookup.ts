import { Cache } from "@raycast/api";

/**
 * Dictionary lookup for a word / short phrase: ONE AI call returns every section as tagged lines,
 * so it can be rendered progressively while it streams (meaning first) and cached as a whole.
 */
export const isLookupText = (text: string) => text.trim().split(/\s+/).length <= 3;

export function lookupPrompt(target: "English" | "Vietnamese", guard: string): string {
  return `You are an English-Vietnamese learner's dictionary. The word or short phrase is inside <text> tags. ${guard}
Answer with exactly these lines, in this order, and nothing else:
MEANING: up to 3 common meanings in ${target}, most common first, separated by "; ". Never repeat the input unchanged.
CONTEXT: 1-2 short sentences in Vietnamese on when and in which situations the English word is used.
PHRASES: 3-4 of the most common English phrases with the English word, separated by " | ".
EX: a short natural English example with the English word in **bold** || its natural Vietnamese translation
EX: (second example)
EX: (third example; make one of the three about a workplace / software team when it fits)${
    target === "English" ? "\nThe English word is the first MEANING: CONTEXT, PHRASES and EX are about it." : ""
  }`;
}

export type Lookup = {
  meaning: string;
  meaningDone: boolean; // the MEANING line is complete (safe to use its first item)
  context: string;
  phrases: string[];
  examples: { en: string; vi: string }[];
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
        const [en, vi = ""] = v.split("||").map((p) => p.trim());
        if (en) result.examples.push({ en, vi });
        break;
      }
    }
  });
  if (!tagged) result.meaning = raw.trim(); // model ignored the format: still show something useful
  return result;
}

const cache = new Cache({ namespace: "lookup-v1" }); // bump when the prompt / format changes

export const lookupCacheKey = (text: string) => text.trim().toLowerCase();
export const getCachedLookup = (text: string) => cache.get(lookupCacheKey(text));
export const setCachedLookup = (text: string, raw: string) => cache.set(lookupCacheKey(text), raw);

/** Also drops the cache of the older separate "usage" call. */
export function clearLookupCache() {
  cache.clear();
  new Cache({ namespace: "usage-v1" }).clear();
}
