import type { ApprovalLevel } from "./types";

export type ToolExecutionMode = "read" | "execute";

export const toolApprovalLevels: Record<string, ApprovalLevel> = {
  searchCustomers: "auto",
  getCustomerContext: "auto",
  getOpenWorkflows: "auto",
  getPendingOrders: "auto",
  getStalledProjects: "auto",
  getUpcomingMarketEvents: "auto",
  createRecommendation: "auto",
  createCheckpoint: "auto",
  createTask: "auto",
  rescheduleTask: "confirm",
  draftCustomerMessage: "confirm",
  requestMarketResearch: "auto",
  markOrderPaid: "confirm",
  sendExternalMessage: "manual_only"
};

export function canExecuteTool(toolName: string, approvalGranted = false) {
  const level = toolApprovalLevels[toolName] ?? "manual_only";
  if (level === "auto") return true;
  if (level === "confirm") return approvalGranted;
  return false;
}

export function getToolApprovalLevel(toolName: string): ApprovalLevel {
  return toolApprovalLevels[toolName] ?? "manual_only";
}
