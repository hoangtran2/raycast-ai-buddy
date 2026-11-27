import {
  Action,
  ActionPanel,
  Color,
  environment,
  Icon,
  Keyboard,
  List,
  openExtensionPreferences,
  showToast,
  Toast,
} from "@raycast/api";
import { useState } from "react";
import { getConfig, isInsecureEndpoint, modelFor } from "./llm";
import { LLMView, Mode } from "./llm-view";
import { clearLookupCache } from "./lookup";
import { clearPronunciationCache } from "./pronounce";
import { PromptForm } from "./prompts-view";
import { PROMPTS, PromptId } from "./prompts";
import { KeyStatusSection, ModelPicker } from "./models-view";
import { quickReplaceOn, setQuickReplace } from "./options";
import { ui } from "./i18n";

/** The prompts behind each buddy (Translate also writes the dictionary card and the Vocabulary panel). */
const PROMPTS_OF: Record<Mode, PromptId[]> = {
  translate: ["translate", "lookup", "vocab"],
  reply: ["reply"],
  rewrite: ["rewrite"],
};

const FEATURES: { mode: Mode; title: string; icon: string; hotkey: string }[] = [
  { mode: "translate", title: "Buddy Translate", icon: "buddy-translate.png", hotkey: "⌃⌘T" },
  { mode: "reply", title: "Buddy Draft Reply", icon: "buddy-draft-reply.png", hotkey: "⌃⌘R" },
  { mode: "rewrite", title: "Buddy Polish English", icon: "buddy-polish.png", hotkey: "⌃⌘E" },
];

export function BuddyHome() {
  const { baseUrl, model, provider } = getConfig();
  const t = ui();
  const [text, setText] = useState("");
  const [quickReplace, setQuick] = useState(quickReplaceOn);
  const toggleQuickReplace = async () => {
    const on = !quickReplace;
    setQuickReplace(on);
    setQuick(on);
    await showToast({
      style: Toast.Style.Success,
      title: on ? "Quick Replace on" : "Quick Replace off",
      message: on ? "The hotkey replaces the selected draft right away" : "The hotkey shows the result and lessons",
    });
  };
  const typed = text.trim();
  const host = baseUrl.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  const settingsAction = (
    <Action
      title="Open Settings"
      icon={Icon.Gear}
      shortcut={{ modifiers: ["cmd", "shift"], key: "," }}
      onAction={openExtensionPreferences}
    />
  );

  return (
    <List
      isShowingDetail
      filtering={false}
      onSearchTextChange={setText}
      searchBarPlaceholder="Type or paste text, then pick a buddy and press ↵"
    >
      {!typed && <KeyStatusSection withModels withDetail />}
      <List.Section
        title={typed ? t.runWith(`${typed.slice(0, 40)}${typed.length > 40 ? "…" : ""}`) : t.featuresSection}
      >
        {FEATURES.map((f) => (
          <List.Item
            key={f.mode}
            title={f.title}
            subtitle={t.featureSubtitle[f.mode]}
            icon={f.icon}
            detail={
              <List.Item.Detail
                markdown={t.guide[f.mode]}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.TagList title={t.hotkeyHint}>
                      <List.Item.Detail.Metadata.TagList.Item text={f.hotkey} color={Color.Blue} />
                    </List.Item.Detail.Metadata.TagList>
                    <List.Item.Detail.Metadata.Label title="Input" text={t.inputHint} />
                    <List.Item.Detail.Metadata.Label title="Model" text={modelFor(f.mode)} />
                    {f.mode === "rewrite" && (
                      <List.Item.Detail.Metadata.TagList title="Quick Replace">
                        <List.Item.Detail.Metadata.TagList.Item
                          text={quickReplace ? "On" : "Off"}
                          color={quickReplace ? Color.Green : Color.SecondaryText}
                        />
                      </List.Item.Detail.Metadata.TagList>
                    )}
                  </List.Item.Detail.Metadata>
                }
              />
            }
            actions={
              <ActionPanel>
                {typed ? (
                  <Action.Push
                    title={`Run ${f.title}`}
                    icon={Icon.Play}
                    target={<LLMView mode={f.mode} text={typed} startedAt={Date.now()} />}
                  />
                ) : null}
                <Action.Push
                  title="Choose Model"
                  icon={Icon.Stars}
                  shortcut={{ modifiers: ["cmd"], key: "m" }}
                  target={<ModelPicker slot={f.mode} title={f.title} />}
                />
                {PROMPTS_OF[f.mode].length === 1 ? (
                  <Action.Push
                    title="Edit Prompt"
                    icon={Icon.Pencil}
                    shortcut={Keyboard.Shortcut.Common.Edit}
                    target={<PromptForm id={PROMPTS_OF[f.mode][0]} />}
                  />
                ) : (
                  <ActionPanel.Submenu title="Edit Prompt" icon={Icon.Pencil} shortcut={Keyboard.Shortcut.Common.Edit}>
                    {PROMPTS_OF[f.mode].map((id) => (
                      <Action.Push key={id} title={PROMPTS[id].title} target={<PromptForm id={id} />} />
                    ))}
                  </ActionPanel.Submenu>
                )}
                {f.mode === "rewrite" && (
                  <Action
                    title={quickReplace ? "Turn off Quick Replace" : "Turn on Quick Replace"}
                    icon={quickReplace ? Icon.XMarkCircle : Icon.Bolt}
                    shortcut={{ modifiers: ["cmd", "shift"], key: "r" }}
                    onAction={toggleQuickReplace}
                  />
                )}
                {settingsAction}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.Section title={t.settingsSection}>
        <List.Item
          title="Settings"
          subtitle={t.settingsSubtitle}
          icon={{ source: Icon.Gear, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={t.settingsGuide}
              metadata={
                <List.Item.Detail.Metadata>
                  <List.Item.Detail.Metadata.Label title="Provider" text={provider.name} />
                  <List.Item.Detail.Metadata.Label title="Model (All Commands)" text={model} />
                  {provider.id === "custom" && <List.Item.Detail.Metadata.Label title="Endpoint" text={host} />}
                  {isInsecureEndpoint(baseUrl) && (
                    <List.Item.Detail.Metadata.TagList title="">
                      <List.Item.Detail.Metadata.TagList.Item text={t.insecureShort} color={Color.Red} />
                    </List.Item.Detail.Metadata.TagList>
                  )}
                </List.Item.Detail.Metadata>
              }
            />
          }
          actions={
            <ActionPanel>
              {settingsAction}
              <Action.ShowInFinder title="Show Data Folder" path={environment.supportPath} />
              <Action
                title="Clear Dictionary Cache"
                icon={Icon.Trash}
                style={Action.Style.Destructive}
                onAction={async () => {
                  clearPronunciationCache();
                  clearLookupCache();
                  await showToast({ style: Toast.Style.Success, title: "Dictionary cache cleared" });
                }}
              />
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}
