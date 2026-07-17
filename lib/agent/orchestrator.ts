import { prisma } from "@/lib/prisma";
import { makeId } from "@/lib/id";
import { toJson } from "@/lib/json";
import { getAIProvider } from "./provider";
import { getAgentConfig } from "./agents";
import { executeAgentTool } from "./tools";
import type { AgentDecision, AgentRunRequest, AgentContextSnapshot, AgentType } from "./types";
import { getCampaignPreparationTemplate, campaignActionScore } from "@/lib/playbooks/campaign-template";

export async function runAgent(request: AgentRunRequest): Promise<AgentDecision & { agentRunId: string }> {
  const now = request.now ?? new Date();
  const config = getAgentConfig(request.agentType);
  const context = await loadAgentContext(request.agentType, now);
  const run = await prisma.agentRun.create({
    data: {
      id: makeId("agent"),
      agentType: request.agentType,
      triggerType: request.triggerType,
      triggerId: request.triggerId,
      status: "running",
      startedAt: now,
      model: process.env.AI_ENABLED === "true" ? process.env.OPENAI_MODEL ?? "gpt-5.6" : "mock-agent",
      inputContext: toJson(context)
    }
  });

  const started = Date.now();

  try {
    const provider = getAIProvider();
    const aiResult = await provider.structured<{ reasoningSummary: string; proposedActions: unknown[]; executedActions: unknown[] }>({
      agentType: request.agentType,
      system: config.systemInstruction,
      input: context,
      schemaName: "agent_decision_summary",
      schema: decisionSchema(),
      timeoutMs: 20_000
    });

    const decision = await deterministicDecision(request.agentType, run.id, context, now);
    const reasoningSummary = [aiResult.output.reasoningSummary, decision.reasoningSummary].filter(Boolean).join(" / ");
    const nextRunAt = decision.nextRunAt ?? nextCheckTime(request.agentType, now);

    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: "completed",
        completedAt: new Date(),
        reasoningSummary,
        proposedActions: toJson(decision.proposedActions),
        executedActions: toJson(decision.executedActions),
        tokenUsage: toJson(aiResult.tokenUsage),
        estimatedCost: aiResult.estimatedCost,
        latencyMs: Date.now() - started,
        nextRunAt
      }
    });

    if (nextRunAt) {
      await scheduleJob({
        jobType: agentTypeToJobType(request.agentType),
        runAt: nextRunAt,
        payload: { agentType: request.agentType, triggerType: "schedule" },
        idempotencyKey: `next:${request.agentType}:${nextRunAt.toISOString().slice(0, 13)}`
      });
    }

    return { agentRunId: run.id, reasoningSummary, proposedActions: decision.proposedActions, executedActions: decision.executedActions, nextRunAt };
  } catch (error) {
    await prisma.agentRun.update({
      where: { id: run.id },
      data: {
        status: "failed",
        completedAt: new Date(),
        error: error instanceof Error ? error.message : "Unknown agent error",
        latencyMs: Date.now() - started,
        nextRunAt: new Date(now.getTime() + 60 * 60 * 1000)
      }
    });
    throw error;
  }
}

