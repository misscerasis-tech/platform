import { prisma } from "@/lib/prisma";
import { parseJsonArray, parseJsonObject } from "@/lib/json";
import { seedWorkspace } from "@/lib/seed";
import type {
  ActivityRecord,
  BusinessEventRecord,
  CheckpointRecord,
  ContactRecord,
  Country,
  Customer,
  CustomerInventory,
  KnowledgeItem,
  MarketEvent,
  MeetingRecord,
  OrderRecord,
  Priority,
  Product,
  Project,
  RecommendationRecord,
  ProjectStage,
  RiskEvent,
  Task,
  TaskStatus,
  WorkflowRecord
} from "@/lib/types";

const UNKNOWN_COUNTRY_ID = "MKT-UNKNOWN";
const UNKNOWN_PRODUCT_ID = "PRD-UNKNOWN";

export async function getDashboardWorkspace() {
  try {
    const [
      countryRows,
      productRows,
      customerRows,
      contactRows,
      inventoryRows,
      orderRows,
      projectRows,
      taskRows,
      eventRows,
      workflowRows,
      meetingRows,
      checkpointRows,
      recommendationRows,
      agentRunRows,
      riskRows,
      marketRows,
      knowledgeRows
    ] = await Promise.all([
      prisma.country.findMany({ where: { deletedAt: null }, orderBy: { id: "asc" } }),
      prisma.product.findMany({ where: { deletedAt: null }, orderBy: { id: "asc" } }),
      prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } }),
      prisma.contact.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } }),
      prisma.inventory.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } }),
      prisma.orderRecord.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } }),
      prisma.project.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } }),
      prisma.task.findMany({ where: { deletedAt: null }, orderBy: [{ status: "asc" }, { dueAt: "asc" }] }),
      prisma.businessEvent.findMany({ where: { deletedAt: null }, orderBy: { capturedAt: "desc" }, take: 80 }),
      prisma.workflowInstance.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 80 }),
      prisma.meeting.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 80 }),
      prisma.checkpoint.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 80 }),
      prisma.recommendation.findMany({ where: { deletedAt: null }, orderBy: [{ status: "asc" }, { updatedAt: "desc" }], take: 80 }),
      prisma.agentRun.findMany({ where: { deletedAt: null }, orderBy: { startedAt: "desc" }, take: 20 }),
      prisma.riskEvent.findMany({ where: { deletedAt: null }, orderBy: { dueDate: "asc" } }),
      prisma.marketEvent.findMany({ where: { deletedAt: null }, orderBy: { eventDate: "asc" } }),
      prisma.knowledgeItem.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } })
    ]);

    if (!countryRows.length && !productRows.length && !customerRows.length) return seedWorkspace;

    const countries: Country[] = [
      ...countryRows.map((country) => ({
        id: country.id,
        name: country.name,
        chineseName: country.chineseName,
        aliases: parseJsonArray<string>(country.aliases),
        region: country.region,
        timezone: country.timezone,
        workingDays: parseJsonArray<number>(country.workingDays),
        weekendDays: parseJsonArray<number>(country.weekendDays),
        priorityMarket: country.priorityMarket
      })),
      unknownCountry()
    ].filter(uniqueById);

    const products: Product[] = [
      ...productRows.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category ?? "Uncategorized",
        aliases: parseJsonArray<string>(product.aliases),
        certification: parseJsonArray<string>(product.certification),
        recommendedPriceRange: product.recommendedPriceRange ?? "待确认"
      })),
      unknownProduct()
    ].filter(uniqueById);

    const customers: Customer[] = customerRows.map((customer) => ({
      id: customer.id,
      companyName: customer.companyName,
      countryId: customer.countryId ?? UNKNOWN_COUNTRY_ID,
      tier: tier(customer.tier),
      businessType: parseJsonArray<string>(customer.businessType),
      channelCapability: parseJsonArray<string>(customer.channels),
      responseSpeed: responseSpeed(customer.responseSpeed),
      investmentLevel: investmentLevel(customer.investmentLevel),
      entityStatus: entityStatus(customer.entityStatus),
      aliases: parseJsonArray<string>(customer.aliases),
      missingFields: parseJsonArray<string>(customer.missingFields),
      confidence: customer.confidence
    }));

    const contacts: ContactRecord[] = contactRows.map((contact) => ({
      id: contact.id,
      name: contact.name,
      customerId: contact.customerId,
      role: contact.role,
      decisionRole: contact.decisionRole,
      entityStatus: entityStatus(contact.entityStatus),
      missingFields: parseJsonArray<string>(contact.missingFields)
    }));

    const inventory: CustomerInventory[] = inventoryRows.map((item) => ({
      id: item.id,
      customerId: item.customerId,
      productId: item.productId,
      quantity: item.quantity,
      updatedAt: item.updatedAt.toISOString()
    }));

    const orders: OrderRecord[] = orderRows.map((order) => ({
      id: order.id,
      customerId: order.customerId ?? "",
      productId: order.productId ?? UNKNOWN_PRODUCT_ID,
      orderDate: order.orderDate.toISOString(),
      paidAt: order.paymentDate?.toISOString() ?? null,
      status: orderStatus(order.paymentStatus, order.fulfillmentStatus),
      quantity: order.quantity ?? 0,
      amount: order.totalAmount ?? (order.unitPrice && order.quantity ? order.unitPrice * order.quantity : 0),
      currency: currency(order.currency),
      channel: order.channel,
      paymentStatus: order.paymentStatus,
      fulfillmentStatus: order.fulfillmentStatus,
      sourceEventId: order.sourceEventId,
      missingFields: parseJsonArray<string>(order.missingFields),
      shipmentDate: order.shipmentDate?.toISOString() ?? null,
      trackingNumber: order.trackingNumber,
      customerNotifiedAt: order.customerNotifiedAt?.toISOString() ?? null,
      workflowInstanceId: order.workflowInstanceId
    }));

    const projects: Project[] = projectRows.map((project) => ({
      id: project.id,
      name: project.name,
      customerId: project.customerId ?? "",
      countryId: project.countryId ?? UNKNOWN_COUNTRY_ID,
      productId: project.productId ?? UNKNOWN_PRODUCT_ID,
      type: project.projectType,
      currentStage: projectStage(project.currentStage),
      stageStatus: stageStatus(project.stageStatus),
      priority: priority(project.priority),
      healthScore: project.healthScore,
      healthLevel: healthLevel(project.healthLevel),
      riskLevel: riskLevel(project.riskLevel),
      nextAction: project.nextAction,
      nextActionDue: project.nextActionDue?.toISOString() ?? new Date().toISOString(),
      lastActivityAt: project.lastActivityAt?.toISOString() ?? project.updatedAt.toISOString(),
      expectedValue: project.expectedValue
    }));

    const tasks: Task[] = taskRows.map((task) => ({
      id: task.id,
      name: task.name,
      projectId: task.relatedProjectId,
      customerId: task.relatedCustomerId,
      orderId: task.relatedOrderId,
      meetingId: task.relatedMeetingId,
      workflowInstanceId: task.workflowInstanceId,
      sourceEventId: task.sourceEventId,
      taskType: task.taskType,
      type: taskType(task.taskType),
      status: taskStatus(task.status),
      priority: priority(task.priority),
      dueDate: (task.dueAt ?? task.createdAt).toISOString(),
      deadlineType: task.hardDeadline ? "Hard Deadline" : "Recommended Follow-up",
      reminderLevel: reminderLevel(task.reminderLevel),
      reason: task.reminderReason ?? "由业务事件自动生成"
    }));

    const businessEvents: BusinessEventRecord[] = eventRows.map((event) => ({
      id: event.id,
      eventType: event.eventType,
      rawText: event.rawText,
      source: event.source,
      sourceUrl: event.sourceUrl,
      occurredAt: event.occurredAt.toISOString(),
      capturedAt: event.capturedAt.toISOString(),
      parsedEntities: parseJsonObject(event.parsedEntities),
      confidence: event.confidence,
      relatedCustomerId: event.relatedCustomerId,
      relatedContactId: event.relatedContactId,
      relatedOrderId: event.relatedOrderId,
      relatedMeetingId: event.relatedMeetingId,
      relatedTaskId: event.relatedTaskId,
      workflowInstanceId: event.workflowInstanceId,
      requiresConfirmation: event.requiresConfirmation,
      confirmationQuestions: parseJsonArray<string>(event.confirmationQuestions),
      status: event.status,
      processingLog: parseJsonArray<string>(event.processingLog)
    }));

    const activities: ActivityRecord[] = businessEvents.map((event) => ({
      id: event.id,
      rawText: event.rawText,
      sourceChannel: "Manual",
      activityTime: event.occurredAt,
      customerId: event.relatedCustomerId,
      projectId: null,
      productId: null,
      eventType: legacyEventType(event.eventType),
      needsConfirmation: event.requiresConfirmation
    }));

    const workflows: WorkflowRecord[] = workflowRows.map((workflow) => ({
      id: workflow.id,
      workflowType: workflow.workflowType,
      status: workflow.status,
      relatedCustomerId: workflow.relatedCustomerId,
      relatedContactId: workflow.relatedContactId,
      relatedOrderId: workflow.relatedOrderId,
      relatedMeetingId: workflow.relatedMeetingId,
      sourceEventId: workflow.sourceEventId,
      context: parseJsonObject(workflow.context)
    }));

    const meetings: MeetingRecord[] = meetingRows.map((meeting) => ({
      id: meeting.id,
      customerId: meeting.customerId,
      contactId: meeting.contactId,
      status: meeting.status,
      intentText: meeting.intentText,
      scheduledAt: meeting.scheduledAt?.toISOString() ?? null,
      sourceEventId: meeting.sourceEventId,
      workflowInstanceId: meeting.workflowInstanceId,
      missingFields: parseJsonArray<string>(meeting.missingFields)
    }));

    const checkpoints: CheckpointRecord[] = checkpointRows.map((checkpoint) => ({
      id: checkpoint.id,
      checkpointType: checkpoint.checkpointType,
      status: checkpoint.status,
      prompt: checkpoint.prompt,
      options: parseJsonArray<string>(checkpoint.options),
      relatedCustomerId: checkpoint.relatedCustomerId,
      relatedOrderId: checkpoint.relatedOrderId,
      relatedMeetingId: checkpoint.relatedMeetingId,
      relatedTaskId: checkpoint.relatedTaskId,
      workflowInstanceId: checkpoint.workflowInstanceId,
      sourceEventId: checkpoint.sourceEventId,
      dueAt: checkpoint.dueAt?.toISOString() ?? null,
      payload: parseJsonObject(checkpoint.payload)
    }));

    const recommendations: RecommendationRecord[] = recommendationRows.map((recommendation) => ({
      id: recommendation.id,
      recommendationType: recommendation.recommendationType,
      title: recommendation.title,
      observation: recommendation.observation,
      reason: recommendation.reason,
      recommendedAction: recommendation.recommendedAction,
      consequenceIfIgnored: recommendation.consequenceIfIgnored,
      relatedCustomerId: recommendation.relatedCustomerId,
      relatedProjectId: recommendation.relatedProjectId,
      relatedOrderId: recommendation.relatedOrderId,
      relatedMarketEventId: recommendation.relatedMarketEventId,
      priority: priority(recommendation.priority),
      confidence: recommendation.confidence,
      actionableBySystem: recommendation.actionableBySystem,
      approvalLevel: approvalLevel(recommendation.approvalLevel),
      suggestedDueAt: recommendation.suggestedDueAt?.toISOString() ?? null,
      expiresAt: recommendation.expiresAt?.toISOString() ?? null,
      status: recommendationStatus(recommendation.status),
      deduplicationKey: recommendation.deduplicationKey,
      sourceAgentRunId: recommendation.sourceAgentRunId,
      evidence: parseJsonArray<string>(recommendation.evidence),
      createdAt: recommendation.createdAt.toISOString(),
      updatedAt: recommendation.updatedAt.toISOString()
    }));

    const agentRuns = agentRunRows.map((run) => ({
      id: run.id,
      agentType: run.agentType,
      triggerType: run.triggerType,
      status: run.status,
      startedAt: run.startedAt.toISOString(),
      completedAt: run.completedAt?.toISOString() ?? null,
      reasoningSummary: run.reasoningSummary,
      proposedActions: parseJsonArray(run.proposedActions),
      executedActions: parseJsonArray(run.executedActions),
      nextRunAt: run.nextRunAt?.toISOString() ?? null
    }));

    const risks: RiskEvent[] = riskRows.map((risk) => ({
      id: risk.id,
      projectId: risk.projectId,
      type: risk.type as RiskEvent["type"],
      level: riskLevel(risk.level),
      reason: risk.reason,
      recommendedAction: risk.recommendedAction,
      dueDate: risk.dueDate.toISOString()
    }));

    const marketEvents: MarketEvent[] = marketRows.map((event) => ({
      id: event.id,
      countryId: event.countryId,
      name: event.name,
      eventType: event.eventType as MarketEvent["eventType"],
      eventDate: event.eventDate.toISOString(),
      prepStartDate: event.prepStartDate.toISOString(),
      importance: event.importance as MarketEvent["importance"],
      suggestedAction: event.suggestedAction
    }));

    const knowledge: KnowledgeItem[] = knowledgeRows.map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type as KnowledgeItem["type"],
      summary: item.summary,
      relatedProjectId: item.relatedProjectId ?? undefined,
      relatedCountryId: item.relatedCountryId ?? undefined,
      status: item.status as KnowledgeItem["status"]
    }));

    return { countries, products, customers, contacts, inventory, orders, projects, activities, businessEvents, workflows, meetings, checkpoints, recommendations, agentRuns, tasks, risks, marketEvents, knowledge };
  } catch {
    return seedWorkspace;
  }
}

