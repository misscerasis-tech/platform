import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { runAgent } from "@/lib/agent/orchestrator";
import type { AgentType, TriggerType } from "@/lib/agent/types";

export async function POST(request: Request) {
  const body = (await request.json()) as { agentType?: AgentType; triggerType?: TriggerType; triggerId?: string };
  const result = await runAgent({
    agentType: body.agentType ?? "bd_orchestrator",
    triggerType: body.triggerType ?? "manual",
    triggerId: body.triggerId
  });
  const workspace = await getDashboardWorkspace();

  return NextResponse.json({ result, workspace });
}
