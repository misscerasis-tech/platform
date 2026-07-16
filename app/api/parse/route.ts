import { NextResponse } from "next/server";
import { parseWithLocalRules } from "@/lib/parser";
import { parseWithOpenAI } from "@/lib/openai-parser";
import { seedWorkspace } from "@/lib/seed";

export async function POST(request: Request) {
  const body = (await request.json()) as { rawText?: string; activityTime?: string };
  const rawText = body.rawText?.trim();

  if (!rawText) {
    return NextResponse.json({ error: "rawText is required" }, { status: 400 });
  }

  const activityTime = body.activityTime ?? new Date().toISOString();

  if (process.env.OPENAI_API_KEY && process.env.USE_OPENAI_PARSER !== "false") {
    try {
      const aiResult = await parseWithOpenAI(rawText, activityTime, seedWorkspace);
      return NextResponse.json(aiResult);
    } catch (error) {
      const fallback = parseWithLocalRules(rawText, activityTime, seedWorkspace);
      return NextResponse.json({
        ...fallback,
        parserMode: "local_fallback",
        parserNote:
          error instanceof Error
            ? `OpenAI parser failed, local rules used: ${error.message}`
            : "OpenAI parser failed, local rules used."
      });
    }
  }

  return NextResponse.json(parseWithLocalRules(rawText, activityTime, seedWorkspace));
}

