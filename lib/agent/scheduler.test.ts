import { describe, expect, it } from "vitest";
import { buildDefaultJobSpecs, shouldRetryJob } from "./scheduler";

describe("agent scheduler plan", () => {
  it("creates stable idempotency keys for default jobs", () => {
    const now = new Date("2026-07-17T09:30:00+08:00");
    const jobs = buildDefaultJobSpecs(now);

    expect(jobs.map((job) => job.idempotencyKey)).toEqual([
      "hourly-order:2026-07-17T01",
      "daily-briefing:2026-07-17",
      "weekly-pipeline:2026-07-17",
      "weekly-market:2026-07-17",
      "monthly-growth:2026-07",
      "daily-review:2026-07-17"
    ]);
  });

  it("uses retry policy before max attempts", () => {
    expect(shouldRetryJob(1, 3)).toBe(true);
    expect(shouldRetryJob(2, 3)).toBe(true);
    expect(shouldRetryJob(3, 3)).toBe(false);
  });
});
