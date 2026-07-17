import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { makeId } from "@/lib/id";
import { parseJsonArray, toJson } from "@/lib/json";
import { addCalendarDays } from "@/lib/date-utils";
import { canExecuteTool, getToolApprovalLevel } from "./permissions";
import type { AgentToolContext } from "./types";

const toolSchemas = {
  searchCustomers: z.object({ query: z.string().min(1) }),
  getCustomerContext: z.object({ customerId: z.string().min(1) }),
  getOpenWorkflows: z.object({ customerId: z.string().optional() }),
  getPendingOrders: z.object({ customerId: z.string().optional() }),
  getStalledProjects: z.object({ olderThanDays: z.number().int().min(1).default(14) }),
  getUpcomingMarketEvents: z.object({ withinDays: z.number().int().min(1).default(60) }),
  createRecommendation: z.object({
    recommendationType: z.string().min(1),
    title: z.string().min(1),
    observation: z.string().min(1),
    reason: z.string().min(1),
    recommendedAction: z.string().min(1),
    consequenceIfIgnored: z.string().min(1),
    relatedCustomerId: z.string().nullable().optional(),
    relatedProjectId: z.string().nullable().optional(),
    relatedOrderId: z.string().nullable().optional(),
    relatedMarketEventId: z.string().nullable().optional(),
    priority: z.string().default("P2"),
    confidence: z.number().min(0).max(1).default(0.7),
    actionableBySystem: z.boolean().default(true),
    approvalLevel: z.enum(["auto", "confirm", "manual_only"]).default("auto"),
    suggestedDueAt: z.string().datetime().nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
    deduplicationKey: z.string().min(1),
    evidence: z.array(z.string()).default([])
  }),
  createCheckpoint: z.object({
    checkpointType: z.string().min(1),
    prompt: z.string().min(1),
    options: z.array(z.string()).default([]),
    relatedCustomerId: z.string().nullable().optional(),
    relatedOrderId: z.string().nullable().optional(),
    relatedMeetingId: z.string().nullable().optional(),
    relatedTaskId: z.string().nullable().optional(),
    workflowInstanceId: z.string().nullable().optional(),
    sourceEventId: z.string().nullable().optional()
  }),
  createTask: z.object({
    name: z.string().min(1),
    relatedProjectId: z.string().nullable().optional(),
    relatedCustomerId: z.string().nullable().optional(),
    relatedOrderId: z.string().nullable().optional(),
    relatedMeetingId: z.string().nullable().optional(),
    workflowInstanceId: z.string().nullable().optional(),
    taskType: z.string().default("agent_recommendation"),
    priority: z.string().default("P2"),
    dueAt: z.string().datetime().nullable().optional(),
    reminderReason: z.string().default("由 Agent 主动建议生成")
  }),
  rescheduleTask: z.object({ taskId: z.string().min(1), dueAt: z.string().datetime(), reason: z.string().optional() }),
  draftCustomerMessage: z.object({ customerId: z.string().optional(), topic: z.string().min(1), tone: z.string().default("professional") }),
  requestMarketResearch: z.object({ country: z.string().optional(), topic: z.string().min(1), query: z.string().min(1) })
};

export type AgentToolName = keyof typeof toolSchemas;

export async function executeAgentTool(toolName: AgentToolName, args: unknown, context: AgentToolContext) {
  const parsed = toolSchemas[toolName].parse(args);
  const approvalLevel = getToolApprovalLevel(toolName);

  if (!canExecuteTool(toolName, context.approvalGranted)) {
    await auditTool(toolName, "blocked", parsed, context, `需要 ${approvalLevel} 权限`);
    return { ok: false, approvalLevel, error: `Tool ${toolName} requires ${approvalLevel} approval.` };
  }

  try {
    const result = await runTool(toolName, parsed, context);
    await auditTool(toolName, "executed", parsed, context, null, result);
    return { ok: true, approvalLevel, result };
  } catch (error) {
    await auditTool(toolName, "error", parsed, context, error instanceof Error ? error.message : "Unknown error");
    throw error;
  }
}

export function getToolDefinitions() {
  return Object.entries(toolSchemas).map(([name, schema]) => ({
    name,
    description: `Agent tool ${name}`,
    parameters: zodToSimpleJsonSchema(schema)
  }));
}

