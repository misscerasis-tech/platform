import { prisma } from "@/lib/prisma";
import { makeId } from "@/lib/id";
import { toJson } from "@/lib/json";
import { executeAgentTool } from "./tools";

export type RecommendationAction = "viewed" | "accept" | "create_task" | "done" | "not_done" | "snooze" | "dismiss" | "ignore_type" | "inaccurate";

export async function actOnRecommendation(input: { recommendationId: string; action: RecommendationAction; snoozeUntil?: Date; note?: string }) {
  const recommendation = await prisma.recommendation.findUniqueOrThrow({ where: { id: input.recommendationId } });

  if (input.action === "viewed") return updateStatus(recommendation.id, "viewed", input.note);
  if (input.action === "inaccurate") {
    await prisma.auditLog.create({
      data: {
        id: makeId("aud"),
        entityType: "RecommendationFeedback",
        entityId: recommendation.id,
        action: "judgment_inaccurate",
        beforeValue: toJson(recommendation),
        afterValue: toJson({
          recommendationId: recommendation.id,
          agentRunId: recommendation.sourceAgentRunId,
          userFeedback: input.note ?? "用户判断不准确",
          feedbackAt: new Date().toISOString()
        }),
        sourceEventId: recommendation.sourceAgentRunId
      }
    });
    return updateStatus(recommendation.id, "dismissed", input.note ?? "判断不准确");
  }
  if (input.action === "dismiss" || input.action === "ignore_type") return updateStatus(recommendation.id, "dismissed", input.note);
  if (input.action === "snooze") {
    return prisma.recommendation.update({
      where: { id: recommendation.id },
      data: {
        status: "snoozed",
        suggestedDueAt: input.snoozeUntil ?? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        updatedAt: new Date()
      }
    });
  }

  if (input.action === "done") return updateStatus(recommendation.id, "executed", input.note ?? "用户标记已完成");

  if (input.action === "not_done") {
    await prisma.checkpoint.create({
      data: {
        id: makeId("chk"),
        checkpointType: "workflow_status",
        status: "open",
        prompt: `建议尚未完成：${recommendation.title}`,
        options: toJson(["1天后提醒", "3天后提醒", "下周提醒", "取消"]),
        relatedCustomerId: recommendation.relatedCustomerId,
        relatedOrderId: recommendation.relatedOrderId,
        relatedTaskId: null,
        payload: toJson({ recommendationId: recommendation.id }),
        sourceEventId: recommendation.sourceAgentRunId
      }
    });
    return updateStatus(recommendation.id, "snoozed", input.note ?? "尚未完成，已创建确认点");
  }

  if (input.action === "accept" || input.action === "create_task") {
    const task = await executeAgentTool(
      "createTask",
      {
        name: recommendation.recommendedAction,
        relatedProjectId: recommendation.relatedProjectId,
        relatedCustomerId: recommendation.relatedCustomerId,
        relatedOrderId: recommendation.relatedOrderId,
        taskType: `recommendation_${recommendation.recommendationType}`,
        priority: recommendation.priority,
        dueAt: recommendation.suggestedDueAt?.toISOString() ?? null,
        reminderReason: recommendation.reason
      },
      {
        agentRunId: recommendation.sourceAgentRunId ?? recommendation.id,
        agentType: "bd_orchestrator",
        approvalGranted: true,
        idempotencyKey: `recommendation-task:${recommendation.id}`
      }
    );

    await prisma.recommendation.update({
      where: { id: recommendation.id },
      data: { status: "accepted", updatedAt: new Date() }
    });
    await prisma.auditLog.create({
      data: {
        id: makeId("aud"),
        entityType: "Recommendation",
        entityId: recommendation.id,
        action: "accept",
        beforeValue: toJson(recommendation),
        afterValue: toJson(task),
        sourceEventId: recommendation.sourceAgentRunId
      }
    });
    await prisma.jobQueue.upsert({
      where: { idempotencyKey: `recommendation-followup:${recommendation.id}` },
      update: { status: "queued", runAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), payload: toJson({ agentType: "bd_orchestrator", triggerType: "snooze_due", triggerId: recommendation.id }) },
      create: {
        id: makeId("job"),
        jobType: "agent:bd_orchestrator",
        status: "queued",
        runAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        payload: toJson({ agentType: "bd_orchestrator", triggerType: "snooze_due", triggerId: recommendation.id }),
        idempotencyKey: `recommendation-followup:${recommendation.id}`
      }
    });

    return prisma.recommendation.update({ where: { id: recommendation.id }, data: { status: "executed" } });
  }

  return recommendation;
}

export async function expireOldRecommendations(now = new Date()) {
  return prisma.recommendation.updateMany({
    where: { deletedAt: null, expiresAt: { lt: now }, status: { in: ["new", "viewed", "snoozed"] } },
    data: { status: "expired" }
  });
}

function updateStatus(id: string, status: "viewed" | "dismissed" | "executed" | "snoozed", note?: string) {
  return prisma.recommendation.update({
    where: { id },
    data: {
      status,
      evidence: note ? toJson([note]) : undefined,
      updatedAt: new Date()
    }
  });
}
