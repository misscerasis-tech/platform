export type EntityStatus = "confirmed" | "provisional" | "needs_review" | "merged" | "archived";
export type MatchKind = "exact_match" | "likely_match" | "multiple_matches" | "no_match";

export interface DbCustomer {
  id: string;
  companyName: string;
  countryId?: string | null;
  entityStatus: EntityStatus;
  sourceEventId?: string | null;
  confidence: number;
  aliases: string[];
  missingFields: string[];
  confirmedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbContact {
  id: string;
  name: string;
  customerId?: string | null;
  countryId?: string | null;
  role?: string | null;
  decisionRole?: string | null;
  entityStatus: EntityStatus;
  sourceEventId?: string | null;
  confidence: number;
  aliases: string[];
  missingFields: string[];
  confirmedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbProject {
  id: string;
  name: string;
  customerId?: string | null;
  countryId?: string | null;
  productId?: string | null;
  currentStage: string;
  entityStatus: EntityStatus;
  sourceEventId?: string | null;
  confidence: number;
  aliases: string[];
  missingFields: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbBusinessEvent {
  id: string;
  eventType: string;
  rawText: string;
  source: string;
  sourceUrl?: string | null;
  occurredAt: Date;
  capturedAt: Date;
  parsedEntities: Record<string, unknown>;
  confidence: number;
  relatedCustomerId?: string | null;
  relatedContactId?: string | null;
  relatedProjectId?: string | null;
  relatedOrderId?: string | null;
  relatedMeetingId?: string | null;
  relatedTaskId?: string | null;
  workflowInstanceId?: string | null;
  requiresConfirmation: boolean;
  confirmationQuestions: string[];
  status: string;
  createdBy: string;
  processingLog: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbTask {
  id: string;
  name: string;
  relatedProjectId?: string | null;
  relatedCustomerId?: string | null;
  relatedOrderId?: string | null;
  relatedMeetingId?: string | null;
  workflowInstanceId?: string | null;
  taskType: string;
  status: string;
  priority: string;
  dueAt?: Date | null;
  suggestedDueAt?: Date | null;
  hardDeadline?: Date | null;
  snoozedUntil?: Date | null;
  recurrence?: string | null;
  reminderLevel: string;
  reminderReason?: string | null;
  timezone?: string | null;
  sourceEventId?: string | null;
  history: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbMeeting {
  id: string;
  customerId?: string | null;
  contactId?: string | null;
  projectId?: string | null;
  status: string;
  intentText: string;
  scheduledAt?: Date | null;
  timezone?: string | null;
  sourceEventId?: string | null;
  workflowInstanceId?: string | null;
  missingFields: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbOrder {
  id: string;
  customerId?: string | null;
  projectId?: string | null;
  productId?: string | null;
  orderDate: Date;
  quantity?: number | null;
  unitPrice?: number | null;
  currency: string;
  totalAmount?: number | null;
  paymentTerms?: string | null;
  expectedPaymentDate?: Date | null;
  paymentStatus: string;
  paymentDate?: Date | null;
  fulfillmentStatus: string;
  shipmentDate?: Date | null;
  trackingNumber?: string | null;
  customerNotifiedAt?: Date | null;
  deliveryDate?: Date | null;
  sourceEventId?: string | null;
  workflowInstanceId?: string | null;
  missingFields: string[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbWorkflowInstance {
  id: string;
  workflowType: string;
  status: string;
  relatedCustomerId?: string | null;
  relatedContactId?: string | null;
  relatedProjectId?: string | null;
  relatedOrderId?: string | null;
  relatedMeetingId?: string | null;
  sourceEventId?: string | null;
  context: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface DbCheckpoint {
  id: string;
  checkpointType: string;
  status: string;
  prompt: string;
  options: string[];
  relatedCustomerId?: string | null;
  relatedOrderId?: string | null;
  relatedMeetingId?: string | null;
  relatedTaskId?: string | null;
  workflowInstanceId?: string | null;
  sourceEventId?: string | null;
  dueAt?: Date | null;
  payload: Record<string, unknown>;
  response?: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface WorkflowContext {
  recentEvents: DbBusinessEvent[];
  recentCustomers: DbCustomer[];
  recentContacts: DbContact[];
  openTasks: DbTask[];
  activeWorkflows: DbWorkflowInstance[];
  pendingOrders: DbOrder[];
  pendingMeetings: DbMeeting[];
  provisionalCustomers: DbCustomer[];
}

export interface ProcessInput {
  rawText: string;
  source?: string;
  sourceUrl?: string;
  occurredAt?: Date;
  optionalContext?: Record<string, unknown>;
}

export interface ProcessResult {
  message: string;
  event: DbBusinessEvent;
  createdEntities: Array<{ type: string; id: string; name: string; status: EntityStatus }>;
  updatedEntities: Array<{ type: string; id: string; name: string }>;
  tasks: DbTask[];
  checkpoints: DbCheckpoint[];
  workflows: DbWorkflowInstance[];
  meetings: DbMeeting[];
  orders: DbOrder[];
  processingLog: string[];
}
