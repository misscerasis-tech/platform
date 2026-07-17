export type AgentType =
  | "bd_orchestrator"
  | "pipeline_coach"
  | "order_operations"
  | "customer_growth"
  | "market_intelligence"
  | "capture_agent";

export type TriggerType =
  | "schedule"
  | "business_event"
  | "snooze_due"
  | "manual"
  | "market_update"
  | "capture";

export type ApprovalLevel = "auto" | "confirm" | "manual_only";

export type RecommendationStatus = "new" | "viewed" | "accepted" | "dismissed" | "snoozed" | "executed" | "expired";

export interface AgentRunRequest {
  agentType: AgentType;
  triggerType: TriggerType;
  triggerId?: string;
  now?: Date;
}

export interface AgentToolContext {
  agentRunId: string;
  agentType: AgentType;
  approvalGranted?: boolean;
  idempotencyKey?: string;
}

export interface AgentDecision {
  reasoningSummary: string;
  proposedActions: unknown[];
  executedActions: unknown[];
  nextRunAt?: Date | null;
}

export interface AgentContextSnapshot {
  customers: unknown[];
  projects: unknown[];
  tasks: unknown[];
  orders: unknown[];
  workflows: unknown[];
  checkpoints: unknown[];
  marketEvents: unknown[];
  recommendations: unknown[];
}
