const apiBaseInput = document.querySelector("#apiBase");
const saveButton = document.querySelector("#save");
const resetButton = document.querySelector("#reset");
const statusBox = document.querySelector("#status");

const DEFAULT_API_BASE = "http://localhost:3000";

const stored = await chrome.storage.sync.get(["apiBase"]);
apiBaseInput.value = stored.apiBase || DEFAULT_API_BASE;

saveButton.addEventListener("click", async () => {
  const apiBase = apiBaseInput.value.trim().replace(/\/$/, "") || DEFAULT_API_BASE;
  await chrome.storage.sync.set({ apiBase });
  showStatus(`已保存：${apiBase}`);
});

resetButton.addEventListener("click", async () => {
  await chrome.storage.sync.set({ apiBase: DEFAULT_API_BASE });
  apiBaseInput.value = DEFAULT_API_BASE;
  showStatus("已恢复默认本地地址。");
});

function showStatus(message) {
  statusBox.hidden = false;
  statusBox.textContent = message;
}
