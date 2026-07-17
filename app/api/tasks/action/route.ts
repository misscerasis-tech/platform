import { NextResponse } from "next/server";
import { addBusinessDays } from "@/lib/date-utils";
import { makeId } from "@/lib/id";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { PrismaWorkflowRepository } from "@/lib/workflow/prisma-repository";
import type { DbTask } from "@/lib/workflow/models";

type TaskOutcome = "done" | "actual_paid" | "customer_said_paid" | "not_paid" | "not_done" | "shipped" | "customer_notified";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    taskId?: string;
    action?: "complete" | "delete" | "update" | "snooze";
    name?: string;
    reason?: string;
    dueAt?: string;
    snoozeUntil?: string;
    outcome?: TaskOutcome;
    note?: string;
  };

  if (!body.taskId || !body.action) return NextResponse.json({ error: "taskId and action are required" }, { status: 400 });

  const repo = new PrismaWorkflowRepository();
  const tasks = await repo.listTasks();
  const task = tasks.find((item) => item.id === body.taskId);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (body.action === "complete") {
    await completeTaskWithOutcome(repo, task, body.outcome ?? "done", body.note);
  } else if (body.action === "delete") {
    await repo.updateTask(task.id, { status: "Cancelled", deletedAt: new Date(), history: [...task.history, `删除于 ${new Date().toISOString()}`] });
  } else if (body.action === "snooze") {
    const dueAt = body.snoozeUntil ? new Date(body.snoozeUntil) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    await repo.updateTask(task.id, { dueAt, snoozedUntil: dueAt, history: [...task.history, `延后到 ${dueAt.toISOString()}`] });
  } else {
    await repo.updateTask(task.id, {
      name: body.name?.trim() || task.name,
      reminderReason: body.reason?.trim() || task.reminderReason,
      dueAt: body.dueAt ? new Date(body.dueAt) : task.dueAt,
      history: [...task.history, `人工更新于 ${new Date().toISOString()}`]
    });
  }

  const workspace = await getDashboardWorkspace();
  return NextResponse.json({ workspace });
}

async function completeTaskWithOutcome(repo: PrismaWorkflowRepository, task: DbTask, outcome: TaskOutcome, note?: string) {
  const now = new Date();
  const history = [...task.history, `处理结果：${outcome} ${now.toISOString()}${note ? ` / ${note}` : ""}`];

  if (task.relatedOrderId && task.taskType?.includes("payment")) {
    if (outcome === "actual_paid") {
      const order = await repo.updateOrder(task.relatedOrderId, {
        paymentStatus: "payment_confirmed",
        paymentDate: now,
        fulfillmentStatus: "ready_to_ship"
      });
      await repo.updateTask(task.id, { status: "Completed", history });
      const tasks = await repo.listTasks();
      const hasShipTask = tasks.some((item) => item.relatedOrderId === order.id && item.taskType === "order_ship" && item.status !== "Completed");
      if (!hasShipTask) {
        await repo.createTask(makeShipTask(order.id, order.customerId ?? null, task.sourceEventId ?? undefined));
      }
      return;
    }

    if (outcome === "customer_said_paid") {
      await repo.updateTask(task.id, {
        status: "Waiting Internal",
        dueAt: new Date(addBusinessDays(now.toISOString(), 1)),
        history: [...history, "等待财务确认到账"]
      });
      return;
    }

    if (outcome === "not_paid" || outcome === "not_done") {
      const dueAt = new Date(addBusinessDays(now.toISOString(), 3));
      await repo.updateTask(task.id, {
        status: "Action Required",
        dueAt,
        snoozedUntil: dueAt,
        history: [...history, "尚未完成，3 个工作日后再次提醒"]
      });
      return;
    }
  }

  if (task.relatedOrderId && task.taskType === "order_ship" && outcome === "shipped") {
    await repo.updateOrder(task.relatedOrderId, { fulfillmentStatus: "shipped", shipmentDate: now });
    await repo.updateTask(task.id, { status: "Completed", history });
    await repo.createTask({
      id: makeId("tsk"),
      name: "同步客户发货信息",
      relatedCustomerId: task.relatedCustomerId,
      relatedOrderId: task.relatedOrderId,
      taskType: "customer_notification",
      status: "Action Required",
      priority: "P1",
      dueAt: new Date(addBusinessDays(now.toISOString(), 1)),
      suggestedDueAt: new Date(addBusinessDays(now.toISOString(), 1)),
      reminderLevel: "Important",
      reminderReason: "订单已发货，需要同步客户并补充物流信息。",
      timezone: task.timezone ?? "Asia/Shanghai",
      sourceEventId: task.sourceEventId,
      history: [],
      createdAt: now,
      updatedAt: now
    });
    return;
  }

  await repo.updateTask(task.id, { status: "Completed", history });
}

function makeShipTask(orderId: string, customerId: string | null, sourceEventId?: string): DbTask {
  const now = new Date();
  const dueAt = new Date(addBusinessDays(now.toISOString(), 2));
  return {
    id: makeId("tsk"),
    name: "安排订单发货",
    relatedCustomerId: customerId,
    relatedOrderId: orderId,
    taskType: "order_ship",
    status: "Action Required",
    priority: "P0",
    dueAt,
    suggestedDueAt: dueAt,
    hardDeadline: dueAt,
    reminderLevel: "Risk Alert",
    reminderReason: "订单已确认付款，下一步需要安排发货。",
    timezone: "Asia/Shanghai",
    sourceEventId,
    history: [],
    createdAt: now,
    updatedAt: now
  };
}
