export type ProviderId = "gemini" | "openai" | "claude" | "groq" | "openrouter" | "custom";

/** "openai" = OpenAI-compatible /chat/completions; "anthropic" = Claude Messages API. */
export type Protocol = "openai" | "anthropic";

export type Provider = {
  id: ProviderId;
  name: string;
  baseUrl: string;
  defaultModel: string;
  /** Where to create an API key. */
  keyUrl?: string;
  protocol: Protocol;
};

/** In the order of the Provider dropdown in Settings. Custom takes Base URL and Model from Settings. */
export const PROVIDERS: Record<ProviderId, Provider> = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-3.5-flash-lite",
    keyUrl: "https://aistudio.google.com/apikey",
    protocol: "openai",
  },
  openai: {
    id: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-5-mini",
    keyUrl: "https://platform.openai.com/api-keys",
    protocol: "openai",
  },
  claude: {
    id: "claude",
    name: "Claude",
    baseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-haiku-5-5",
    keyUrl: "https://platform.claude.com/settings/keys",
    protocol: "anthropic",
  },
  groq: {
    id: "groq",
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-20b",
    keyUrl: "https://console.groq.com/keys",
    protocol: "openai",
  },
  openrouter: {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "google/gemini-3.5-flash-lite",
    keyUrl: "https://openrouter.ai/settings/keys",
    protocol: "openai",
  },
  custom: { id: "custom", name: "Custom", baseUrl: "", defaultModel: "", protocol: "openai" },
};

/** The provider for a Settings value; unknown or missing falls back to Gemini (the default). */
export function providerOf(id: string | undefined): Provider {
  return id && id in PROVIDERS ? PROVIDERS[id as ProviderId] : PROVIDERS.gemini;
}
