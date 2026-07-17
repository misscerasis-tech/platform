export async function getApiBase() {
  const stored = await chrome.storage.sync.get({ apiBase: "http://localhost:3000" });
  return String(stored.apiBase || "http://localhost:3000").replace(/\/$/, "");
}

export async function sendCapture(payload) {
  const apiBase = await getApiBase();
  const response = await fetch(`${apiBase}/api/capture`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Capture failed with ${response.status}`);
  }

  return response.json();
}

export function detectSourceType(url) {
  const host = new URL(url).hostname.toLowerCase();
  if (host.includes("mail.google.com")) return "gmail";
  if (host.includes("outlook.") || host.includes("office.com")) return "outlook";
  if (host.includes("web.whatsapp.com")) return "whatsapp_web";
  if (host.includes("linkedin.com")) return "linkedin";
  if (host.includes("feishu.cn") || host.includes("larksuite.com")) return "feishu_web";
  return "generic_web";
}

export function summarizeResult(result) {
  const entities = result?.createdEntities?.map((item) => item.name).join(" / ") || "未新建候选实体";
  const eventType = result?.event?.eventType || "业务事件";
  const checkpoints = result?.checkpoints?.length ?? 0;
  return `${eventType} · ${entities} · 待确认 ${checkpoints}`;
}
