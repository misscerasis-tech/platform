import type { ProcessInput } from "@/lib/workflow/models";

export interface FeishuBotMessagePayload {
  messageId: string;
  chatId: string;
  senderId: string;
  text: string;
  messageTime?: string;
}

export interface FeishuCardCallbackPayload {
  action: string;
  value: Record<string, unknown>;
  openId?: string;
}

export interface FeishuBitableSyncPlan {
  tableName: string;
  sourceModel: "customer" | "contact" | "project" | "task" | "business_event" | "order" | "meeting" | "checkpoint";
  mode: "mirror_to_bitable" | "import_from_bitable";
}

export function feishuMessageToProcessInput(payload: FeishuBotMessagePayload): ProcessInput {
  return {
    rawText: payload.text.trim(),
    source: "feishu_bot",
    sourceUrl: `feishu://message/${payload.messageId}`,
    occurredAt: payload.messageTime ? new Date(payload.messageTime) : new Date(),
    optionalContext: {
      chatId: payload.chatId,
      senderId: payload.senderId
    }
  };
}

export const defaultFeishuBitableSyncPlan: FeishuBitableSyncPlan[] = [
  { tableName: "Customers", sourceModel: "customer", mode: "mirror_to_bitable" },
  { tableName: "Projects", sourceModel: "project", mode: "mirror_to_bitable" },
  { tableName: "Tasks", sourceModel: "task", mode: "mirror_to_bitable" },
  { tableName: "Business Events", sourceModel: "business_event", mode: "mirror_to_bitable" },
  { tableName: "Orders", sourceModel: "order", mode: "mirror_to_bitable" },
  { tableName: "Checkpoints", sourceModel: "checkpoint", mode: "mirror_to_bitable" }
];
