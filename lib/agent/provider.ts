import OpenAI from "openai";
import type { AgentType } from "./types";

export interface StructuredRequest<TSchema extends Record<string, unknown> = Record<string, unknown>> {
  agentType: AgentType;
  system: string;
  input: unknown;
  schemaName: string;
  schema: TSchema;
  timeoutMs?: number;
}

export interface StructuredResult<T = unknown> {
  output: T;
  model: string;
  tokenUsage: { inputTokens: number; outputTokens: number; totalTokens: number };
  estimatedCost: number;
  latencyMs: number;
  provider: "mock" | "openai";
}

export interface ToolCallRequest {
  agentType: AgentType;
  system: string;
  input: unknown;
  tools: Array<{ name: string; description: string; parameters: Record<string, unknown> }>;
  timeoutMs?: number;
}

export interface StreamChunk {
  type: "text" | "tool" | "done";
  value: string;
}

export interface AIProvider {
  structured<T>(request: StructuredRequest): Promise<StructuredResult<T>>;
  toolCalling(request: ToolCallRequest): Promise<StructuredResult<{ toolCalls: Array<{ name: string; arguments: Record<string, unknown> }> }>>;
  stream(request: StructuredRequest): AsyncGenerator<StreamChunk>;
  webSearch(query: string, options?: { country?: string; topic?: string }): Promise<Array<{ title: string; url: string; sourceName: string; publishedAt?: string; summary: string }>>;
  retrieve(query: string, options?: { limit?: number }): Promise<Array<{ id: string; title: string; summary: string; score: number }>>;
}

export function getAIProvider(): AIProvider {
  if (process.env.AI_ENABLED === "true" && process.env.OPENAI_API_KEY && process.env.AI_DRY_RUN !== "true") {
    return new OpenAIResponsesProvider();
  }

  return new MockAIProvider();
}

export class MockAIProvider implements AIProvider {
  async structured<T>(request: StructuredRequest): Promise<StructuredResult<T>> {
    const started = Date.now();
    return {
      output: {
        reasoningSummary: `Mock ${request.agentType} 基于确定性规则运行。`,
        proposedActions: [],
        executedActions: []
      } as T,
      model: "mock-agent",
      tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      estimatedCost: 0,
      latencyMs: Date.now() - started,
      provider: "mock"
    };
  }

  async toolCalling(): Promise<StructuredResult<{ toolCalls: Array<{ name: string; arguments: Record<string, unknown> }> }>> {
    return {
      output: { toolCalls: [] },
      model: "mock-agent",
      tokenUsage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      estimatedCost: 0,
      latencyMs: 0,
      provider: "mock"
    };
  }

  async *stream(request: StructuredRequest): AsyncGenerator<StreamChunk> {
    yield { type: "text", value: `Mock stream for ${request.agentType}` };
    yield { type: "done", value: "done" };
  }

  async webSearch(query: string) {
    return [
      {
        title: `Mock research: ${query}`,
        url: "https://example.com/mock-research",
        sourceName: "Mock Research",
        publishedAt: new Date().toISOString(),
        summary: "无 API Key 时返回 mock research，真实市场搜索需启用 AI Provider。"
      }
    ];
  }

  async retrieve(query: string) {
    return [{ id: "mock-knowledge", title: query, summary: "Mock retrieval result", score: 0.5 }];
  }
}

class OpenAIResponsesProvider implements AIProvider {
  private client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  async structured<T>(request: StructuredRequest): Promise<StructuredResult<T>> {
    const started = Date.now();
    const model = process.env.OPENAI_MODEL ?? "gpt-5.6";
    const response = await withTimeout(
      this.client.responses.create({
        model,
        input: [
          { role: "system", content: request.system },
          { role: "user", content: JSON.stringify(request.input) }
        ],
        text: {
          format: {
            type: "json_schema",
            name: request.schemaName,
            strict: true,
            schema: request.schema
          }
        }
      } as never),
      request.timeoutMs ?? 30_000
    );

    const usage = response.usage;
    const inputTokens = usage?.input_tokens ?? 0;
    const outputTokens = usage?.output_tokens ?? 0;

    return {
      output: JSON.parse(response.output_text) as T,
      model,
      tokenUsage: { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens },
      estimatedCost: estimateCost(inputTokens, outputTokens),
      latencyMs: Date.now() - started,
      provider: "openai"
    };
  }

  async toolCalling(request: ToolCallRequest): Promise<StructuredResult<{ toolCalls: Array<{ name: string; arguments: Record<string, unknown> }> }>> {
    const result = await this.structured<{ toolCalls: Array<{ name: string; arguments: Record<string, unknown> }> }>({
      agentType: request.agentType,
      system: `${request.system}\nReturn only planned tool calls. Available tools: ${request.tools.map((tool) => tool.name).join(", ")}.`,
      input: request.input,
      schemaName: "agent_tool_plan",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["toolCalls"],
        properties: {
          toolCalls: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "arguments"],
              properties: {
                name: { type: "string" },
                arguments: { type: "object", additionalProperties: true }
              }
            }
          }
        }
      }
    });

    return result;
  }

  async *stream(request: StructuredRequest): AsyncGenerator<StreamChunk> {
    const result = await this.structured(request);
    yield { type: "text", value: JSON.stringify(result.output) };
    yield { type: "done", value: "done" };
  }

  async webSearch(query: string) {
    const result = await this.structured<{ results: Array<{ title: string; url: string; sourceName: string; publishedAt?: string; summary: string }> }>({
      agentType: "market_intelligence",
      system: "You are a web search adapter. Return compact source records with title, url, sourceName, publishedAt, summary. If web search is unavailable, say so in summary.",
      input: { query },
      schemaName: "web_search_results",
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["results"],
        properties: {
          results: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["title", "url", "sourceName", "summary"],
              properties: {
                title: { type: "string" },
                url: { type: "string" },
                sourceName: { type: "string" },
                publishedAt: { type: ["string", "null"] },
                summary: { type: "string" }
              }
            }
          }
        }
      },
      timeoutMs: 20_000
    });
    return result.output.results;
  }

  async retrieve(query: string, options?: { limit?: number }) {
    return [{ id: `retrieval-${Date.now()}`, title: query, summary: "Retrieval adapter placeholder; connect vector store in Phase 1F.", score: options?.limit ? 0.6 : 0.5 }];
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(`AI request timed out after ${timeoutMs}ms`)), timeoutMs);
    })
  ]);
}

function estimateCost(inputTokens: number, outputTokens: number) {
  return Number(((inputTokens / 1_000_000) * 1.25 + (outputTokens / 1_000_000) * 10).toFixed(6));
}
