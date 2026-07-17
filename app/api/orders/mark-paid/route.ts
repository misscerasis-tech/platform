import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { addBusinessDays } from "@/lib/date-utils";
import { makeId } from "@/lib/id";
import { PrismaWorkflowRepository } from "@/lib/workflow/prisma-repository";
import type { DbTask } from "@/lib/workflow/models";

export async function POST(request: Request) {
  const body = (await request.json()) as { orderId?: string };
  if (!body.orderId) return NextResponse.json({ error: "orderId is required" }, { status: 400 });

  const repo = new PrismaWorkflowRepository();
  const order = await repo.updateOrder(body.orderId, {
    paymentStatus: "payment_confirmed",
    paymentDate: new Date(),
    fulfillmentStatus: "ready_to_ship"
  });

  const tasks = await repo.listTasks();
  for (const task of tasks.filter((item) => item.relatedOrderId === order.id && item.taskType === "payment_follow_up")) {
    await repo.updateTask(task.id, { status: "Completed", history: [...task.history, `付款已确认 ${new Date().toISOString()}`] });
  }

  const hasShipTask = tasks.some((task) => task.relatedOrderId === order.id && task.taskType === "order_ship" && task.status !== "Completed");
  if (!hasShipTask) {
    await repo.createTask(createShipTask(order.id, order.customerId ?? null));
  }

  const workspace = await getDashboardWorkspace();
  return NextResponse.json({ workspace });
}

function createShipTask(orderId: string, customerId: string | null): DbTask {
  const now = new Date();
  const dueAt = new Date(addBusinessDays(now.toISOString(), 2));
  return {
    id: makeId("tsk"),
    name: "安排订单出货",
    relatedCustomerId: customerId,
    relatedOrderId: orderId,
    taskType: "order_ship",
    status: "Action Required",
    priority: "P0",
    dueAt,
    suggestedDueAt: dueAt,
    hardDeadline: dueAt,
    reminderLevel: "Risk Alert",
    reminderReason: "订单已确认付款，需要安排出货。",
    timezone: "Asia/Shanghai",
    history: [],
    createdAt: now,
    updatedAt: now
  };
}
