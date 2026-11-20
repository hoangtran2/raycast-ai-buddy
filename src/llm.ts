import { environment, getPreferenceValues } from "@raycast/api";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type Prefs = {
  baseUrl: string;
  apiKey: string;
  model: string;
  fastMode: boolean;
  mwKey?: string;
};

type Shared = Partial<Pick<Prefs, "baseUrl" | "model">>; // keys are never shared: each user enters their own

/** Shared endpoint + model bundled by the installer (assets/buddy.config.json); missing = {}. */
function sharedConfig(): Shared {
  try {
    return JSON.parse(readFileSync(join(environment.assetsPath, "buddy.config.json"), "utf8"));
  } catch {
    return {};
  }
}

/**
 * Settings: what the user typed in Raycast Settings wins; Base URL and Model fall back to the
 * shared setup from the installer, so a new user only enters their API key.
 */
export function getConfig(): Prefs {
  const prefs = getPreferenceValues<Partial<Prefs>>();
  const shared = sharedConfig();
  const pick = (k: keyof Shared) => prefs[k]?.trim() || shared[k]?.trim() || "";
  return {
    baseUrl: pick("baseUrl"),
    apiKey: prefs.apiKey?.trim() ?? "",
    model: pick("model"),
    mwKey: prefs.mwKey?.trim() || undefined,
    fastMode: prefs.fastMode ?? true,
  };
}

const TIMEOUT_MS = 60_000; // a hung endpoint must not leave the view loading forever
const MAX_ERROR_BODY = 500;

function request(model: string, system: string, user: string, signal: AbortSignal, fast: boolean) {
  const { baseUrl, apiKey } = getConfig();
  return fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: true,
      // Skip "thinking": much faster for short chat text. Optional, as not every provider accepts it.
      ...(fast ? { reasoning_effort: "none" } : {}),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal,
  });
}

/** Streams the answer of an OpenAI-compatible /chat/completions endpoint. */
export async function* streamChat(
  model: string,
  system: string,
  user: string,
  signal: AbortSignal,
): AsyncGenerator<string> {
  const { baseUrl, fastMode } = getConfig();
  if (!baseUrl || !model)
    throw new Error("AI Buddy is not set up yet: open Buddy Home → Settings and fill in Base URL, API Key and Model.");
  const timed = AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]);
  let res = await request(model, system, user, timed, fastMode);
  // Some providers / models reject reasoning_effort: retry once without it instead of failing.
  let body = res.ok ? "" : await res.text();
  if (!res.ok && fastMode && res.status === 400 && /reasoning/i.test(body)) {
    res = await request(model, system, user, timed, false);
    body = res.ok ? "" : await res.text();
  }
  if (!res.ok || !res.body) {
    const detail = body.length > MAX_ERROR_BODY ? `${body.slice(0, MAX_ERROR_BODY)}…` : body;
    throw new Error(`${res.status} ${res.statusText} (${model} @ ${baseUrl})\n\n${detail}`);
  }

  const decoder = new TextDecoder();
  let buffer = "";
  // Returns true at the end of the stream.
  function* parse(line: string): Generator<string, boolean> {
    if (!line.startsWith("data:")) return false;
    const data = line.slice(5).trim();
    if (data === "[DONE]") return true;
    let event;
    try {
      event = JSON.parse(data);
    } catch {
      return false; // skip a malformed / keep-alive chunk instead of failing the whole answer
    }
    if (event.error) throw new Error(`Stream error (${model}): ${event.error.message ?? JSON.stringify(event.error)}`);
    const delta = event.choices?.[0]?.delta?.content;
    if (delta) yield delta;
    return false;
  }
  for await (const bytes of res.body) {
    buffer += decoder.decode(bytes, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (yield* parse(line)) return;
  }
  yield* parse(buffer.trim()); // last event without a trailing newline
}
