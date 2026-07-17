import { describe, expect, it } from "vitest";
import { getToolDefinitions } from "./tools";

describe("agent tool registry", () => {
  it("exposes schema-checked tools for the agent brain", () => {
    const names = getToolDefinitions().map((tool) => tool.name);
    expect(names).toContain("searchCustomers");
    expect(names).toContain("createRecommendation");
    expect(names).toContain("createTask");
    expect(names).toContain("rescheduleTask");
    expect(names).toContain("requestMarketResearch");
  });
});
