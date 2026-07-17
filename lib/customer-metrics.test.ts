import { describe, expect, it } from "vitest";
import { getCustomerMetrics } from "./customer-metrics";
import { seedWorkspace } from "./seed";

describe("getCustomerMetrics", () => {
  it("counts only paid or shipped orders in yearly totals", () => {
    const mexico = seedWorkspace.customers.find((customer) => customer.id === "CUS-MX-01");
    expect(mexico).toBeTruthy();

    const metrics = getCustomerMetrics(mexico!, seedWorkspace);

    expect(metrics.paidYearQty).toBe(240);
    expect(metrics.pendingOrders).toHaveLength(1);
    expect(metrics.paidYearAmount).toBe(30960);
  });

  it("aggregates customer inventory", () => {
    const brazil = seedWorkspace.customers.find((customer) => customer.id === "CUS-BR-01");
    expect(brazil).toBeTruthy();

    const metrics = getCustomerMetrics(brazil!, seedWorkspace);

    expect(metrics.inventoryQty).toBe(120);
    expect(metrics.paidYearQty).toBe(820);
  });
});

