import { getSelectedText, launchCommand, LaunchType, showHUD } from "@raycast/api";
import type { LLMRequest, Mode } from "./llm-view";

export type TextArgs = { arguments: { text?: string } };

// Runs as a no-view command. Input: text typed as the command argument in Raycast, otherwise the
// current selection (grabbed while the source app is still focused). Then opens the result view,
// so each run starts a fresh request.
export async function launchWithSelection(mode: Mode, typed?: string) {
  const startedAt = Date.now();
  const text = typed?.trim() || (await getSelectedText().catch(() => "")).trim();
  if (!text) {
    await showHUD("No text selected or typed");
    return;
  }
  const context: LLMRequest = { mode, text, startedAt };
  await launchCommand({ name: "result", type: LaunchType.UserInitiated, context });
}
