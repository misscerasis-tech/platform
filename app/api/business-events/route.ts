import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { enqueueBusinessEventAgentRun } from "@/lib/agent/scheduler";
import { processBusinessInput } from "@/lib/workflow/engine";
import { PrismaWorkflowRepository } from "@/lib/workflow/prisma-repository";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    rawText?: string;
    source?: string;
    sourceUrl?: string;
    occurredAt?: string;
    capturedAt?: string;
    optionalContext?: Record<string, unknown>;
  };
  const rawText = body.rawText?.trim();

  if (!rawText) return NextResponse.json({ error: "rawText is required" }, { status: 400 });

  const repo = new PrismaWorkflowRepository();
  const result = await processBusinessInput(repo, {
    rawText,
    source: body.source ?? "manual",
    sourceUrl: body.sourceUrl,
    occurredAt: body.occurredAt || body.capturedAt ? new Date(body.occurredAt ?? body.capturedAt!) : new Date(),
    optionalContext: body.optionalContext
  });
  await enqueueBusinessEventAgentRun(result.event.id);
  const workspace = await getDashboardWorkspace();

  return NextResponse.json({ result, workspace });
}
