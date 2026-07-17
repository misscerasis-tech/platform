import { NextResponse } from "next/server";
import { getDashboardWorkspace } from "@/lib/db/workspace";
import { runDueJobs } from "@/lib/agent/scheduler";

export async function POST() {
  const results = await runDueJobs({ limit: 10 });
  const workspace = await getDashboardWorkspace();
  return NextResponse.json({ results, workspace });
}

export async function GET() {
  const results = await runDueJobs({ limit: 10 });
  const workspace = await getDashboardWorkspace();
  return NextResponse.json({ results, workspace });
}
