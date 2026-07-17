export type Priority = "P0" | "P1" | "P2" | "P3";
export type RiskLevel = "None" | "Low" | "Medium" | "High" | "Critical";
export type TaskStatus =
  | "Action Required"
  | "Waiting Customer"
  | "Waiting Internal"
  | "Scheduled"
  | "Blocked"
  | "Completed"
  | "Cancelled";

export type ProjectStage =
  | "Lead"
  | "Contacted"
  | "Replied"
  | "Qualified"
  | "Product Intro"
  | "Business Meeting"
  | "Sample Requested"
  | "Sample Sent"
  | "Sample Testing"
  | "Quotation"
  | "Market Research"
  | "Certification"
  | "Negotiation"
  | "Contract Review"
  | "Contract Signed"
  | "Payment"
  | "Shipment"
  | "Launch Preparation"
  | "First Sales"
  | "Monthly Operation"
  | "Reorder"
  | "Low Sales Recovery"
  | "Renewal"
  | "Paused"
  | "Terminated";

export type EventType =
  | "Lead Created"
  | "Customer Reply"
  | "Qualification Info"
  | "Product Interest"
  | "Sample Request"
  | "Sample Sent"
  | "Sample Received"
  | "Sample Feedback"
  | "Quotation Requested"
  | "Quotation Sent"
  | "Price Objection"
  | "Certification Question"
  | "Contract Sent"
  | "Contract Review"
  | "Contract Signed"
  | "Payment Commitment"
  | "Payment Received"
  | "Shipment"
  | "Launch Plan"
  | "Marketing Plan"
  | "Sales Data"
  | "Inventory Update"
  | "Low Sales Issue"
  | "After-sales Issue"
  | "Competitor Info"
  | "Channel Conflict"
  | "No Reply"
  | "Meeting Note";

export interface Country {
  id: string;
  name: string;
  chineseName: string;
  aliases: string[];
  region: string;
  timezone: string;
  workingDays: number[];
  weekendDays: number[];
  priorityMarket: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  aliases: string[];
  certification: string[];
  recommendedPriceRange: string;
}

export interface Customer {
  id: string;
  companyName: string;
  countryId: string;
  tier: "A" | "B" | "C" | "Watch";
  businessType: string[];
  channelCapability: string[];
  responseSpeed: "Fast" | "Normal" | "Slow" | "Unstable";
  investmentLevel: "High" | "Medium" | "Low" | "Unknown";
  entityStatus?: "confirmed" | "provisional" | "needs_review" | "merged" | "archived";
  aliases?: string[];
  missingFields?: string[];
  confidence?: number;
  originalMention?: string;
  dataSource?: "seed" | "user" | "agent" | "import";
  isDemo?: boolean;
}

export interface ContactRecord {
  id: string;
  name: string;
  customerId: string | null;
  role: string | null;
  decisionRole: string | null;
  entityStatus: "confirmed" | "provisional" | "needs_review" | "merged" | "archived";
  missingFields: string[];
  originalMention?: string;
  confidence?: number;
  dataSource?: "seed" | "user" | "agent" | "import";
  isDemo?: boolean;
}

export interface CustomerInventory {
  id: string;
  customerId: string;
  productId: string;
  quantity: number;
  updatedAt: string;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  productId: string;
  orderDate: string;
  paidAt: string | null;
  status: "Draft" | "Confirmed" | "Paid" | "Shipped" | "Cancelled";
  quantity: number;
  amount: number;
  currency: "USD" | "EUR" | "CNY";
  channel: string;
  paymentStatus?: string;
  fulfillmentStatus?: string;
  sourceEventId?: string | null;
  missingFields?: string[];
  shipmentDate?: string | null;
  trackingNumber?: string | null;
  customerNotifiedAt?: string | null;
  workflowInstanceId?: string | null;
  dataSource?: "seed" | "user" | "agent" | "import";
  isDemo?: boolean;
}

