import {
  Action,
  ActionPanel,
  Color,
  environment,
  getPreferenceValues,
  Icon,
  List,
  openExtensionPreferences,
  showToast,
  Toast,
} from "@raycast/api";
import { useState } from "react";
import { LLMView, Mode } from "./llm-view";
import { clearLookupCache } from "./lookup";
import { clearPronunciationCache } from "./pronounce";
import { PromptList } from "./prompts-view";

type Prefs = { baseUrl: string; model: string };

type Feature = {
  mode: Mode;
  title: string;
  subtitle: string;
  icon: string;
  hotkey: string;
  guide: string;
};

const FEATURES: Feature[] = [
  {
    mode: "translate",
    title: "Buddy Translate",
    subtitle: "Việt ⇄ Anh",
    icon: "buddy-translate.png",
    hotkey: "⌃⌘T",
    guide: `## 🌐 Buddy Translate
Dịch nhanh, tự nhận ngôn ngữ: tiếng Việt → tiếng Anh, còn lại → tiếng Việt. Giữ nguyên thuật ngữ kỹ thuật (PR, deploy, ticket…).

### Cách dùng
1. Bôi đen đoạn text ở bất kỳ app nào (Slack, Teams, trình duyệt…)
2. Bấm hotkey, kết quả hiện ngay kèm câu gốc

Hoặc gõ / dán text vào ô phía trên rồi bấm **↵**.

### 🔤 Phát âm (phần tiếng Anh)
- Từ / cụm ngắn: thẻ từ điển gồm loại từ (n, v…), IPA, nghĩa, cách dùng và 3 câu ví dụ
- Câu: **Từ vựng** ở cột phải: loại từ (n, v…), IPA và nghĩa
- Nghe (⌘L) bằng giọng hệ thống macOS

### Trong màn hình kết quả
- **↵** Copy bản dịch · **⌘L** Nghe phần tiếng Anh
- Từ đơn: **⌘1 ⌘2 ⌘3** nghe từng câu ví dụ
- **⌘⇧V** Dán vào app · **⌘O** Mở Cambridge · **⌘R** Dịch lại`,
  },
  {
    mode: "reply",
    title: "Buddy Draft Reply",
    subtitle: "Soạn nháp câu trả lời",
    icon: "buddy-draft-reply.png",
    hotkey: "⌃⌘R",
    guide: `## ↩️ Buddy Draft Reply
Gợi ý câu trả lời cho tin nhắn, đúng ngôn ngữ và xưng hô (anh/em, "Dạ okay"…).

### Cách dùng
1. Bôi đen tin nhắn (hoặc vài tin gần nhất để có ngữ cảnh)
2. Bấm hotkey, câu trả lời gợi ý hiện ra, sửa trực tiếp được
3. Chưa đúng ý? Gõ ý chính vào ô **💡 Idea** (tiếng Việt cũng được) rồi **↵**. Mỗi idea chỉnh tiếp trên bản hiện tại.

### Trong màn hình kết quả
- **↵** Copy câu trả lời (hoặc áp dụng idea nếu đang gõ)
- **⌘⇧V** Dán thẳng vào ô chat
- **⌘R** Viết lại từ đầu`,
  },
  {
    mode: "rewrite",
    title: "Buddy Polish English",
    subtitle: "Sửa tiếng Anh + học",
    icon: "buddy-polish.png",
    hotkey: "⌃⌘E",
    guide: `## ✏️ Buddy Polish English
Viết lại draft tiếng Anh cho đúng ngữ pháp, tự nhiên. Kèm **📘 Lessons**: các lỗi đã sửa và quy tắc ngữ pháp để học.

### Cách dùng
1. Gõ draft trong ô chat, bôi đen
2. Bấm hotkey, bản viết lại hiện ra, sửa trực tiếp được
3. Muốn thêm ý / đổi giọng văn? Gõ vào ô **💡 Idea** rồi **↵**
4. **↵** để thay draft đang bôi đen bằng bản mới

### Trong màn hình kết quả
- **↵** Thay draft (hoặc áp dụng idea nếu đang gõ)
- **⌘⇧C** Copy
- **⌘R** Viết lại từ đầu`,
  },
];