function uniqueById<T extends { id: string }>(item: T, index: number, list: T[]) {
  return list.findIndex((candidate) => candidate.id === item.id) === index;
}

function unknownCountry(): Country {
  return {
    id: UNKNOWN_COUNTRY_ID,
    name: "Unknown",
    chineseName: "待确认地区",
    aliases: ["unknown", "待确认"],
    region: "Unknown",
    timezone: "Asia/Shanghai",
    workingDays: [1, 2, 3, 4, 5],
    weekendDays: [0, 6],
    priorityMarket: false
  };
}

function unknownProduct(): Product {
  return {
    id: UNKNOWN_PRODUCT_ID,
    name: "待确认产品",
    category: "待确认",
    aliases: ["待确认产品", "unknown product"],
    certification: [],
    recommendedPriceRange: "待确认"
  };
}

function tier(value: string): Customer["tier"] {
  return value === "A" || value === "B" || value === "C" || value === "Watch" ? value : "Watch";
}

function responseSpeed(value: string): Customer["responseSpeed"] {
  return value === "Fast" || value === "Slow" || value === "Unstable" ? value : "Normal";
}

function investmentLevel(value: string): Customer["investmentLevel"] {
  return value === "High" || value === "Medium" || value === "Low" ? value : "Unknown";
}

