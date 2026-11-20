import { getPreferenceValues } from "@raycast/api";

export type Prefs = {
  baseUrl: string;
  apiKey: string;
  model: string;
  fastMode: boolean;
  voice: string; // "system" or a `say -v` voice name
  mwKey?: string;
};

/** Streams the answer of an OpenAI-compatible /chat/completions endpoint. */
export async function* streamChat(
  model: string,
  system: string,
  user: string,
  signal: AbortSignal,
): AsyncGenerator<string> {
  const { baseUrl, apiKey, fastMode } = getPreferenceValues<Prefs>();
  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: true,
      // Skip "thinking": much faster for short chat text. Optional, as not every provider accepts it.
      ...(fastMode ? { reasoning_effort: "none" } : {}),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`${res.status} ${res.statusText} (${model} @ ${baseUrl})\n\n${await res.text()}`);
  }

  const decoder = new TextDecoder();
  let buffer = "";
  for await (const bytes of res.body) {
    buffer += decoder.decode(bytes, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      let event;
      try {
        event = JSON.parse(data);
      } catch {
        continue; // skip a malformed / keep-alive chunk instead of failing the whole answer
      }
      if (event.error)
        throw new Error(`Stream error (${model}): ${event.error.message ?? JSON.stringify(event.error)}`);
      const delta = event.choices?.[0]?.delta?.content;
      if (delta) yield delta;
    }
  }
}

/** Whole answer in one string (for small helper calls). */
export async function chatOnce(system: string, user: string, signal: AbortSignal): Promise<string> {
  const { model } = getPreferenceValues<Prefs>();
  let out = "";
  for await (const chunk of streamChat(model, system, user, signal)) out += chunk;
  return out;
}
