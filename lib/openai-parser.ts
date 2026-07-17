import OpenAI from "openai";
import type { ParseResult, WorkspaceData } from "./types";
import { parseWithLocalRules } from "./parser";

const parseResultSchema = {
  type: "object",
  additionalProperties: false,
  required: ["structuredEvent", "entityResolution", "recommendedActions", "writePolicy", "parserNote"],
  properties: {
    parserNote: { type: "string" },
    entityResolution: {
      type: "object",
      additionalProperties: false,
      required: ["customerId", "projectId", "countryId", "productId", "confidence"],
      properties: {
        customerId: { type: ["string", "null"] },
        projectId: { type: ["string", "null"] },
        countryId: { type: ["string", "null"] },
        productId: { type: ["string", "null"] },
        confidence: { type: "number" }
      }
    },
    structuredEvent: {
      type: "object",
      additionalProperties: false,
      required: [
        "eventType",
        "suggestedStage",
        "customerIntent",
        "customerCommitment",
        "blockedReason",
        "commitmentDate",
        "riskSignals",
        "missingInfo"
      ],
      properties: {
        eventType: { type: "string" },
        suggestedStage: { type: "string" },
        customerIntent: { type: "string" },
        customerCommitment: { type: ["string", "null"] },
        blockedReason: { type: ["string", "null"] },
        commitmentDate: { type: ["string", "null"] },
        riskSignals: { type: "array", items: { type: "string" } },
        missingInfo: { type: "array", items: { type: "string" } }
      }
    },
    recommendedActions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["taskName", "status", "priority", "dueLabel", "reason", "afterDone"],
        properties: {
          taskName: { type: "string" },
          status: { type: "string" },
          priority: { type: "string" },
          dueLabel: { type: "string" },
          reason: { type: "string" },
          afterDone: { type: ["string", "null"] }
        }
      }
    },
    writePolicy: {
      type: "object",
      additionalProperties: false,
      required: ["needsUserConfirmation", "confirmationQuestions"],
      properties: {
        needsUserConfirmation: { type: "boolean" },
        confirmationQuestions: { type: "array", items: { type: "string" } }
      }
    }
  }
};

export async function parseWithOpenAI(rawText: string, activityTime: string, workspace: WorkspaceData): Promise<ParseResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured.");

  const local = parseWithLocalRules(rawText, activityTime, workspace);
  const client = new OpenAI({ apiKey });
  const context = compactContext(workspace);

  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL ?? "gpt-5.6",
    input: [
      {
        role: "system",
        content:
          "You parse overseas BD updates into structured CRM operations. Use only the provided candidate IDs. If uncertain, return null IDs and ask for minimal confirmation. Do not invent customers, products, or projects. All user-facing text in the result must be Simplified Chinese."
      },
      {
        role: "user",
        content: JSON.stringify({
          rawText,
          activityTime,
          candidates: context,
          localDraft: local
        })
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "bd_parse_result",
        strict: true,
        schema: parseResultSchema
      }
    }
  } as never);

  const parsed = JSON.parse(response.output_text);
  return mergeAIResult(local, parsed);
}

function compactContext(workspace: WorkspaceData) {
  return {
    countries: workspace.countries.map((item) => ({ id: item.id, name: item.name, aliases: item.aliases })),
    customers: workspace.customers.map((item) => ({ id: item.id, companyName: item.companyName, countryId: item.countryId })),
    products: workspace.products.map((item) => ({ id: item.id, name: item.name, aliases: item.aliases })),
    projects: workspace.projects.map((item) => ({
      id: item.id,
      name: item.name,
      customerId: item.customerId,
      countryId: item.countryId,
      productId: item.productId,
      currentStage: item.currentStage
    }))
  };
}

function mergeAIResult(local: ParseResult, ai: any): ParseResult {
  return {
    ...local,
    parserMode: "openai",
    parserNote: ai.parserNote ?? "已使用 OpenAI 语义解析。",
    structuredEvent: {
      ...local.structuredEvent,
      ...ai.structuredEvent
    },
    recommendedActions: ai.recommendedActions?.length
      ? ai.recommendedActions.map((action: any, index: number) => ({
          ...local.recommendedActions[index % local.recommendedActions.length],
          taskName: action.taskName,
          status: action.status,
          priority: action.priority,
          dueLabel: action.dueLabel,
          reason: action.reason,
          afterDone: action.afterDone ?? undefined
        }))
      : local.recommendedActions,
    writePolicy: {
      ...local.writePolicy,
      needsUserConfirmation: Boolean(ai.writePolicy?.needsUserConfirmation ?? local.writePolicy.needsUserConfirmation),
      confirmationQuestions: ai.writePolicy?.confirmationQuestions?.length
        ? ai.writePolicy.confirmationQuestions
        : local.writePolicy.confirmationQuestions
    }
  };
}
