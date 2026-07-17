import { describe, expect, it } from "vitest";
import { canExecuteTool, getToolApprovalLevel } from "./permissions";

describe("agent tool approval policy", () => {
  it("allows auto tools without approval", () => {
    expect(getToolApprovalLevel("createRecommendation")).toBe("auto");
    expect(canExecuteTool("createRecommendation")).toBe(true);
  });

  it("blocks confirm tools until the user approves", () => {
    expect(getToolApprovalLevel("rescheduleTask")).toBe("confirm");
    expect(canExecuteTool("rescheduleTask")).toBe(false);
    expect(canExecuteTool("rescheduleTask", true)).toBe(true);
  });

  it("keeps manual-only external actions blocked", () => {
    expect(getToolApprovalLevel("draftCustomerMessage")).toBe("confirm");
    expect(getToolApprovalLevel("sendExternalMessage")).toBe("manual_only");
    expect(canExecuteTool("sendExternalMessage", true)).toBe(false);
  });
});
