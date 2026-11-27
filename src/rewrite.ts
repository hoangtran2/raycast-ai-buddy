import { getSelectedText, LaunchProps } from "@raycast/api";
import { launchWithSelection, TextArgs } from "./launch";
import { quickReplaceOn } from "./options";
import { quickReplace } from "./quick-replace";

export default async function Command(props: LaunchProps<TextArgs>) {
  const typed = props.arguments.text?.trim();
  // Quick Replace works on a selected draft only: typed text has nothing to replace.
  if (!typed && quickReplaceOn()) {
    const selected = (await getSelectedText().catch(() => "")).trim();
    if (selected && (await quickReplace(selected))) return;
    // Could not (no selection, setup or network error): the usual view shows what happened.
    return launchWithSelection("rewrite", selected);
  }
  await launchWithSelection("rewrite", typed);
}
