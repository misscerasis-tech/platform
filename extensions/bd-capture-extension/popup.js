import { detectSourceType, sendCapture, summarizeResult } from "./api-client.js";

const textArea = document.querySelector("#selectedText");
const source = document.querySelector("#source");
const resultBox = document.querySelector("#result");
const confirmButton = document.querySelector("#confirm");
const queueButton = document.querySelector("#queue");
const cancelButton = document.querySelector("#cancel");

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const selection = tab?.id ? await chrome.tabs.sendMessage(tab.id, { type: "GET_SELECTION" }).catch(() => null) : null;
const stored = await chrome.storage.local.get(["lastCapturePayload", "lastCaptureResult", "lastCaptureStatus"]);

const pageUrl = selection?.pageUrl || tab?.url || stored.lastCapturePayload?.pageUrl || "";
const sourceType = pageUrl ? detectSourceType(pageUrl) : "generic_web";
source.textContent = sourceType;
textArea.value = selection?.selectedText || stored.lastCapturePayload?.selectedText || "";

if (stored.lastCaptureResult) renderResult(stored.lastCaptureResult.result, stored.lastCaptureStatus);

confirmButton.addEventListener("click", () => submit("confirm"));
queueButton.addEventListener("click", () => submit("queue"));
cancelButton.addEventListener("click", async () => {
  await chrome.storage.local.set({ lastCaptureStatus: "cancelled" });
  window.close();
});

async function submit(intent) {
  const selectedText = textArea.value.trim();
  if (!selectedText) {
    renderMessage("请先选中或粘贴一段客户信息。");
    return;
  }

  const payload = {
    selectedText,
    pageTitle: selection?.pageTitle || tab?.title || "",
    pageUrl,
    sourceType,
    capturedAt: new Date().toISOString(),
    optionalContext: {
      entry: "popup",
      captureIntent: intent
    }
  };

  await chrome.storage.local.set({ lastCapturePayload: payload, lastCaptureStatus: "sending" });
  try {
    const response = await sendCapture(payload);
    await chrome.storage.local.set({ lastCaptureResult: response, lastCaptureStatus: intent === "queue" ? "queued" : "sent" });
    renderResult(response.result, intent === "queue" ? "已保存到待确认" : "已确认写入");
  } catch (error) {
    renderMessage(error instanceof Error ? error.message : String(error));
  }
}

function renderResult(result, status) {
  resultBox.hidden = false;
  resultBox.innerHTML = "";
  const lines = [
    status,
    summarizeResult(result),
    `任务：${result?.tasks?.map((item) => item.name).join(" / ") || "无"}`,
    `待确认：${result?.checkpoints?.map((item) => item.prompt).join(" / ") || "无"}`
  ];
  for (const line of lines) {
    const div = document.createElement("div");
    div.textContent = line;
    resultBox.appendChild(div);
  }
}

function renderMessage(message) {
  resultBox.hidden = false;
  resultBox.textContent = message;
}