function entityStatus(value: string): NonNullable<Customer["entityStatus"]> {
  return value === "confirmed" || value === "needs_review" || value === "merged" || value === "archived" ? value : "provisional";
}

function currency(value: string): OrderRecord["currency"] {
  return value === "EUR" || value === "CNY" ? value : "USD";
}

function orderStatus(paymentStatus: string, fulfillmentStatus: string): OrderRecord["status"] {
  if (paymentStatus === "cancelled" || fulfillmentStatus === "cancelled") return "Cancelled";
  if (fulfillmentStatus === "shipped" || fulfillmentStatus === "delivered" || fulfillmentStatus === "closed") return "Shipped";
  if (paymentStatus === "payment_confirmed" || paymentStatus === "payment_received") return "Paid";
  if (paymentStatus === "awaiting_payment") return "Confirmed";
  return "Draft";
}

function projectStage(value: string): ProjectStage {
  return value as ProjectStage;
}

function stageStatus(value: string): Project["stageStatus"] {
  return value === "Paused" || value === "Blocked" || value === "Won" || value === "Lost" || value === "Dormant" ? value : "Active";
}

function priority(value: string): Priority {
  return value === "P0" || value === "P1" || value === "P3" ? value : "P2";
}

function approvalLevel(value: string): RecommendationRecord["approvalLevel"] {
  return value === "confirm" || value === "manual_only" ? value : "auto";
}

