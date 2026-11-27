import {
  Action,
  ActionPanel,
  Alert,
  confirmAlert,
  Detail,
  Form,
  getSelectedText,
  Icon,
  Keyboard,
  LaunchProps,
  List,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { CustomCommand, deleteCommand, loadCommands, newCommandId, quicklinkFor, saveCommand } from "./custom-commands";
import { LLMView } from "./llm-view";
import { ModelPicker } from "./models-view";

const ICONS = ["✨", "📝", "👔", "📋", "💡", "🔍", "✅", "📧", "🗣", "🧠", "🎯", "🛠"];

/**
 * Buddy Custom Commands: the user's own prompt commands. Opened from a Quicklink with { commandId } it runs
 * that command on the selected text right away; opened directly it lists them.
 */
export default function Command({ launchContext }: LaunchProps<{ launchContext?: { commandId?: string } }>) {
  const id = launchContext?.commandId;
  if (id) {
    const command = loadCommands().find((c) => c.id === id);
    if (!command)
      return <Detail markdown={"## Command not found\n\nIt was deleted. Remove its Quicklink in Raycast."} />;
    return <CustomRun command={command} />;
  }
  return <CommandList />;
}

/** Runs a command on the typed text, else the selected text, else asks for the text. */
function CustomRun({ command, typed = "" }: { command: CustomCommand; typed?: string }) {
  const [text, setText] = useState<string | undefined>(typed.trim() || undefined);
  const [startedAt] = useState(Date.now());

  useEffect(() => {
    if (text !== undefined) return;
    getSelectedText()
      .catch(() => "")
      .then((selected) => setText(selected.trim()));
  }, []);

  if (text === undefined) return <Detail isLoading markdown="" navigationTitle={`${command.icon} ${command.name}`} />;
  if (!text) return <TextForm command={command} />;
  return <LLMView mode="custom" text={text} startedAt={startedAt} custom={command} />;
}

function TextForm({ command }: { command: CustomCommand }) {
  const { push } = useNavigation();
  const [error, setError] = useState<string>();
  return (
    <Form
      navigationTitle={`${command.icon} ${command.name}`}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={`Run ${command.name}`}
            icon={Icon.Play}
            onSubmit={({ text }: { text: string }) => {
              if (!text.trim()) return setError("Please input some text");
              push(<LLMView mode="custom" text={text.trim()} startedAt={Date.now()} custom={command} />);
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="text"
        title="📝 Input"
        placeholder="Text to run the command on"
        error={error}
        onChange={() => error && setError(undefined)}
        autoFocus
      />
    </Form>
  );
}

export function CommandList() {
  const [commands, setCommands] = useState(loadCommands);
  const [typed, setTyped] = useState("");
  const refresh = () => setCommands(loadCommands());

  const createAction = (
    <Action.Push
      title="Create Command"
      icon={Icon.Plus}
      shortcut={Keyboard.Shortcut.Common.New}
      target={<CommandForm onSaved={refresh} />}
    />
  );

  return (
    <List
      navigationTitle="Buddy Custom Commands"
      searchBarPlaceholder="Type text to run a command on, or select text first"
      filtering={false}
      onSearchTextChange={setTyped}
    >
      <List.Section title="Custom Commands">
        {commands.map((c) => (
          <List.Item
            key={c.id}
            title={`${c.icon} ${c.name}`}
            subtitle={c.prompt.replace(/\s+/g, " ").slice(0, 80)}
            actions={
              <ActionPanel>
                <Action.Push
                  title={`Run ${c.name}`}
                  icon={Icon.Play}
                  target={<CustomRun command={c} typed={typed} />}
                />
                <Action.Push
                  title="Edit Command"
                  icon={Icon.Pencil}
                  shortcut={Keyboard.Shortcut.Common.Edit}
                  target={<CommandForm command={c} onSaved={refresh} />}
                />
                <Action.Push
                  title="Choose Model"
                  icon={Icon.Stars}
                  shortcut={{ modifiers: ["cmd"], key: "m" }}
                  target={<ModelPicker slot={`custom:${c.id}`} title={`${c.icon} ${c.name}`} />}
                />
                <Action.CreateQuicklink
                  title="Create Quicklink (for a Hotkey)"
                  quicklink={{ name: `AI Buddy: ${c.name}`, link: quicklinkFor(c.id) }}
                />
                {createAction}
                <Action
                  title="Delete Command"
                  icon={Icon.Trash}
                  style={Action.Style.Destructive}
                  shortcut={{ modifiers: ["ctrl"], key: "x" }}
                  onAction={async () => {
                    const ok = await confirmAlert({
                      title: `Delete "${c.name}"?`,
                      message: "Its Quicklink, if any, will stop working.",
                      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
                    });
                    if (!ok) return;
                    deleteCommand(c.id);
                    refresh();
                    await showToast({ style: Toast.Style.Success, title: "Command deleted" });
                  }}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.Section title="New">
        <List.Item
          title="Create Command"
          subtitle="Your own prompt, run on the selected text"
          icon={Icon.Plus}
          actions={<ActionPanel>{createAction}</ActionPanel>}
        />
      </List.Section>
    </List>
  );
}

function CommandForm({ command, onSaved }: { command?: CustomCommand; onSaved: () => void }) {
  const { pop } = useNavigation();
  const [nameError, setNameError] = useState<string>();
  const [promptError, setPromptError] = useState<string>();

  return (
    <Form
      navigationTitle={command ? `Edit · ${command.name}` : "Create Command"}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save Command"
            icon={Icon.Check}
            onSubmit={async (values: { name: string; icon: string; prompt: string }) => {
              const name = values.name.trim();
              const prompt = values.prompt.trim();
              if (!name) setNameError("Please enter a name");
              if (!prompt) setPromptError("Please write the prompt");
              if (!name || !prompt) return;
              saveCommand({ id: command?.id ?? newCommandId(), name, icon: values.icon, prompt });
              onSaved();
              await showToast({ style: Toast.Style.Success, title: `Saved "${name}"` });
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="name"
        title="Name"
        placeholder="e.g. Summarize"
        defaultValue={command?.name}
        error={nameError}
        onChange={() => nameError && setNameError(undefined)}
        autoFocus
      />
      <Form.Dropdown id="icon" title="Icon" defaultValue={command?.icon ?? ICONS[0]}>
        {ICONS.map((i) => (
          <Form.Dropdown.Item key={i} value={i} title={i} />
        ))}
      </Form.Dropdown>
      <Form.TextArea
        id="prompt"
        title="Prompt"
        placeholder="What should the AI do with the selected text? e.g. Summarize it in 3 bullet points in {language}."
        defaultValue={command?.prompt}
        error={promptError}
        onChange={() => promptError && setPromptError(undefined)}
        enableMarkdown={false}
      />
      <Form.Description
        title="Tips"
        text={
          "{language} becomes your Native Language. The selected text is sent with the prompt.\nAfter saving: ⌘K → Create Quicklink, then give the Quicklink a hotkey in Raycast."
        }
      />
    </Form>
  );
}