export function BuddyHome() {
  const { baseUrl, model } = getPreferenceValues<Prefs>();
  const [text, setText] = useState("");
  const typed = text.trim();
  const host = baseUrl.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  const settingsAction = (
    <Action
      title="Open Settings (API Key, Model, Hotkeys)"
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
      searchBarPlaceholder="Input text, then pick a buddy and press ↵"
      navigationTitle="AI Buddy"
    >
      <List.Section title={typed ? `Chạy với: "${typed.slice(0, 40)}${typed.length > 40 ? "…" : ""}"` : "Chức năng"}>
        {FEATURES.map((f) => (
          <List.Item
            key={f.mode}
            title={f.title}
            subtitle={f.subtitle}
            icon={f.icon}
            detail={
              <List.Item.Detail
                markdown={f.guide}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.TagList title="Gợi ý hotkey">
                      <List.Item.Detail.Metadata.TagList.Item text={f.hotkey} color={Color.Blue} />
                    </List.Item.Detail.Metadata.TagList>
                    <List.Item.Detail.Metadata.Label title="Input" text="Text bôi đen, hoặc gõ ở ô phía trên" />
                    <List.Item.Detail.Metadata.Label title="Model" text={model} />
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
                {settingsAction}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
      <List.Section title="Cài đặt">
        <List.Item
          title="Prompts"
          subtitle="Tuỳ chỉnh prompt từng buddy"
          icon={{ source: Icon.Text, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={`## ✍️ Prompts
Nhấn **↵** để xem và sửa prompt của từng buddy: vai trò, giọng văn, quy tắc xưng hô, ví dụ…

- **Translate** - dịch câu, đoạn văn
- **Dictionary Lookup** - thẻ từ điển khi tra từ / cụm ≤ 3 từ
- **Draft Reply** - soạn câu trả lời
- **Polish English** - sửa tiếng Anh + bài học
- **Vocabulary** - cột Từ vựng khi dịch câu

Phần định dạng output được code giữ cố định, nên sửa thoải mái không làm hỏng giao diện. Bản mặc định luôn khôi phục được (**⌃X**).

Lưu ở \`prompts.json\` trong Data Folder.`}
            />
          }
          actions={
            <ActionPanel>
              <Action.Push title="Edit Prompts" icon={Icon.Pencil} target={<PromptList />} />
              {settingsAction}
            </ActionPanel>
          }
        />
        <List.Item
          title="Settings"
          subtitle="API key, model, hotkey"
          icon={{ source: Icon.Gear, tintColor: Color.SecondaryText }}
          detail={
            <List.Item.Detail
              markdown={`## ⚙️ Settings
Nhấn **↵** để mở trang cài đặt của AI Buddy trong Raycast:

- **Base URL** - endpoint OpenAI-compatible (cliproxy, Ollama…)
- **API Key** - lưu trong Raycast (Keychain)
- **Model** - đổi model không cần sửa code
- **Hotkey** - gán phím tắt cho từng lệnh ở cột bên phải
- **Giọng đọc** - theo System voice của macOS (Accessibility → Read & Speak)

### Dữ liệu lưu trên máy
- **Từ đã tra** (nghĩa, IPA, cách dùng, ví dụ) - lưu để lần sau hiện ngay ⚡
- **Prompt đã sửa** - \`prompts.json\`
- ⌘K → **Show Data Folder** để xem · **Clear Dictionary Cache** để xoá

Gợi ý hotkey: **⌃⌘T** Translate · **⌃⌘R** Draft Reply · **⌃⌘E** Polish English`}
              metadata={
                <List.Item.Detail.Metadata>
                  <List.Item.Detail.Metadata.Label title="Model" text={model} />
                  <List.Item.Detail.Metadata.Label title="Endpoint" text={host} />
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
