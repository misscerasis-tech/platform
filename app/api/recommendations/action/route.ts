import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { actOnRecommendation, type RecommendationAction } from "@/lib/agent/recommendations";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    recommendationId?: string;
    action?: RecommendationAction;
    snoozeUntil?: string;
    note?: string;
  };

  if (!body.recommendationId || !body.action) {
    return NextResponse.json({ error: "recommendationId and action are required" }, { status: 400 });
  }

  const result = await actOnRecommendation({
    recommendationId: body.recommendationId,
    action: body.action,
    snoozeUntil: body.snoozeUntil ? new Date(body.snoozeUntil) : undefined,
    note: body.note
  });
  const workspace = await getDashboardWorkspace();

  return NextResponse.json({ result, workspace });
}