export async function loadAgentContext(agentType: AgentType, now = new Date()): Promise<AgentContextSnapshot> {
  const [customers, projects, tasks, orders, workflows, checkpoints, marketEvents, recommendations] = await Promise.all([
    prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 30 }),
    prisma.project.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: agentType === "pipeline_coach" ? 80 : 30 }),
    prisma.task.findMany({ where: { deletedAt: null, NOT: { status: { in: ["Completed", "Cancelled"] } } }, orderBy: { dueAt: "asc" }, take: 50 }),
    prisma.orderRecord.findMany({ where: { deletedAt: null, NOT: { fulfillmentStatus: { in: ["closed", "cancelled"] } } }, orderBy: { updatedAt: "desc" }, take: 60 }),
    prisma.workflowInstance.findMany({ where: { deletedAt: null, NOT: { status: { in: ["closed", "cancelled"] } } }, orderBy: { updatedAt: "desc" }, take: 40 }),
    prisma.checkpoint.findMany({ where: { deletedAt: null, status: "open" }, orderBy: { updatedAt: "desc" }, take: 40 }),
    prisma.marketEvent.findMany({ where: { deletedAt: null, eventDate: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } }, orderBy: { eventDate: "asc" }, take: 50 }),
    prisma.recommendation.findMany({ where: { deletedAt: null, status: { in: ["new", "snoozed", "accepted"] } }, orderBy: { updatedAt: "desc" }, take: 50 })
  ]);

  return {
    customers: customers.map((item) => ({ id: item.id, companyName: item.companyName, countryId: item.countryId, tier: item.tier })),
    projects: projects.map((item) => ({ id: item.id, name: item.name, customerId: item.customerId, currentStage: item.currentStage, stageStatus: item.stageStatus, lastActivityAt: item.lastActivityAt, riskLevel: item.riskLevel })),
    tasks: tasks.map((item) => ({ id: item.id, name: item.name, status: item.status, priority: item.priority, dueAt: item.dueAt, relatedOrderId: item.relatedOrderId, relatedProjectId: item.relatedProjectId })),
    orders: orders.map((item) => ({ id: item.id, customerId: item.customerId, quantity: item.quantity, paymentStatus: item.paymentStatus, fulfillmentStatus: item.fulfillmentStatus, shipmentDate: item.shipmentDate, trackingNumber: item.trackingNumber, customerNotifiedAt: item.customerNotifiedAt, deliveryDate: item.deliveryDate, updatedAt: item.updatedAt })),
    workflows: workflows.map((item) => ({ id: item.id, workflowType: item.workflowType, status: item.status, relatedOrderId: item.relatedOrderId, relatedProjectId: item.relatedProjectId })),
    checkpoints: checkpoints.map((item) => ({ id: item.id, checkpointType: item.checkpointType, prompt: item.prompt, relatedOrderId: item.relatedOrderId, relatedProjectId: null })),
    marketEvents: marketEvents.map((item) => ({ id: item.id, countryId: item.countryId, name: item.name, eventType: item.eventType, eventDate: item.eventDate, importance: item.importance })),
    recommendations: recommendations.map((item) => ({ id: item.id, deduplicationKey: item.deduplicationKey, status: item.status, title: item.title }))
  };
}

