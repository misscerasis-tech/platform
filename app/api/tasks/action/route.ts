import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { PrismaWorkflowRepository } from "@/lib/workflow/prisma-repository";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    taskId?: string;
    action?: "complete" | "delete" | "update" | "snooze";
    name?: string;
    reason?: string;
    dueAt?: string;
    snoozeUntil?: string;
  };

  if (!body.taskId || !body.action) return NextResponse.json({ error: "taskId and action are required" }, { status: 400 });

  const repo = new PrismaWorkflowRepository();
  const tasks = await repo.listTasks();
  const task = tasks.find((item) => item.id === body.taskId);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (body.action === "complete") {
    await repo.updateTask(task.id, { status: "Completed", history: [...task.history, `完成于 ${new Date().toISOString()}`] });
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
