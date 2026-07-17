import { describe, expect, it } from "vitest";
import { processBusinessInput, respondToCheckpoint } from "./engine";
import { basicCustomer, emptyRepo } from "./in-memory-repository";
import type { DbOrder } from "./models";

const baseDate = new Date("2026-07-17T09:00:00+08:00");

describe("context-aware BD workflow engine", () => {
  it("creates a meeting task even when customer and contact do not exist", async () => {
    const repo = emptyRepo();
    const result = await processBusinessInput(repo, {
      rawText: "下周约 David 会议，David 是 ABC 客户的老板",
      source: "manual",
      occurredAt: baseDate
    });

    expect(result.createdEntities.map((item) => item.type)).toContain("customer");
    expect(result.createdEntities.map((item) => item.type)).toContain("contact");
    expect(result.meetings[0]?.status).toBe("time_pending");
    expect(result.tasks[0]?.taskType).toBe("meeting_time_confirm");
    expect(result.message).toContain("已创建");
  });

  it("links provisional customer and contact relationship correctly", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, {
      rawText: "下周约 David 会议，David 是 ABC 客户的老板",
      source: "manual",
      occurredAt: baseDate
    });

    const customers = await repo.listCustomers();
    const contacts = await repo.listContacts();
    expect(customers[0].entityStatus).toBe("provisional");
    expect(contacts[0].customerId).toBe(customers[0].id);
    expect(contacts[0].decisionRole).toBe("Decision Maker");
  });

  it("extracts Chinese contact and customer relationship from meeting text", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, {
      rawText: "下周约 邹总会议，邹总 是巴西petbot代理-安然的老板",
      source: "manual",
      occurredAt: baseDate
    });

    const customers = await repo.listCustomers();
    const contacts = await repo.listContacts();
    expect(customers[0].companyName).toBe("巴西petbot代理-安然");
    expect(contacts[0].name).toBe("邹总");
    expect(contacts[0].decisionRole).toBe("Decision Maker");
  });

  it("preserves the original Chinese contact mention when customer is unknown", async () => {
    const repo = emptyRepo();
    const result = await processBusinessInput(repo, {
      rawText: "下周联系邹总",
      source: "manual",
      occurredAt: baseDate
    });

    const contacts = await repo.listContacts();
    expect(contacts[0].name).toBe("邹总");
    expect(result.checkpoints[0]?.prompt).toContain("邹总");
    expect(result.checkpoints[0]?.prompt).not.toContain("待确认联系人");
  });

  it("links a follow-up meeting input to the existing pending meeting", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, {
      rawText: "下周约 David 会议，David 是 ABC 客户的老板",
      source: "manual",
      occurredAt: baseDate
    });
    const result = await processBusinessInput(repo, {
      rawText: "下周二跟进和 David 约会的具体时间",
      source: "manual",
      occurredAt: new Date("2026-07-18T09:00:00+08:00")
    });

    expect((await repo.listMeetings()).length).toBe(1);
    expect(result.checkpoints[0]?.checkpointType).toBe("workflow_status");
  });

  it("snoozes the original meeting reminder by default when not confirmed", async () => {
    const repo = emptyRepo();
    const result = await processBusinessInput(repo, {
      rawText: "下周约 David 会议，David 是 ABC 客户的老板",
      source: "manual",
      occurredAt: baseDate
    });

    await respondToCheckpoint(repo, result.checkpoints[0].id, { action: "not_confirmed" });
    const task = (await repo.listTasks()).find((item) => item.taskType === "meeting_time_confirm");
    expect(task?.snoozedUntil).toBeInstanceOf(Date);
    expect(task?.history.join(" ")).toContain("延后提醒");
    expect((await repo.listTasks()).filter((item) => item.taskType === "meeting_time_confirm")).toHaveLength(1);
  });

  it("saves custom reminder time", async () => {
    const repo = emptyRepo();
    const result = await processBusinessInput(repo, {
      rawText: "下周约 David 会议，David 是 ABC 客户的老板",
      source: "manual",
      occurredAt: baseDate
    });
    const custom = "2026-07-25T10:00:00.000Z";

    await respondToCheckpoint(repo, result.checkpoints[0].id, { action: "not_confirmed", snoozeUntil: custom });
    const task = (await repo.listTasks()).find((item) => item.taskType === "meeting_time_confirm");
    expect(task?.dueAt?.toISOString()).toBe(custom);
  });

  it("creates an order workflow from Korean customer 150-unit order", async () => {
    const repo = emptyRepo();
    const result = await processBusinessInput(repo, {
      rawText: "韩国客户下订单150台",
      source: "manual",
      occurredAt: baseDate
    });

    expect(result.orders[0]?.quantity).toBe(150);
    expect(result.orders[0]?.paymentStatus).toBe("awaiting_payment");
    expect(result.orders[0]?.missingFields).toContain("产品");
    expect(result.workflows[0]?.workflowType).toBe("order");
    expect(result.tasks[0]?.taskType).toBe("payment_follow_up");
  });

  it("links payment confirmation to the unique pending order", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, {
      rawText: "韩国客户下订单150台",
      source: "manual",
      occurredAt: baseDate
    });
    const result = await processBusinessInput(repo, {
      rawText: "付过了",
      source: "manual",
      occurredAt: new Date("2026-07-17T11:00:00+08:00")
    });

    expect(result.orders[0]?.paymentStatus).toBe("payment_confirmed");
    expect((await repo.listTasks()).some((task) => task.taskType === "order_ship")).toBe(true);
  });

  it("creates disambiguation when multiple pending orders are reasonable", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, { rawText: "韩国客户下订单150台", source: "manual", occurredAt: baseDate });
    await processBusinessInput(repo, { rawText: "巴西客户下订单200台", source: "manual", occurredAt: baseDate });
    const result = await processBusinessInput(repo, { rawText: "付过了", source: "manual", occurredAt: baseDate });

    expect(result.checkpoints[0]?.checkpointType).toBe("entity_select");
    expect((await repo.listOrders()).filter((order) => order.paymentStatus === "payment_confirmed")).toHaveLength(0);
  });

  it("counts paid orders into quarter and year stats after payment", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, { rawText: "韩国客户下订单150台", source: "manual", occurredAt: baseDate });
    await processBusinessInput(repo, { rawText: "付过了", source: "manual", occurredAt: baseDate });

    expect(paidQuantity(await repo.listOrders(), "quarter")).toBe(150);
    expect(paidQuantity(await repo.listOrders(), "year")).toBe(150);
  });

  it("creates a shipping task after payment", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, { rawText: "韩国客户下订单150台", source: "manual", occurredAt: baseDate });
    await processBusinessInput(repo, { rawText: "付过了", source: "manual", occurredAt: baseDate });

    expect((await repo.listTasks()).some((task) => task.taskType === "order_ship" && task.status === "Action Required")).toBe(true);
  });

  it("creates customer notification task after shipping", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, { rawText: "韩国客户下订单150台", source: "manual", occurredAt: baseDate });
    await processBusinessInput(repo, { rawText: "付过了", source: "manual", occurredAt: baseDate });
    await processBusinessInput(repo, { rawText: "韩国的150台已经发出了", source: "manual", occurredAt: baseDate });

    expect((await repo.listTasks()).some((task) => task.taskType === "customer_notification")).toBe(true);
  });

  it("creates delivery confirmation after order is shipped", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, { rawText: "韩国客户下订单150台", source: "manual", occurredAt: baseDate });
    await processBusinessInput(repo, { rawText: "付过了", source: "manual", occurredAt: baseDate });
    const result = await processBusinessInput(repo, { rawText: "韩国的150台已经发出了", source: "manual", occurredAt: baseDate });

    expect(result.orders[0]?.fulfillmentStatus).toBe("shipped");
    expect((await repo.listTasks()).some((task) => task.taskType === "delivery_confirm")).toBe(true);
  });

  it("preserves raw text and source for every input", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, {
      rawText: "韩国客户下订单150台",
      source: "whatsapp_web",
      sourceUrl: "https://web.whatsapp.example/message/1",
      occurredAt: baseDate
    });

    const event = (await repo.listEvents())[0];
    expect(event.rawText).toBe("韩国客户下订单150台");
    expect(event.source).toBe("whatsapp_web");
    expect(event.sourceUrl).toContain("whatsapp");
  });

  it("keeps checkpoint, task, workflow and order in repository after processing", async () => {
    const repo = emptyRepo();
    await processBusinessInput(repo, { rawText: "韩国客户下订单150台", source: "manual", occurredAt: baseDate });

    expect(await repo.listCheckpoints()).toHaveLength(1);
    expect(await repo.listTasks()).toHaveLength(1);
    expect(await repo.listWorkflows()).toHaveLength(1);
    expect(await repo.listOrders()).toHaveLength(1);
  });

  it("does not overwrite confirmed customer data with low-confidence input", async () => {
    const repo = emptyRepo();
    const confirmed = basicCustomer("ABC Trading");
    confirmed.aliases.push("ABC");
    await repo.createCustomer(confirmed);

    await processBusinessInput(repo, { rawText: "ABC客户下订单150台", source: "manual", occurredAt: baseDate });
    const customers = await repo.listCustomers();

    expect(customers).toHaveLength(1);
    expect(customers[0].companyName).toBe("ABC Trading");
    expect(customers[0].entityStatus).toBe("confirmed");
  });
});

function paidQuantity(orders: DbOrder[], scope: "quarter" | "year") {
  return orders
    .filter((order) => order.paymentStatus === "payment_confirmed")
    .filter((order) => {
      const date = order.paymentDate ?? order.orderDate;
      if (date.getFullYear() !== 2026) return false;
      return scope === "year" || Math.floor(date.getMonth() / 3) + 1 === 3;
    })
    .reduce((sum, order) => sum + (order.quantity ?? 0), 0);
}