async function deterministicDecision(agentType: AgentType, agentRunId: string, context: AgentContextSnapshot, now: Date): Promise<AgentDecision> {
  const proposedActions: unknown[] = [];
  const executedActions: unknown[] = [];

  if (agentType === "bd_orchestrator") {
    const order = await deterministicDecision("order_operations", agentRunId, context, now);
    const pipeline = await deterministicDecision("pipeline_coach", agentRunId, context, now);
    const growth = await deterministicDecision("customer_growth", agentRunId, context, now);
    const market = await deterministicDecision("market_intelligence", agentRunId, context, now);
    return {
      reasoningSummary: "总控 Agent 已检查订单、项目、客户增长和市场节点，低价值或重复建议已过滤。",
      proposedActions: [...order.proposedActions, ...pipeline.proposedActions, ...growth.proposedActions, ...market.proposedActions],
      executedActions: [...order.executedActions, ...pipeline.executedActions, ...growth.executedActions, ...market.executedActions],
      nextRunAt: nextCheckTime(agentType, now)
    };
  }

  if (agentType === "order_operations") {
    for (const rawOrder of context.orders) {
      const order = rawOrder as { id: string; customerId?: string | null; quantity?: number | null; paymentStatus: string; fulfillmentStatus: string; customerNotifiedAt?: Date | null; deliveryDate?: Date | null; trackingNumber?: string | null };
      const kind =
        order.paymentStatus === "awaiting_payment"
          ? "awaiting_payment"
          : order.paymentStatus === "payment_confirmed" && order.fulfillmentStatus === "ready_to_ship"
            ? "ready_to_ship"
            : order.fulfillmentStatus === "shipped" && !order.customerNotifiedAt
              ? "customer_notification_pending"
              : order.fulfillmentStatus === "shipped" && !order.deliveryDate
                ? "delivery_confirmation_pending"
                : null;

      if (!kind) continue;
      const rec = await executeAgentTool("createRecommendation", {
        recommendationType: kind,
        title: orderRecommendationTitle(kind, order.quantity),
        observation: orderObservation(kind, order),
        reason: orderReason(kind),
        recommendedAction: orderAction(kind),
        consequenceIfIgnored: orderConsequence(kind),
        relatedCustomerId: order.customerId ?? null,
        relatedOrderId: order.id,
        priority: kind === "awaiting_payment" ? "P1" : "P0",
        confidence: 0.82,
        actionableBySystem: true,
        approvalLevel: "auto",
        suggestedDueAt: new Date(now.getTime() + (kind === "awaiting_payment" ? 3 : 1) * 24 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        deduplicationKey: `order:${order.id}:${kind}`,
        evidence: [`订单 ${order.id}`, `状态 ${order.paymentStatus}/${order.fulfillmentStatus}`]
      }, { agentRunId, agentType });
      proposedActions.push({ kind, orderId: order.id });
      executedActions.push(rec.result);
    }

    return { reasoningSummary: "订单 Agent 已检查待付款、待发货、客户通知和签收状态。", proposedActions, executedActions, nextRunAt: nextCheckTime(agentType, now) };
  }

  if (agentType === "pipeline_coach") {
    const cutoff = now.getTime() - 14 * 24 * 60 * 60 * 1000;
    for (const rawProject of context.projects) {
      const project = rawProject as { id: string; name: string; customerId?: string | null; lastActivityAt?: Date | null; stageStatus: string; currentStage: string; riskLevel: string };
      const last = project.lastActivityAt ? new Date(project.lastActivityAt).getTime() : 0;
      if (project.stageStatus === "Active" && last > cutoff && project.riskLevel !== "High") continue;
      const rec = await executeAgentTool("createRecommendation", {
        recommendationType: "stalled_project",
        title: `项目需要重新推进：${project.name}`,
        observation: `项目处于 ${project.currentStage}，最近有效活动偏久或风险等级较高。`,
        reason: "长时间停留在同一阶段会降低客户真实性和推进优先级，需要明确下一步或降级。",
        recommendedAction: "重新确认决策人、下一步承诺和最晚回复时间。",
        consequenceIfIgnored: "项目可能继续占用注意力，但没有真实商业进展。",
        relatedCustomerId: project.customerId ?? null,
        relatedProjectId: project.id,
        priority: project.riskLevel === "High" ? "P0" : "P1",
        confidence: 0.76,
        actionableBySystem: true,
        approvalLevel: "auto",
        suggestedDueAt: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        deduplicationKey: `project:${project.id}:stalled`,
        evidence: [`阶段 ${project.currentStage}`, `风险 ${project.riskLevel}`]
      }, { agentRunId, agentType });
      proposedActions.push({ kind: "stalled_project", projectId: project.id });
      executedActions.push(rec.result);
    }
    return { reasoningSummary: "Pipeline Coach 已检查阶段停留、最近活动和风险等级。", proposedActions, executedActions, nextRunAt: nextCheckTime(agentType, now) };
  }

  if (agentType === "customer_growth") {
    const highInventoryCustomerIds = new Set<string>();
    const inventories = await prisma.inventory.findMany({ where: { deletedAt: null } });
    for (const item of inventories) {
      if (item.quantity >= 150) highInventoryCustomerIds.add(item.customerId);
    }
    for (const customerId of highInventoryCustomerIds) {
      const rec = await executeAgentTool("createRecommendation", {
        recommendationType: "inventory_risk",
        title: "客户库存偏高，需要确认动销改善动作",
        observation: "系统发现客户库存达到高库存阈值。",
        reason: "库存偏高会影响补货和客户信心，需要确认销售渠道、促销、广告或陈列动作。",
        recommendedAction: "收集上月动销、当前库存、广告/KOL/门店陈列和下月补货计划。",
        consequenceIfIgnored: "客户可能长期不补货，项目进入低动销循环。",
        relatedCustomerId: customerId,
        priority: "P1",
        confidence: 0.72,
        actionableBySystem: true,
        approvalLevel: "auto",
        suggestedDueAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        deduplicationKey: `customer:${customerId}:inventory_risk`,
        evidence: ["库存 >= 150"]
      }, { agentRunId, agentType });
      proposedActions.push({ kind: "inventory_risk", customerId });
      executedActions.push(rec.result);
    }
    return { reasoningSummary: "Customer Growth Agent 已过滤泛泛建议，仅对高库存客户生成动作。", proposedActions, executedActions, nextRunAt: nextCheckTime(agentType, now) };
  }

  if (agentType === "market_intelligence") {
    for (const rawEvent of context.marketEvents) {
      const event = rawEvent as { id: string; name: string; eventType: string; eventDate: Date; importance: string; countryId: string };
      const days = Math.ceil((new Date(event.eventDate).getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
      const milestone = getCampaignPreparationTemplate({ marketEventType: event.eventType }).find((item) => Math.abs(days + item.offsetDays) <= 3);
      if (!milestone) continue;
      const score = campaignActionScore(0.8, 0.75, 0.8, event.importance === "High" ? 0.9 : 0.65);
      if (score < 0.32) continue;
      const rec = await executeAgentTool("createRecommendation", {
        recommendationType: milestone.recommendationType,
        title: `${event.name}：${milestone.title}`,
        observation: `市场节点还有 ${days} 天，进入 ${milestone.title} 窗口。`,
        reason: `需要确认：${milestone.requiredPlan}`,
        recommendedAction: "选择重点客户，确认活动计划是否已准备。",
        consequenceIfIgnored: "错过备货、素材或广告窗口后，营销节点会变成临时跟进。",
        relatedMarketEventId: event.id,
        priority: event.importance === "High" ? "P1" : "P2",
        confidence: score,
        actionableBySystem: true,
        approvalLevel: "auto",
        suggestedDueAt: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(event.eventDate).toISOString(),
        deduplicationKey: `market:${event.id}:${milestone.recommendationType}`,
        evidence: [`${days} days to event`, `score ${score.toFixed(2)}`]
      }, { agentRunId, agentType });
      proposedActions.push({ kind: "market_window", marketEventId: event.id });
      executedActions.push(rec.result);
    }
    return { reasoningSummary: "Market Intelligence Agent 已按相关性、可行动性、时效和商业价值过滤市场节点。", proposedActions, executedActions, nextRunAt: nextCheckTime(agentType, now) };
  }

  return { reasoningSummary: "Capture Agent 等待 Business Event 触发。", proposedActions, executedActions, nextRunAt: null };
}

export async function scheduleJob(input: { jobType: string; runAt: Date; payload: unknown; idempotencyKey: string; priority?: number }) {
  const existing = await prisma.jobQueue.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing && !["completed", "failed"].includes(existing.status)) return existing;
  if (existing) {
    return prisma.jobQueue.update({
      where: { id: existing.id },
      data: { status: "queued", runAt: input.runAt, payload: toJson(input.payload), priority: input.priority ?? existing.priority }
    });
  }
  return prisma.jobQueue.create({
    data: {
      id: makeId("job"),
      jobType: input.jobType,
      runAt: input.runAt,
      payload: toJson(input.payload),
      priority: input.priority ?? 5,
      idempotencyKey: input.idempotencyKey
    }
  });
}

function decisionSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["reasoningSummary", "proposedActions", "executedActions"],
    properties: {
      reasoningSummary: { type: "string" },
      proposedActions: { type: "array", items: { type: "object", additionalProperties: true } },
      executedActions: { type: "array", items: { type: "object", additionalProperties: true } }
    }
  };
}

