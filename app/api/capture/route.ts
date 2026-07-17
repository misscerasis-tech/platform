import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { enqueueBusinessEventAgentRun } from "@/lib/agent/scheduler";
import { processBusinessInput } from "@/lib/workflow/engine";
import { PrismaWorkflowRepository } from "@/lib/workflow/prisma-repository";

const sourceTypes = new Set(["gmail", "outlook", "whatsapp_web", "linkedin", "feishu_web", "generic_web", "manual"]);

export async function POST(request: Request) {
  const body = (await request.json()) as {
    selectedText?: string;
    pageTitle?: string;
    pageUrl?: string;
    sourceType?: string;
    capturedAt?: string;
    optionalContext?: Record<string, unknown>;
  };
  const selectedText = body.selectedText?.trim();

  if (!selectedText) return NextResponse.json({ error: "selectedText is required" }, { status: 400 });

  const source = body.sourceType && sourceTypes.has(body.sourceType) ? body.sourceType : "generic_web";
  const repo = new PrismaWorkflowRepository();
  const result = await processBusinessInput(repo, {
    rawText: selectedText,
    source,
    sourceUrl: body.pageUrl,
    occurredAt: body.capturedAt ? new Date(body.capturedAt) : new Date(),
    optionalContext: {
      pageTitle: body.pageTitle,
      pageUrl: body.pageUrl,
      ...body.optionalContext
    }
  });
  await enqueueBusinessEventAgentRun(result.event.id, "capture_agent");
  const workspace = await getDashboardWorkspace();

  return NextResponse.json({ result, workspace });
}