export interface Project {
  id: string;
  name: string;
  customerId: string;
  countryId: string;
  productId: string;
  type: string;
  currentStage: ProjectStage;
  stageStatus: "Active" | "Paused" | "Blocked" | "Won" | "Lost" | "Dormant";
  priority: Priority;
  healthScore: number;
  healthLevel: "Green" | "Yellow" | "Red";
  riskLevel: RiskLevel;
  nextAction: string;
  nextActionDue: string;
  lastActivityAt: string;
  expectedValue: number;
}

export interface Task {
  id: string;
  name: string;
  projectId: string | null;
  customerId?: string | null;
  orderId?: string | null;
  meetingId?: string | null;
  workflowInstanceId?: string | null;
  sourceEventId?: string | null;
  taskType?: string;
  type: "Follow Up" | "Prepare" | "Ask" | "Send" | "Check" | "Internal" | "Customer Form" | "Review";
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  deadlineType: "Hard Deadline" | "Recommended Follow-up";
  reminderLevel: "Normal" | "Important" | "Risk Alert";
  reason: string;
  dataSource?: "seed" | "user" | "agent" | "import";
  isDemo?: boolean;
  history?: string[];
}

export interface BusinessEventRecord {
  id: string;
  eventType: string;
  rawText: string;
  source: string;
  sourceUrl: string | null;
  occurredAt: string;
  capturedAt: string;
  parsedEntities: Record<string, unknown>;
  confidence: number;
  relatedCustomerId: string | null;
  relatedContactId: string | null;
  relatedOrderId: string | null;
  relatedMeetingId: string | null;
  relatedTaskId: string | null;
  workflowInstanceId: string | null;
  requiresConfirmation: boolean;
  confirmationQuestions: string[];
  status: string;
  processingLog: string[];
}

export interface WorkflowRecord {
  id: string;
  workflowType: string;
  status: string;
  relatedCustomerId: string | null;
  relatedContactId: string | null;
  relatedOrderId: string | null;
  relatedMeetingId: string | null;
  sourceEventId: string | null;
  context: Record<string, unknown>;
}

export interface MeetingRecord {
  id: string;
  customerId: string | null;
  contactId: string | null;
  status: string;
  intentText: string;
  scheduledAt: string | null;
  sourceEventId: string | null;
  workflowInstanceId: string | null;
  missingFields: string[];
}

export interface CheckpointRecord {
  id: string;
  checkpointType: string;
  status: string;
  prompt: string;
  options: string[];
  relatedCustomerId: string | null;
  relatedOrderId: string | null;
  relatedMeetingId: string | null;
  relatedTaskId: string | null;
  workflowInstanceId: string | null;
  sourceEventId: string | null;
  dueAt: string | null;
  payload: Record<string, unknown>;
}

