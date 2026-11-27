# Family build (not part of the Store extension)

1. `npm test && bash scripts/pack.sh`: tests, lint, builds `share/AI-Buddy.zip`, ready to drag into chat. (First time only: copy `scripts/buddy.config.example.json` to `assets/buddy.config.json` with the endpoint URL and model; no keys, the pack script refuses them.)
2. Create one API key per person on the endpoint and send it separately (chat), never inside the zip.
3. On their Mac (Raycast installed), following `HUONG-DAN-CAI.txt` in the zip: unzip, then in Terminal type `bash ` and drag in **Install AI Buddy.command** (avoids the Gatekeeper block on downloaded scripts; double-click also works after System Settings → Privacy & Security → Open Anyway). It downloads Node.js into `~/.ai-buddy` if needed, installs to `~/.ai-buddy/app` and loads AI Buddy into Raycast. On first launch Raycast asks for their own API key.
4. Updates: run it again and send the new zip and run the installer again; hotkeys and settings are kept.

The family zip sets Provider to Custom, so the shared API Host and model apply; an API Host typed in Settings or a model chosen in AI Buddy → Models wins.

