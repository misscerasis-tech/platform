chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "GET_SELECTION") return false;
  const selectedText = String(window.getSelection()?.toString() || "").trim();
  sendResponse({
    selectedText,
    pageTitle: document.title,
    pageUrl: location.href,
    capturedAt: new Date().toISOString()
  });
  return true;
});