function nextCheckTime(agentType: AgentType, now: Date) {
  const hours = agentType === "order_operations" ? 1 : agentType === "market_intelligence" ? 24 * 7 : 24;
  return new Date(now.getTime() + hours * 60 * 60 * 1000);
}

function agentTypeToJobType(agentType: AgentType) {
  return `agent:${agentType}`;
}

function orderRecommendationTitle(kind: string, quantity?: number | null) {
  if (kind === "awaiting_payment") return `跟进 ${quantity ?? ""} 台订单付款`;
  if (kind === "ready_to_ship") return `付款后需要安排 ${quantity ?? ""} 台订单发货`;
  if (kind === "customer_notification_pending") return "订单已发货，需要通知客户";
  return "订单已发货，需要确认签收";
}

function orderObservation(kind: string, order: { id: string; quantity?: number | null }) {
  return `订单 ${order.id} 当前处于 ${kind}，数量 ${order.quantity ?? "待确认"} 台。`;
}

function orderReason(kind: string) {
  if (kind === "awaiting_payment") return "订单未付款，不应计入季度/年度已付款统计，需要继续跟进客户付款承诺。";
  if (kind === "ready_to_ship") return "付款已确认后，下一步应进入出货执行，避免影响交付节奏。";
  if (kind === "customer_notification_pending") return "客户未收到发货同步会影响信任和签收配合。";
  return "签收未确认会影响首月动销跟踪和售后责任边界。";
}

function orderAction(kind: string) {
  if (kind === "awaiting_payment") return "创建付款跟进任务，并要求客户确认预计付款时间。";
  if (kind === "ready_to_ship") return "创建出货安排任务，补充预计发货时间。";
  if (kind === "customer_notification_pending") return "生成客户发货通知任务，并补充物流单号。";
  return "创建签收确认任务，并安排首月动销收集。";
}

function orderConsequence(kind: string) {
  if (kind === "awaiting_payment") return "客户可能口头下单但迟迟不付款，占用预测和供应链注意力。";
  if (kind === "ready_to_ship") return "付款后未及时出货会影响客户启动计划。";
  if (kind === "customer_notification_pending") return "客户不知道发货状态，会增加反复沟通和投诉风险。";
  return "无法判断客户是否已开始销售，也无法触发首月动销管理。";
}
