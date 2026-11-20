import { LaunchProps } from "@raycast/api";
import { BuddyHome } from "./home";
import { LLMRequest, LLMView } from "./llm-view";

// Opened by Buddy Translate / Draft Reply / Polish English with a launch context; opened directly, it is the home screen.
export default function Command({ launchContext }: LaunchProps<{ launchContext?: LLMRequest }>) {
  return launchContext?.text ? <LLMView {...launchContext} /> : <BuddyHome />;
}