async function runTool(toolName: AgentToolName, args: any, context: AgentToolContext) {
  if (toolName === "searchCustomers") {
    const query = args.query.toLowerCase();
    return prisma.customer.findMany({
      where: {
        deletedAt: null,
        OR: [{ companyName: { contains: query } }, { aliases: { contains: query } }]
      },
      take: 10
    });
  }

  if (toolName === "getCustomerContext") {
    const [customer, contacts, projects, orders, tasks, events] = await Promise.all([
      prisma.customer.findUnique({ where: { id: args.customerId } }),
      prisma.contact.findMany({ where: { customerId: args.customerId, deletedAt: null } }),
      prisma.project.findMany({ where: { customerId: args.customerId, deletedAt: null } }),
      prisma.orderRecord.findMany({ where: { customerId: args.customerId, deletedAt: null } }),
      prisma.task.findMany({ where: { relatedCustomerId: args.customerId, deletedAt: null } }),
      prisma.businessEvent.findMany({ where: { relatedCustomerId: args.customerId, deletedAt: null }, orderBy: { capturedAt: "desc" }, take: 10 })
    ]);
    return { customer, contacts, projects, orders, tasks, events };
  }

  if (toolName === "getOpenWorkflows") {
    return prisma.workflowInstance.findMany({
      where: { deletedAt: null, relatedCustomerId: args.customerId, NOT: { status: { in: ["closed", "cancelled"] } } },
      orderBy: { updatedAt: "desc" },
      take: 30
    });
  }

  if (toolName === "getPendingOrders") {
    return prisma.orderRecord.findMany({
      where: { deletedAt: null, customerId: args.customerId, NOT: { fulfillmentStatus: { in: ["closed", "cancelled"] } } },
      orderBy: { updatedAt: "desc" },
      take: 50
    });
  }

  if (toolName === "getStalledProjects") {
    const cutoff = new Date(Date.now() - args.olderThanDays * 24 * 60 * 60 * 1000);
    return prisma.project.findMany({
      where: {
        deletedAt: null,
        stageStatus: { in: ["Active", "Blocked", "Dormant"] },
        OR: [{ lastActivityAt: null }, { lastActivityAt: { lt: cutoff } }]
      },
      orderBy: { lastActivityAt: "asc" },
      take: 50
    });
  }

  if (toolName === "getUpcomingMarketEvents") {
    const until = new Date(Date.now() + args.withinDays * 24 * 60 * 60 * 1000);
    return prisma.marketEvent.findMany({
      where: { deletedAt: null, eventDate: { lte: until } },
      orderBy: { eventDate: "asc" },
      take: 50
    });
  }

  if (toolName === "createRecommendation") {
    const existing = await prisma.recommendation.findUnique({ where: { deduplicationKey: args.deduplicationKey } });
    if (existing && !["dismissed", "expired", "executed"].includes(existing.status)) return existing;
    if (existing) {
      return prisma.recommendation.update({
        where: { id: existing.id },
        data: { status: "new", updatedAt: new Date(), sourceAgentRunId: context.agentRunId }
      });
    }

    return prisma.recommendation.create({
      data: {
        id: makeId("rec"),
        recommendationType: args.recommendationType,
        title: args.title,
        observation: args.observation,
        reason: args.reason,
        recommendedAction: args.recommendedAction,
        consequenceIfIgnored: args.consequenceIfIgnored,
        relatedCustomerId: args.relatedCustomerId ?? null,
        relatedProjectId: args.relatedProjectId ?? null,
        relatedOrderId: args.relatedOrderId ?? null,
        relatedMarketEventId: args.relatedMarketEventId ?? null,
        priority: args.priority,
        confidence: args.confidence,
        actionableBySystem: args.actionableBySystem,
        approvalLevel: args.approvalLevel,
        suggestedDueAt: args.suggestedDueAt ? new Date(args.suggestedDueAt) : null,
        expiresAt: args.expiresAt ? new Date(args.expiresAt) : null,
        deduplicationKey: args.deduplicationKey,
        sourceAgentRunId: context.agentRunId,
        evidence: toJson(args.evidence)
      }
    });
  }

  if (toolName === "createCheckpoint") {
    return prisma.checkpoint.create({
      data: {
        id: makeId("chk"),
        checkpointType: args.checkpointType,
        status: "open",
        prompt: args.prompt,
        options: toJson(args.options),
        relatedCustomerId: args.relatedCustomerId ?? null,
        relatedOrderId: args.relatedOrderId ?? null,
        relatedMeetingId: args.relatedMeetingId ?? null,
        relatedTaskId: args.relatedTaskId ?? null,
        workflowInstanceId: args.workflowInstanceId ?? null,
        sourceEventId: args.sourceEventId ?? null,
        payload: toJson({ agentRunId: context.agentRunId })
      }
    });
  }

  if (toolName === "createTask") {
    const dedupe = context.idempotencyKey ?? `${toolName}:${args.relatedOrderId ?? args.relatedProjectId ?? args.relatedCustomerId ?? "general"}:${args.taskType}`;
    const existing = await prisma.task.findFirst({ where: { sourceEventId: dedupe, deletedAt: null } });
    if (existing) return existing;
    const dueAt = args.dueAt ? new Date(args.dueAt) : new Date(addCalendarDays(new Date().toISOString(), 3));
    return prisma.task.create({
      data: {
        id: makeId("tsk"),
        name: args.name,
        relatedProjectId: args.relatedProjectId ?? null,
        relatedCustomerId: args.relatedCustomerId ?? null,
        relatedOrderId: args.relatedOrderId ?? null,
        relatedMeetingId: args.relatedMeetingId ?? null,
        workflowInstanceId: args.workflowInstanceId ?? null,
        taskType: args.taskType,
        status: "Action Required",
        priority: args.priority,
        dueAt,
        suggestedDueAt: dueAt,
        reminderLevel: args.priority === "P0" ? "Risk Alert" : "Important",
        reminderReason: args.reminderReason,
        timezone: "Asia/Shanghai",
        sourceEventId: dedupe,
        history: toJson([`AgentRun ${context.agentRunId}`])
      }
    });
  }

  if (toolName === "rescheduleTask") {
    const task = await prisma.task.findUniqueOrThrow({ where: { id: args.taskId } });
    const history = [...parseJsonArray<string>(task.history), `Agent 延后：${args.reason ?? ""}`];
    return prisma.task.update({
      where: { id: args.taskId },
      data: { dueAt: new Date(args.dueAt), snoozedUntil: new Date(args.dueAt), history: toJson(history) }
    });
  }

  if (toolName === "draftCustomerMessage") {
    return {
      draft: `您好，想和您同步一下：${args.topic}。请问方便确认下一步时间吗？`,
      approvalLevel: "confirm"
    };
  }

  if (toolName === "requestMarketResearch") {
    const score = 0.52;
    const item = await prisma.marketIntelligenceItem.create({
      data: {
        id: makeId("mktintel"),
        title: `${args.country ?? "Global"}: ${args.topic}`,
        sourceName: "Internal Research Request",
        sourceUrl: "internal://market-research",
        fetchedAt: new Date(),
        country: args.country ?? null,
        topic: args.topic,
        relatedProducts: toJson([]),
        relatedCustomers: toJson([]),
        relevanceScore: score,
        actionabilityScore: score,
        timelinessScore: score,
        commercialValue: score,
        confidence: 0.6,
        summary: `待研究：${args.query}`,
        suggestedAction: "进入 Research Archive，等待后续真实 Web Search Adapter 补充。",
        status: "archive"
      }
    });

    await prisma.researchArchive.create({
      data: {
        id: makeId("archive"),
        marketItemId: item.id,
        title: item.title,
        reasonArchived: "当前为研究请求或低于主动提醒阈值。",
        rawPayload: toJson(args)
      }
    });

    return item;
  }

  throw new Error(`Unknown tool ${toolName}`);
}

async function auditTool(toolName: string, action: string, args: unknown, context: AgentToolContext, error?: string | null, result?: unknown) {
  await prisma.auditLog.create({
    data: {
      id: makeId("aud"),
      entityType: "AgentTool",
      entityId: toolName,
      action,
      beforeValue: toJson({ args, context }),
      afterValue: result ? toJson(result) : error ?? null,
      sourceEventId: context.agentRunId
    }
  });
}

function zodToSimpleJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  const shape = schema instanceof z.ZodObject ? schema.shape : {};
  return {
    type: "object",
    properties: Object.fromEntries(Object.keys(shape).map((key) => [key, { type: "string" }]))
  };
}
