import { describe, expect, it } from "vitest";
import { parseWithLocalRules } from "./parser";
import { seedWorkspace } from "./seed";

const activityTime = "2026-07-16T09:00:00+08:00";

describe("parseWithLocalRules", () => {
  it("detects payment blocker and creates a P0 action", () => {
    const result = parseWithLocalRules(
      "Russia customer confirmed they are ready to pay 50% deposit, but want to confirm Wi-Fi bands first.",
      activityTime,
      seedWorkspace
    );

    expect(result.structuredEvent.eventType).toBe("Payment Commitment");
    expect(result.structuredEvent.suggestedStage).toBe("Payment");
    expect(result.recommendedActions[0].priority).toBe("P0");
    expect(result.recommendedActions[0].taskName).toContain("Wi-Fi");
  });

  it("detects sample request from Chinese input", () => {
    const result = parseWithLocalRules("沙特客户表示有兴趣，但需要先看样机。", activityTime, seedWorkspace);

    expect(result.entityResolution.country.matchedId).toBe("MKT-SA");
    expect(result.structuredEvent.eventType).toBe("Sample Request");
    expect(result.structuredEvent.missingInfo).toContain("Receiver address");
  });

  it("detects contract review", () => {
    const result = parseWithLocalRules("客户已经收到合同，正在内部审核。", activityTime, seedWorkspace);

    expect(result.structuredEvent.eventType).toBe("Contract Review");
    expect(result.recommendedActions[0].dueLabel).toBe("7 calendar days");
  });

  it("detects inventory risk", () => {
    const result = parseWithLocalRules("客户这个月只卖了20台，库存还有180台。", activityTime, seedWorkspace);

    expect(result.structuredEvent.eventType).toBe("Inventory Update");
    expect(result.structuredEvent.riskSignals).toContain("Inventory risk");
  });

  it("detects marketing ineffective before generic sales data", () => {
    const result = parseWithLocalRules("墨西哥客户说广告投入后销量没有明显增长。", activityTime, seedWorkspace);

    expect(result.entityResolution.country.matchedId).toBe("MKT-MX");
    expect(result.structuredEvent.eventType).toBe("Low Sales Issue");
    expect(result.recommendedActions[0].priority).toBe("P0");
  });
});

