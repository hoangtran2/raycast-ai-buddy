import { Action, ActionPanel, Icon, openExtensionPreferences } from "@raycast/api";
import { ui } from "./i18n";
import { Provider } from "./providers";

/** "Get a key" (opens the provider's key page) + "Open Settings": shown wherever a key is missing or rejected. */
export function KeyActions({ provider }: { provider: Provider }) {
  const t = ui();
  return (
    <ActionPanel.Section>
      {provider.keyUrl && (
        <Action.OpenInBrowser
          title={t.getKey(provider.name, provider.id === "gemini")}
          url={provider.keyUrl}
          icon={Icon.Key}
        />
      )}
      <Action
        title="Open Settings"
        icon={Icon.Gear}
        shortcut={{ modifiers: ["cmd", "shift"], key: "," }}
        onAction={openExtensionPreferences}
      />
    </ActionPanel.Section>
  );
}
