import { detectSourceType, sendCapture, summarizeResult } from "./api-client.js";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "send-to-bd-os",
    title: "发送到 BD OS",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "send-to-bd-os" || !tab?.id) return;
  await captureFromTab(tab.id, info.selectionText || "");
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "send-selection-to-bd-os") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  await captureFromTab(tab.id);
});

async function captureFromTab(tabId, fallbackSelection = "") {
  try {
    const tab = await chrome.tabs.get(tabId);
    const response = await chrome.tabs.sendMessage(tabId, { type: "GET_SELECTION" }).catch(() => null);
    const selectedText = String(response?.selectedText || fallbackSelection || "").trim();
    if (!selectedText) {
      await notify("BD OS", "请先在网页中选中一段客户信息。");
      return;
    }

    const payload = {
      selectedText,
      pageTitle: response?.pageTitle || tab.title || "",
      pageUrl: response?.pageUrl || tab.url || "",
      sourceType: detectSourceType(response?.pageUrl || tab.url || "https://example.com"),
      capturedAt: response?.capturedAt || new Date().toISOString(),
      optionalContext: { entry: "context_menu_or_shortcut" }
    };

    await chrome.storage.local.set({ lastCapturePayload: payload, lastCaptureStatus: "pending_confirmation" });
    const result = await sendCapture(payload);
    await chrome.storage.local.set({ lastCaptureResult: result, lastCaptureStatus: "sent" });
    await notify("已发送到 BD OS", summarizeResult(result.result));
  } catch (error) {
    await chrome.storage.local.set({ lastCaptureError: error instanceof Error ? error.message : String(error), lastCaptureStatus: "error" });
    await notify("发送失败", error instanceof Error ? error.message : String(error));
  }
}

async function notify(title, message) {
  await chrome.notifications.create({
    type: "basic",
    iconUrl: "icon.svg",
    title,
    message
  });
}
