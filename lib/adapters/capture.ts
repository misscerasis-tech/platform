export type CaptureSourceType = "gmail" | "outlook" | "whatsapp_web" | "linkedin" | "feishu_web" | "generic_web" | "manual";

export interface CapturePayload {
  selectedText: string;
  pageTitle?: string;
  pageUrl?: string;
  sourceType: CaptureSourceType;
  capturedAt?: string;
  optionalContext?: Record<string, unknown>;
}

export function normalizeCapturePayload(payload: CapturePayload) {
  return {
    rawText: payload.selectedText.trim(),
    source: payload.sourceType,
    sourceUrl: payload.pageUrl,
    occurredAt: payload.capturedAt ? new Date(payload.capturedAt) : new Date(),
    optionalContext: {
      pageTitle: payload.pageTitle,
      pageUrl: payload.pageUrl,
      ...payload.optionalContext
    }
  };
}
