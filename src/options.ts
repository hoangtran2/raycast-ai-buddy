import { environment } from "@raycast/api";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Buddy options switched in AI Buddy (Raycast Settings can't be changed by the extension). */
type Options = { quickReplace?: boolean };

const file = () => join(environment.supportPath, "options.json");

function read(): Options {
  try {
    const data: unknown = JSON.parse(readFileSync(file(), "utf8"));
    return typeof data === "object" && data !== null && !Array.isArray(data) ? (data as Options) : {};
  } catch {
    return {};
  }
}

function write(options: Options) {
  mkdirSync(environment.supportPath, { recursive: true });
  writeFileSync(file(), JSON.stringify(options, null, 2));
}

/** Buddy Polish English → Quick Replace: the hotkey replaces the selected draft right away. Off by default. */
export const quickReplaceOn = () => read().quickReplace === true;

export function setQuickReplace(on: boolean) {
  write({ ...read(), quickReplace: on });
}