export interface RecommendationRecord {
  id: string;
  recommendationType: string;
  title: string;
  observation: string;
  reason: string;
  recommendedAction: string;
  consequenceIfIgnored: string;
  relatedCustomerId: string | null;
  relatedProjectId: string | null;
  relatedOrderId: string | null;
  relatedMarketEventId: string | null;
  priority: Priority;
  confidence: number;
  actionableBySystem: boolean;
  approvalLevel: "auto" | "confirm" | "manual_only";
  suggestedDueAt: string | null;
  expiresAt: string | null;
  status: "new" | "viewed" | "accepted" | "dismissed" | "snoozed" | "executed" | "expired";
  deduplicationKey: string;
  sourceAgentRunId: string | null;
  evidence: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AgentRunRecord {
  id: string;
  agentType: string;
  triggerType: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  reasoningSummary: string;
  proposedActions: unknown[];
  executedActions: unknown[];
  nextRunAt: string | null;
}

export interface ActivityRecord {
  id: string;
  rawText: string;
  sourceChannel: "Manual";
  activityTime: string;
  customerId: string | null;
  projectId: string | null;
  productId: string | null;
  eventType: EventType;
  needsConfirmation: boolean;
}

export interface RiskEvent {
  id: string;
  projectId: string;
  type:
    | "Stalled Project"
    | "No Reply"
    | "Inventory Risk"
    | "Sell-through Drop"
    | "Price Risk"
    | "Marketing Not Prepared"
    | "Channel Conflict"
    | "Missing Decision Maker"
    | "Marketing Ineffective";
  level: RiskLevel;
  reason: string;
  recommendedAction: string;
  dueDate: string;
}

export interface MarketEvent {
  id: string;
  countryId: string;
  name: string;
  eventType: "Holiday" | "E-commerce" | "Trade Show" | "Sports" | "Campaign" | "Policy" | "Manual Note";
  eventDate: string;
  prepStartDate: string;
  importance: "High" | "Medium" | "Low";
  suggestedAction: string;
  sourceName?: string;
  sourceUrl?: string | null;
  publishedAt?: string | null;
  fetchedAt?: string | null;
  verifiedAt?: string | null;
  credibilityStatus?: "verified" | "sourced" | "inferred" | "internal_experience" | "needs_verification" | "expired" | "mock";
  confidence?: number;
  expiresAt?: string | null;
  recommendedPrepDays?: number;
  relatedCustomerIds?: string[];
  dataSource?: "seed" | "user" | "agent" | "import";
  isDemo?: boolean;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  type: "Customer" | "Country" | "Product" | "Objection" | "Template" | "Lesson" | "Market" | "AI Trend";
  summary: string;
  relatedProjectId?: string;
  relatedCountryId?: string;
  status: "Active" | "Needs Review" | "Deprecated";
  sourceName?: string;
  sourceUrl?: string | null;
  fetchedAt?: string | null;
  verifiedAt?: string | null;
  credibilityStatus?: "verified" | "sourced" | "inferred" | "internal_experience" | "needs_verification" | "expired" | "mock";
  confidence?: number;
  dataSource?: "seed" | "user" | "agent" | "import";
  isDemo?: boolean;
}

export interface SystemStatus {
  database: "connected" | "disconnected";
  databaseMode: "sqlite" | "postgresql" | "unknown";
  openAI: "live" | "mock" | "disabled";
  scheduler: "running" | "stopped";
  jobQueue: "running" | "queued" | "error" | "idle";
  marketResearch: "live" | "mock" | "disabled";
  feishu: "connected" | "not_configured" | "error";
  browserExtension: "available" | "not_built" | "not_developed" | "installed_unknown";
  lastAgentRun?: string | null;
  lastBriefingRun?: string | null;
  lastResearchRun?: string | null;
  lastSyncTime?: string | null;
}

export interface WorkspaceData {
  countries: Country[];
  products: Product[];
  customers: Customer[];
  contacts: ContactRecord[];
  inventory: CustomerInventory[];
  orders: OrderRecord[];
  projects: Project[];
  activities: ActivityRecord[];
  businessEvents: BusinessEventRecord[];
  workflows: WorkflowRecord[];
  meetings: MeetingRecord[];
  checkpoints: CheckpointRecord[];
  recommendations: RecommendationRecord[];
  agentRuns: AgentRunRecord[];
  tasks: Task[];
  risks: RiskEvent[];
  marketEvents: MarketEvent[];
  knowledge: KnowledgeItem[];
  systemStatus: SystemStatus;
}

export interface EntityMatch {
  matchedId: string | null;
  displayName: string | null;
  confidence: number;
  alternatives: string[];
  resolutionNote: string;
}

export interface RecommendedAction {
  taskName: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  dueLabel: string;
  reason: string;
  afterDone?: string;
}

export interface ParseResult {
  parserMode: "local_rules" | "openai" | "local_fallback";
  parserNote: string;
  rawActivity: {
    rawText: string;
    sourceChannel: "Manual";
    activityTime: string;
    language: "zh" | "en" | "mixed";
  };
  entityResolution: {
    customer: EntityMatch;
    project: EntityMatch;
    country: EntityMatch;
    product: EntityMatch;
  };
  structuredEvent: {
    eventType: EventType;
    suggestedStage: ProjectStage;
    customerIntent: string;
    customerCommitment: string | null;
    blockedReason: string | null;
    commitmentDate: string | null;
    riskSignals: string[];
    missingInfo: string[];
  };
  recommendedActions: RecommendedAction[];
  writePolicy: {
    canAutoCreateActivity: boolean;
    canAutoCreateTasks: boolean;
    canUpdateProjectStage: boolean;
    needsUserConfirmation: boolean;
    confirmationQuestions: string[];
  };
}
