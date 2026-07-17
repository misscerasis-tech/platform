import { describe, expect, it } from "vitest";
import { agentEvalScenarios, evaluateAgentScenario } from "./evals";

describe("agent eval fixtures", () => {
  it("covers at least 20 overseas BD scenarios", () => {
    expect(agentEvalScenarios.length).toBeGreaterThanOrEqual(20);
  });

  it("routes scenarios to the expected agent and action policy", () => {
    const results = agentEvalScenarios.map(evaluateAgentScenario);
    const failed = results.filter((result) => !result.passed);
    expect(failed).toEqual([]);
  });

  it("filters low-value market noise into archive without disturbing the user", () => {
    const result = evaluateAgentScenario(agentEvalScenarios.find((item) => item.id === "low-value-hot")!);
    expect(result.shouldCreateRecommendation).toBe(false);
    expect(result.shouldDisturbUser).toBe(false);
  });
});
