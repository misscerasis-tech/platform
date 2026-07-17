import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { respondToCheckpoint } from "@/lib/workflow/engine";
import { PrismaWorkflowRepository } from "@/lib/workflow/prisma-repository";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    checkpointId?: string;
    action?: string;
    dateTime?: string;
    snoozeUntil?: string;
    note?: string;
  };

  if (!body.checkpointId || !body.action) {
    return NextResponse.json({ error: "checkpointId and action are required" }, { status: 400 });
  }

  const repo = new PrismaWorkflowRepository();
  const result = await respondToCheckpoint(repo, body.checkpointId, {
    action: body.action,
    dateTime: body.dateTime,
    snoozeUntil: body.snoozeUntil,
    note: body.note
  });
  const workspace = await getDashboardWorkspace();

  return NextResponse.json({ result, workspace });
}
