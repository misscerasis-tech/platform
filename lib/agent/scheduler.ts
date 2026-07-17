import { prisma } from "@/lib/prisma";
import { makeId } from "@/lib/id";
import { parseJsonObject, toJson } from "@/lib/json";
import { runAgent, scheduleJob } from "./orchestrator";
import type { AgentType, TriggerType } from "./types";

const lockOwner = `agent-loop-${process.pid ?? "browser"}`;

export async function ensureDefaultJobs(now = new Date()) {
  await Promise.all(buildDefaultJobSpecs(now).map((job) => scheduleJob(job)));
}

export function buildDefaultJobSpecs(now = new Date()) {
  const hour = now.toISOString().slice(0, 13);
  const day = now.toISOString().slice(0, 10);
  const month = now.toISOString().slice(0, 7);

  return [
    { jobType: "agent:order_operations", runAt: now, payload: { agentType: "order_operations", triggerType: "schedule" }, idempotencyKey: `hourly-order:${hour}`, priority: 1 },
    { jobType: "agent:bd_orchestrator", runAt: now, payload: { agentType: "bd_orchestrator", triggerType: "schedule" }, idempotencyKey: `daily-briefing:${day}`, priority: 2 },
    { jobType: "agent:pipeline_coach", runAt: startOfNextWeek(now), payload: { agentType: "pipeline_coach", triggerType: "schedule" }, idempotencyKey: `weekly-pipeline:${day}`, priority: 4 },
    { jobType: "agent:market_intelligence", runAt: startOfNextWeek(now), payload: { agentType: "market_intelligence", triggerType: "market_update" }, idempotencyKey: `weekly-market:${day}`, priority: 5 },
    { jobType: "agent:customer_growth", runAt: startOfNextMonth(now), payload: { agentType: "customer_growth", triggerType: "schedule" }, idempotencyKey: `monthly-growth:${month}`, priority: 5 },
    { jobType: "daily_review", runAt: endOfBusinessDay(now), payload: { briefingType: "daily_review" }, idempotencyKey: `daily-review:${day}`, priority: 6 }
  ];
}

export async function runDueJobs(options: { limit?: number; now?: Date } = {}) {
  const now = options.now ?? new Date();
  await ensureDefaultJobs(now);
  const due = await prisma.jobQueue.findMany({
    where: {
      deletedAt: null,
      status: "queued",
      runAt: { lte: now },
      OR: [{ lockedAt: null }, { lockedAt: { lt: new Date(now.getTime() - 10 * 60 * 1000) } }]
    },
    orderBy: [{ priority: "asc" }, { runAt: "asc" }],
    take: options.limit ?? 10
  });

  const results: Array<{ jobId: string; status: string; agentRunId?: string; error?: string }> = [];

  for (const job of due) {
    const locked = await prisma.jobQueue.updateMany({
      where: { id: job.id, status: "queued" },
      data: { status: "running", lockedAt: now, lockedBy: lockOwner, attempts: job.attempts + 1 }
    });

    if (locked.count !== 1) continue;

    try {
      const payload = parseJsonObject<{ agentType?: AgentType; triggerType?: TriggerType; triggerId?: string; briefingType?: string }>(job.payload);
      let agentRunId: string | undefined;

      if (payload.agentType) {
        const result = await runAgent({
          agentType: payload.agentType,
          triggerType: payload.triggerType ?? "schedule",
          triggerId: payload.triggerId,
          now
        });
        agentRunId = result.agentRunId;
      } else if (payload.briefingType === "daily_review") {
        await createDailyReview(now);
      }

      await prisma.jobQueue.update({
        where: { id: job.id },
        data: { status: "completed", lockedAt: null, lockedBy: null, lastError: null }
      });
      results.push({ jobId: job.id, status: "completed", agentRunId });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown job error";
      const shouldRetry = shouldRetryJob(job.attempts + 1, job.maxAttempts);
      await prisma.jobQueue.update({
        where: { id: job.id },
        data: {
          status: shouldRetry ? "queued" : "failed",
          runAt: new Date(now.getTime() + (job.attempts + 1) * 15 * 60 * 1000),
          lockedAt: null,
          lockedBy: null,
          lastError: message
        }
      });
      results.push({ jobId: job.id, status: shouldRetry ? "retry" : "failed", error: message });
    }
  }

  return results;
}

export function shouldRetryJob(nextAttempt: number, maxAttempts: number) {
  return nextAttempt < maxAttempts;
}

export async function enqueueBusinessEventAgentRun(eventId: string, agentType: AgentType = "bd_orchestrator") {
  return scheduleJob({
    jobType: `agent:${agentType}`,
    runAt: new Date(),
    payload: { agentType, triggerType: "business_event", triggerId: eventId },
    idempotencyKey: `business-event:${eventId}:${agentType}`,
    priority: 1
  });
}

async function createDailyReview(now: Date) {
  const [completedTasks, openTasks, recommendations] = await Promise.all([
    prisma.task.findMany({ where: { status: "Completed", updatedAt: { gte: startOfDay(now) } }, take: 20 }),
    prisma.task.findMany({ where: { deletedAt: null, NOT: { status: { in: ["Completed", "Cancelled"] } } }, orderBy: { dueAt: "asc" }, take: 20 }),
    prisma.recommendation.findMany({ where: { deletedAt: null, status: "new" }, orderBy: { priority: "asc" }, take: 10 })
  ]);

  await prisma.briefingRecord.create({
    data: {
      id: makeId("brief"),
      briefingType: "daily_review",
      title: "Daily Review",
      content: toJson({
        completed: completedTasks.map((task) => task.name),
        unfinished: openTasks.map((task) => task.name),
        recommendations: recommendations.map((item) => item.title),
        tomorrowFocus: openTasks.slice(0, 3).map((task) => task.name)
      })
    }
  });
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfBusinessDay(date: Date) {
  const next = new Date(date);
  next.setHours(18, 0, 0, 0);
  if (next < date) next.setDate(next.getDate() + 1);
  return next;
}

function startOfNextWeek(date: Date) {
  const next = new Date(date);
  const daysUntilMonday = (8 - next.getDay()) % 7 || 7;
  next.setDate(next.getDate() + daysUntilMonday);
  next.setHours(9, 0, 0, 0);
  return next;
}

function startOfNextMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1, 9, 0, 0, 0);
}
