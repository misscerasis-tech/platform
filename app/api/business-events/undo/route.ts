import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { makeId } from "@/lib/id";
import { prisma } from "@/lib/prisma";
import { toJson } from "@/lib/json";

const reversibleModels = [
  "customer",
  "contact",
  "project",
  "task",
  "orderRecord",
  "meeting",
  "workflowInstance",
  "checkpoint"
] as const;

export async function POST(request: Request) {
  const body = (await request.json()) as { eventId?: string };
  if (!body.eventId) return NextResponse.json({ error: "eventId is required" }, { status: 400 });

  const event = await prisma.businessEvent.findUnique({ where: { id: body.eventId } });
  if (!event) return NextResponse.json({ error: "Business event not found" }, { status: 404 });

  const now = new Date();
  const affected: Array<{ model: string; count: number }> = [];
  const client = prisma as unknown as Record<string, {
    updateMany(args: { where: { sourceEventId: string; deletedAt: null }; data: { deletedAt: Date } }): Promise<{ count: number }>;
  }>;

  for (const model of reversibleModels) {
    const delegate = client[model];
    const result = await delegate.updateMany({
      where: { sourceEventId: body.eventId, deletedAt: null },
      data: { deletedAt: now }
    });
    if (result.count) affected.push({ model, count: result.count });
  }

  await prisma.businessEvent.update({
    where: { id: body.eventId },
    data: {
      status: "undone",
      processingLog: toJson([...safeArray(event.processingLog), `用户撤销本次 AI 操作 ${now.toISOString()}`])
    }
  });

  await prisma.auditLog.create({
    data: {
      id: makeId("aud"),
      entityType: "BusinessEvent",
      entityId: body.eventId,
      action: "undo_ai_action",
      beforeValue: toJson({ status: event.status }),
      afterValue: toJson({ affected }),
      sourceEventId: body.eventId
    }
  });

  const workspace = await getDashboardWorkspace();
  return NextResponse.json({ affected, workspace });
}

function safeArray(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
