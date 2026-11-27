import {
  Action,
  ActionPanel,
  Color,
  Icon,
  Keyboard,
  List,
  openExtensionPreferences,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { getConfig, isRecommendedModel, listModels, modelFor } from "./llm";
import { chosenModel, ModelSlot, setModel } from "./model-store";
import { checkKey, keyStatus, KeyStatus } from "./key-status";

const BUILT_IN: { slot: ModelSlot; title: string; icon: string }[] = [
  { slot: "translate", title: "Buddy Translate", icon: "buddy-translate.png" },
  { slot: "reply", title: "Buddy Draft Reply", icon: "buddy-draft-reply.png" },
  { slot: "rewrite", title: "Buddy Polish English", icon: "buddy-polish.png" },
];

/**
 * Connection row at the top of AI Buddy: checks the key once per key (by loading
 * the model list) and shows whether it works. `withModels` adds a Choose Models action (Home).
 */
export function KeyStatusSection({
  withModels = false,
  withDetail = false,
  onModelsChanged,
}: {
  withModels?: boolean;
  withDetail?: boolean;
  onModelsChanged?: () => void;
}) {
  const { provider } = getConfig();
  const [status, setStatus] = useState<KeyStatus | undefined>(keyStatus);
  const [checking, setChecking] = useState(status === undefined);

  const run = (force: boolean) => {
    const controller = new AbortController();
    setChecking(true);
    checkKey(controller.signal, force)
      .then((s) => !controller.signal.aborted && setStatus(s))
      .finally(() => !controller.signal.aborted && setChecking(false));
    return controller;
  };
  useEffect(() => {
    if (status) return;
    const controller = run(false);
    return () => controller.abort();
  }, []);

  const subtitle = checking
    ? "Checking the API key…"
    : status?.ok
      ? `API key works · ${status.count} models`
      : (status?.error ?? "API key not checked");
  const icon = checking
    ? { source: Icon.CircleProgress, tintColor: Color.SecondaryText }
    : status?.ok
      ? { source: Icon.CheckCircle, tintColor: Color.Green }
      : { source: Icon.XMarkCircle, tintColor: Color.Red };
  const detail = withDetail ? (
    <List.Item.Detail
      markdown={
        status?.ok
          ? `## ✓ API key works\n\n**${provider.name}** · ${status.count} models available.\n\nPress **↵** to choose a model for all commands, or **⌘M** on a buddy for that one.`
          : `## ${checking ? "Checking the API key…" : "✗ API key problem"}\n\n${status?.error ?? ""}\n\nOpen **Settings** (⌘⇧,) to fix the Provider or the API Key, then **Check Again** (⌘R).`
      }
    />
  ) : undefined;

  return (
    <List.Section title="Connection">
      <List.Item
        title={provider.name}
        subtitle={subtitle}
        icon={icon}
        detail={detail}
        actions={
          <ActionPanel>
            {status?.ok && withModels && (
              <Action.Push
                title="Choose Models"
                icon={Icon.Stars}
                target={<ModelsList onChanged={onModelsChanged} />}
              />
            )}
            {!status?.ok && !checking && (
              <Action title="Open Settings" icon={Icon.Gear} onAction={openExtensionPreferences} />
            )}
            {/* Still offered when the check fails: a server without a model list takes a typed model name. */}
            {!status?.ok && withModels && (
              <Action.Push
                title="Choose Models"
                icon={Icon.Stars}
                target={<ModelsList onChanged={onModelsChanged} />}
              />
            )}
            <Action
              title="Check Again"
              icon={Icon.ArrowClockwise}
              shortcut={Keyboard.Shortcut.Common.Refresh}
              onAction={() => run(true)}
            />
            {status?.ok && (
              <Action
                title="Open Settings"
                icon={Icon.Gear}
                shortcut={{ modifiers: ["cmd", "shift"], key: "," }}
                onAction={openExtensionPreferences}
              />
            )}
          </ActionPanel>
        }
      />
    </List.Section>
  );
}

/** AI Buddy → Connection → Choose Models: the model of each command, for the current provider. */
export function ModelsList({ onChanged }: { onChanged?: () => void }) {
  const [, setVersion] = useState(0);
  const refresh = () => {
    setVersion((v) => v + 1);
    onChanged?.();
  };
  const { provider } = getConfig();

  const row = (slot: ModelSlot, title: string, icon: string) => {
    const own = chosenModel(provider.id, slot);
    return (
      <List.Item
        key={slot}
        title={title}
        icon={icon}
        subtitle={modelFor(slot)}
        accessories={[own ? { tag: { value: "chosen", color: Color.Blue } } : { text: "same as All Commands" }]}
        actions={
          <ActionPanel>
            <Action.Push
              title="Choose Model"
              icon={Icon.Stars}
              target={<ModelPicker slot={slot} title={title} onChanged={refresh} />}
            />
          </ActionPanel>
        }
      />
    );
  };

  return (
    <List navigationTitle={`Models · ${provider.name}`}>
      <List.Section title="All Commands">{row("default", "All Commands", "buddy.png")}</List.Section>
      <List.Section title="Commands">{BUILT_IN.map((b) => row(b.slot, b.title, b.icon))}</List.Section>
    </List>
  );
}

/**
 * Loads the provider's models (which also checks the API key) and saves the pick for one command.
 * A name that is not in the list can be typed and used as is (custom servers).
 */
export function ModelPicker({ slot, title, onChanged }: { slot: ModelSlot; title: string; onChanged?: () => void }) {
  const { pop } = useNavigation();
  const { provider, model: allCommands } = getConfig();
  const [models, setModels] = useState<string[]>();
  const [error, setError] = useState<string>();
  const [typed, setTyped] = useState("");
  const [view, setView] = useState<"recommended" | "all">("recommended");
  const current = chosenModel(provider.id, slot);

  useEffect(() => {
    const controller = new AbortController();
    listModels(controller.signal)
      .then(async (list) => {
        setModels(list);
        await showToast({ style: Toast.Style.Success, title: `API key works · ${list.length} models` });
      })
      .catch(async (e) => {
        if (controller.signal.aborted) return;
        const message = e instanceof Error ? e.message : String(e);
        setError(message);
        setModels([]);
        await showToast({
          style: Toast.Style.Failure,
          title: "Could not load models",
          message: message.split("\n")[0],
        });
      });
    return () => controller.abort();
  }, []);

  const choose = async (model: string | undefined) => {
    setModel(provider.id, slot, model);
    onChanged?.();
    await showToast({ style: Toast.Style.Success, title: `${title}: ${model ?? "default model"}` });
    pop();
  };

  const fallback =
    slot === "default"
      ? provider.defaultModel
        ? `Provider default (${provider.defaultModel})`
        : "No default: choose a model below or type its name"
      : `Same as All Commands (${allCommands})`;
  const name = typed.trim();
  // Recommended by default; typing searches every model.
  const shown =
    view === "all" || name ? (models ?? []) : (models ?? []).filter((m) => isRecommendedModel(m) || m === current);

  return (
    <List
      isLoading={models === undefined}
      navigationTitle={`Model · ${title}`}
      searchBarPlaceholder="Search models, or type a model name"
      onSearchTextChange={setTyped}
      searchBarAccessory={
        <List.Dropdown tooltip="Which models" value={view} onChange={(v) => setView(v as "recommended" | "all")}>
          <List.Dropdown.Item title="Recommended" value="recommended" />
          <List.Dropdown.Item title={`All Models${models ? ` (${models.length})` : ""}`} value="all" />
        </List.Dropdown>
      }
    >
      <List.Item
        title={fallback}
        icon={current ? Icon.Circle : Icon.CheckCircle}
        actions={
          <ActionPanel>
            <Action title="Use Default" icon={Icon.ArrowCounterClockwise} onAction={() => choose(undefined)} />
          </ActionPanel>
        }
      />
      {error && <List.Item title="Could not load models" subtitle={error.split("\n")[0]} icon={Icon.Warning} />}
      {shown.map((m) => (
        <List.Item
          key={m}
          title={m}
          icon={m === current ? Icon.CheckCircle : Icon.Circle}
          actions={
            <ActionPanel>
              <Action title="Use This Model" icon={Icon.Check} onAction={() => choose(m)} />
            </ActionPanel>
          }
        />
      ))}
      {name && !(models ?? []).includes(name) && (
        <List.Item
          title={`Use "${name}"`}
          subtitle="A model name that is not in the list"
          icon={Icon.Pencil}
          actions={
            <ActionPanel>
              <Action title={`Use "${name}"`} icon={Icon.Check} onAction={() => choose(name)} />
            </ActionPanel>
          }
        />
      )}
    </List>
  );
}