function recommendationStatus(value: string): RecommendationRecord["status"] {
  if (value === "viewed" || value === "accepted" || value === "dismissed" || value === "snoozed" || value === "executed" || value === "expired") return value;
  return "new";
}

function healthLevel(value: string): Project["healthLevel"] {
  return value === "Green" || value === "Red" ? value : "Yellow";
}

function riskLevel(value: string): RiskEvent["level"] {
  return value === "None" || value === "Low" || value === "Medium" || value === "Critical" ? value : "High";
}

function taskStatus(value: string): TaskStatus {
  if (value === "Waiting Customer" || value === "Waiting Internal" || value === "Scheduled" || value === "Blocked" || value === "Completed" || value === "Cancelled") return value;
  return "Action Required";
}

function taskType(value: string): Task["type"] {
  if (value.includes("prepare")) return "Prepare";
  if (value.includes("notification")) return "Send";
  if (value.includes("confirm") || value.includes("ship")) return "Check";
  if (value.includes("payment")) return "Follow Up";
  return "Follow Up";
}

function reminderLevel(value: string): Task["reminderLevel"] {
  if (value === "Risk Alert" || value === "Important") return value;
  return "Normal";
}

function legacyEventType(value: string): ActivityRecord["eventType"] {
  if (value.includes("ORDER_PAYMENT")) return "Payment Received";
  if (value.includes("ORDER_SHIPPED")) return "Shipment";
  if (value.includes("ORDER_CREATED")) return "Payment Commitment";
  if (value.includes("MEETING")) return "Meeting Note";
  if (value.includes("CONTRACT")) return "Contract Review";
  if (value.includes("SAMPLE")) return "Sample Request";
  return "Customer Reply";
}
