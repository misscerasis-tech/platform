import { addCalendarDays, addBusinessDays } from "@/lib/date-utils";
import { makeId } from "@/lib/id";
import { extractEntities, resolveContact, resolveCustomer } from "./entity-resolver";
import type {
  DbBusinessEvent,
  DbCheckpoint,
  DbContact,
  DbCustomer,
  DbMeeting,
  DbOrder,
  DbTask,
  DbWorkflowInstance,
  ProcessInput,
  ProcessResult
} from "./models";
import type { WorkflowRepository } from "./repository";

export async function processBusinessInput(repo: WorkflowRepository, input: ProcessInput): Promise<ProcessResult> {
  const occurredAt = input.occurredAt ?? new Date();
  const context = await repo.getContext(input.rawText);
  const extracted = extractEntities(input.rawText);
  const customerMatch = resolveCustomer(context, extracted);
  const contactMatch = resolveContact(context, extracted);
  const log = [
    `抽取实体：${JSON.stringify(extracted)}`,
    `客户匹配：${customerMatch.kind} ${customerMatch.reasons.join(" / ")}`,
    `联系人匹配：${contactMatch.kind} ${contactMatch.reasons.join(" / ")}`
  ];
  const eventType = classifyEvent(input.rawText);
  const event = await repo.createEvent(makeEvent(input, occurredAt, eventType, extracted, log));
  const result = createEmptyResult(event, log);

  if (eventType === "MEETING_INTENT_CREATED" || eventType === "FOLLOW_UP_REQUESTED") {
    await handleMeeting(repo, result, event, extracted, customerMatch.entity, contactMatch.entity);
  } else if (eventType === "ORDER_CREATED" || eventType === "ORDER_PAYMENT_CONFIRMED" || eventType === "ORDER_SHIPPED") {
    await handleOrder(repo, result, event, extracted);
  } else {
    const task = await repo.createTask(makeTask({
      name: "确认客户反馈并推进下一步",
      sourceEventId: event.id,
      priority: "P2",
      dueAt: addBusinessDays(event.occurredAt.toISOString(), 2)
    }));
    result.tasks.push(task);
    result.message = "已保存原始业务事件，并创建确认下一步任务。";
  }

  await repo.updateEvent(event.id, {
    relatedCustomerId:
      result.createdEntities.find((item) => item.type === "customer")?.id ??
      result.orders[0]?.customerId ??
      result.meetings[0]?.customerId ??
      result.tasks[0]?.relatedCustomerId ??
      event.relatedCustomerId,
    relatedContactId:
      result.createdEntities.find((item) => item.type === "contact")?.id ??
      result.meetings[0]?.contactId ??
      event.relatedContactId,
    relatedOrderId: result.orders[0]?.id ?? result.tasks[0]?.relatedOrderId ?? event.relatedOrderId,
    relatedMeetingId: result.meetings[0]?.id ?? result.tasks[0]?.relatedMeetingId ?? event.relatedMeetingId,
    workflowInstanceId: result.workflows[0]?.id ?? event.workflowInstanceId,
    relatedTaskId: result.tasks[0]?.id ?? event.relatedTaskId,
    requiresConfirmation: result.checkpoints.length > 0,
    confirmationQuestions: result.checkpoints.map((checkpoint) => checkpoint.prompt),
    processingLog: result.processingLog,
    status: "processed"
  });

  return result;
}

export async function respondToCheckpoint(
  repo: WorkflowRepository,
  checkpointId: string,
  response: { action: string; dateTime?: string; note?: string; snoozeUntil?: string }
) {
  const checkpoints = await repo.listCheckpoints();
  const checkpoint = checkpoints.find((item) => item.id === checkpointId);
  if (!checkpoint) throw new Error("Checkpoint not found");

  await repo.updateCheckpoint(checkpoint.id, { status: "completed", response: JSON.stringify(response) });
  const now = new Date();

  if (checkpoint.relatedMeetingId) {
    if (response.action === "confirmed_time" && response.dateTime) {
      const meeting = await repo.updateMeeting(checkpoint.relatedMeetingId, {
        scheduledAt: new Date(response.dateTime),
        status: "preparation_required",
        missingFields: []
      });
      const contactName = (await repo.listContacts()).find((contact) => contact.id === meeting.contactId)?.name ?? "客户";
      const tasks = await repo.listTasks();
      const confirmTask = tasks.find((task) => task.relatedMeetingId === meeting.id && task.taskType === "meeting_time_confirm");
      if (confirmTask) await repo.updateTask(confirmTask.id, { status: "Completed" });
      const prepTask = await repo.createTask(makeTask({
        name: `准备 ${contactName} 会议材料`,
        relatedMeetingId: meeting.id,
        workflowInstanceId: meeting.workflowInstanceId,
        priority: "P1",
        taskType: "meeting_prepare",
        dueAt: addCalendarDays(response.dateTime, -1),
        sourceEventId: checkpoint.sourceEventId ?? undefined
      }));
      const noteTask = await repo.createTask(makeTask({
        name: "会议结束后补充会议纪要",
        relatedMeetingId: meeting.id,
        workflowInstanceId: meeting.workflowInstanceId,
        priority: "P1",
        taskType: "meeting_notes",
        dueAt: addCalendarDays(response.dateTime, 1),
        sourceEventId: checkpoint.sourceEventId ?? undefined
      }));
      return { checkpoint, meeting, tasks: [prepTask, noteTask] };
    }

    if (response.action === "not_confirmed") {
      const tasks = await repo.listTasks();
      const task = tasks.find((item) => item.relatedMeetingId === checkpoint.relatedMeetingId && item.taskType === "meeting_time_confirm");
      const dueAt = response.snoozeUntil ? new Date(response.snoozeUntil) : new Date(addCalendarDays(now.toISOString(), 3));
      if (task) await repo.updateTask(task.id, { dueAt, snoozedUntil: dueAt, history: [...task.history, `延后提醒到 ${dueAt.toISOString()}`] });
      return { checkpoint, task };
    }
  }

  return { checkpoint };
}

async function handleMeeting(
  repo: WorkflowRepository,
  result: ProcessResult,
  event: DbBusinessEvent,
  extracted: ReturnType<typeof extractEntities>,
  matchedCustomer: DbCustomer | null,
  matchedContact: DbContact | null
) {
  const fallbackContactName = extractFallbackMention(event.rawText) ?? "待确认对象";
  const customer = matchedCustomer ?? await createProvisionalCustomer(repo, result, event, extracted.customerName ?? extracted.countryName ?? "客户待关联", ["客户关系"]);
  const contact = matchedContact ?? await createProvisionalContact(repo, result, event, extracted.contactName ?? fallbackContactName, customer.id);
  const existing = (await repo.listMeetings()).find((meeting) => meeting.contactId === contact.id && ["intent_created", "time_pending"].includes(meeting.status));

  if (existing) {
    const checkpoint = await repo.createCheckpoint(makeCheckpoint({
      checkpointType: "workflow_status",
      prompt: `你之前计划与 ${contact.name} 安排会议，目前仍未记录已确认的会议时间。会议是否已经约定成功？`,
      options: ["已确认时间", "尚未确认", "取消会议", "暂时搁置"],
      relatedCustomerId: customer.id,
      relatedMeetingId: existing.id,
      workflowInstanceId: existing.workflowInstanceId,
      sourceEventId: event.id
    }));
    result.checkpoints.push(checkpoint);
    result.meetings.push(existing);
    result.message = `已关联到之前与 ${contact.name} 的未确认会议，并创建状态确认。`;
    return;
  }

  const workflow = await repo.createWorkflow(makeWorkflow({
    workflowType: "meeting",
    status: "active",
    relatedCustomerId: customer.id,
    relatedContactId: contact.id,
    sourceEventId: event.id,
    context: { dateHint: extracted.dateHint }
  }));
  const meeting = await repo.createMeeting(makeMeeting({
    customerId: customer.id,
    contactId: contact.id,
    status: "time_pending",
    intentText: event.rawText,
    sourceEventId: event.id,
    workflowInstanceId: workflow.id,
    missingFields: ["具体会议时间"]
  }));
  await repo.updateWorkflow(workflow.id, { relatedMeetingId: meeting.id });
  const task = await repo.createTask(makeTask({
    name: `确认与 ${contact.name} 的会议时间`,
    relatedCustomerId: customer.id,
    relatedMeetingId: meeting.id,
    workflowInstanceId: workflow.id,
    taskType: "meeting_time_confirm",
    priority: "P1",
    dueAt: addCalendarDays(event.occurredAt.toISOString(), 3),
    sourceEventId: event.id
  }));
  const checkpoint = await repo.createCheckpoint(makeCheckpoint({
    checkpointType: "date_time",
    prompt: `请确认与 ${contact.name} 的具体会议时间`,
    options: ["已确认时间", "尚未确认", "取消会议", "暂时搁置"],
    relatedCustomerId: customer.id,
    relatedMeetingId: meeting.id,
    relatedTaskId: task.id,
    workflowInstanceId: workflow.id,
    sourceEventId: event.id
  }));
  result.workflows.push(workflow);
  result.meetings.push(meeting);
  result.tasks.push(task);
  result.checkpoints.push(checkpoint);
  result.message = `已创建 ${customer.companyName} 客户和联系人 ${contact.name}，并暂时将其标记为决策人。已创建会议事项，目前等待确认具体时间。`;
}

async function handleOrder(repo: WorkflowRepository, result: ProcessResult, event: DbBusinessEvent, extracted: ReturnType<typeof extractEntities>) {
  if (event.eventType === "ORDER_PAYMENT_CONFIRMED") {
    const pending = (await repo.listOrders()).filter((order) => order.paymentStatus === "awaiting_payment");
    const likelyOrder = chooseLikelyPendingOrder(pending, event);
    if (likelyOrder) {
      const order = await repo.updateOrder(likelyOrder.id, { paymentStatus: "payment_confirmed", paymentDate: event.occurredAt, fulfillmentStatus: "ready_to_ship" });
      await completeOrderTasks(repo, order.id, "payment_follow_up");
      const task = await repo.createTask(makeTask({
        name: "安排订单出货",
        relatedOrderId: order.id,
        relatedCustomerId: order.customerId,
        taskType: "order_ship",
        priority: "P0",
        dueAt: addBusinessDays(event.occurredAt.toISOString(), 2),
        sourceEventId: event.id
      }));
      const checkpoint = await repo.createCheckpoint(makeCheckpoint({
        checkpointType: "missing_field",
        prompt: "订单已确认付款，请补充预计发货时间。",
        options: ["今天", "明天", "3天内", "自定义"],
        relatedOrderId: order.id,
        relatedTaskId: task.id,
        sourceEventId: event.id
      }));
      result.orders.push(order);
      result.tasks.push(task);
      result.checkpoints.push(checkpoint);
      result.message = "已关联唯一待付款订单，记录付款并创建出货任务。";
      return;
    }

    const checkpoint = await repo.createCheckpoint(makeCheckpoint({
      checkpointType: "entity_select",
      prompt: "存在多笔待付款订单，请选择本次付款对应的订单。",
      options: pending.slice(0, 5).map((order) => `${order.id} / ${order.quantity ?? "数量待确认"}台`),
      sourceEventId: event.id,
      payload: { orderIds: pending.slice(0, 5).map((order) => order.id) }
    }));
    result.checkpoints.push(checkpoint);
    result.message = "存在多笔待付款订单，已创建订单消歧确认。";
    return;
  }

  if (event.eventType === "ORDER_SHIPPED") {
    const orders = await repo.listOrders();
    const context = await repo.getContext(event.rawText);
    const customerMatch = resolveCustomer(context, extracted);
    const order =
      orders.find((item) => item.customerId === customerMatch.entity?.id && item.quantity === extracted.quantity && item.paymentStatus !== "cancelled") ??
      orders.find((item) => item.quantity === extracted.quantity && item.paymentStatus !== "cancelled") ??
      orders.find((item) => item.customerId === customerMatch.entity?.id && item.paymentStatus === "payment_confirmed") ??
      orders.find((item) => item.paymentStatus === "payment_confirmed");
    const shippedOrder = order
      ? await repo.updateOrder(order.id, { fulfillmentStatus: "shipped", shipmentDate: event.occurredAt, missingFields: ["物流单号"] })
      : await repo.createOrder(makeOrder({ orderDate: event.occurredAt, quantity: extracted.quantity, fulfillmentStatus: "shipped", paymentStatus: "awaiting_payment", sourceEventId: event.id, missingFields: ["客户", "产品", "物流单号"] }));
    const notifyTask = await repo.createTask(makeTask({
      name: "通知客户订单已发货",
      relatedOrderId: shippedOrder.id,
      relatedCustomerId: shippedOrder.customerId,
      taskType: "customer_notification",
      priority: "P1",
      dueAt: addBusinessDays(event.occurredAt.toISOString(), 1),
      sourceEventId: event.id
    }));
    const deliveryTask = await repo.createTask(makeTask({
      name: "确认客户是否签收订单",
      relatedOrderId: shippedOrder.id,
      relatedCustomerId: shippedOrder.customerId,
      taskType: "delivery_confirm",
      priority: "P1",
      dueAt: addCalendarDays(event.occurredAt.toISOString(), 7),
      sourceEventId: event.id
    }));
    const checkpoint = await repo.createCheckpoint(makeCheckpoint({
      checkpointType: "missing_field",
      prompt: "订单已发货，请补充物流单号，并确认是否已经同步客户。",
      options: ["已通知客户", "尚未通知", "补充物流单号"],
      relatedOrderId: shippedOrder.id,
      relatedTaskId: notifyTask.id,
      sourceEventId: event.id
    }));
    result.orders.push(shippedOrder);
    result.tasks.push(notifyTask, deliveryTask);
    result.checkpoints.push(checkpoint);
    result.message = "已更新订单为已发货，创建客户通知任务和签收确认任务。";
    return;
  }

  const context = await repo.getContext(event.rawText);
  const customerMatch = resolveCustomer(context, extracted);
  const customer = customerMatch.entity ?? await createProvisionalCustomer(repo, result, event, extracted.customerName ?? extracted.countryName ?? "客户待关联", ["正式客户名称", "产品"]);
  const workflow = await repo.createWorkflow(makeWorkflow({ workflowType: "order", status: "active", relatedCustomerId: customer.id, sourceEventId: event.id }));
  const order = await repo.createOrder(makeOrder({
    customerId: customer.id,
    orderDate: event.occurredAt,
    quantity: extracted.quantity,
    paymentStatus: "awaiting_payment",
    fulfillmentStatus: "details_pending",
    sourceEventId: event.id,
    workflowInstanceId: workflow.id,
    missingFields: ["产品", "单价", "付款时间"]
  }));
  await repo.updateWorkflow(workflow.id, { relatedOrderId: order.id });
  const task = await repo.createTask(makeTask({
    name: "跟进订单付款",
    relatedCustomerId: customer.id,
    relatedOrderId: order.id,
    workflowInstanceId: workflow.id,
    taskType: "payment_follow_up",
    priority: "P1",
    dueAt: addBusinessDays(event.occurredAt.toISOString(), 3),
    sourceEventId: event.id
  }));
  const checkpoint = await repo.createCheckpoint(makeCheckpoint({
    checkpointType: "missing_field",
    prompt: "订单已创建，请补充产品、单价和预计付款时间。",
    options: ["补充产品", "补充单价", "补充付款时间"],
    relatedCustomerId: customer.id,
    relatedOrderId: order.id,
    relatedTaskId: task.id,
    workflowInstanceId: workflow.id,
    sourceEventId: event.id
  }));
  result.workflows.push(workflow);
  result.orders.push(order);
  result.tasks.push(task);
  result.checkpoints.push(checkpoint);
  result.message = `${customer.companyName} 已创建临时订单 ${extracted.quantity ?? ""} 台，当前等待付款，未计入已付款统计。`;
}

function classifyEvent(rawText: string) {
  if (/付过了|已付款|付款了|款已/.test(rawText)) return "ORDER_PAYMENT_CONFIRMED";
  if (/发出|发货|已发/.test(rawText) && /台|订单/.test(rawText)) return "ORDER_SHIPPED";
  if (/下订单|订单|订了|采购/.test(rawText) && /\d+\s*台/.test(rawText)) return "ORDER_CREATED";
  if (/会议|约会|约\s*[A-Za-z]|见面/.test(rawText)) return /跟进/.test(rawText) ? "FOLLOW_UP_REQUESTED" : "MEETING_INTENT_CREATED";
  return "FOLLOW_UP_REQUESTED";
}

function extractFallbackMention(rawText: string) {
  const patterns = [
    /(?:联系|找|跟进)\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20})(?:，|,|。|\.|\s|$)/i,
    /和\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20})\s*(?:约|会议|见面)/i,
    /约(?!会)\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20}?)(?:会议|见面|，|,|\s|$)/i
  ];
  for (const pattern of patterns) {
    const match = rawText.match(pattern);
    const cleaned = match?.[1]?.replace(/下周|约|联系|找|跟进|会议|见面|具体时间/g, "").trim();
    if (cleaned) return cleaned;
  }
  return undefined;
}

function makeEvent(input: ProcessInput, occurredAt: Date, eventType: string, parsedEntities: unknown, log: string[]): DbBusinessEvent {
  const now = new Date();
  return {
    id: makeId("evt"),
    eventType,
    rawText: input.rawText,
    source: input.source ?? "manual",
    sourceUrl: input.sourceUrl,
    occurredAt,
    capturedAt: now,
    parsedEntities: parsedEntities as Record<string, unknown>,
    confidence: 0.76,
    requiresConfirmation: false,
    confirmationQuestions: [],
    status: "captured",
    createdBy: "user",
    processingLog: log,
    createdAt: now,
    updatedAt: now
  };
}

function createEmptyResult(event: DbBusinessEvent, log: string[]): ProcessResult {
  return { message: "已处理", event, createdEntities: [], updatedEntities: [], tasks: [], checkpoints: [], workflows: [], meetings: [], orders: [], processingLog: [...log] };
}

async function createProvisionalCustomer(repo: WorkflowRepository, result: ProcessResult, event: DbBusinessEvent, name: string, missingFields: string[]) {
  const customer = await repo.createCustomer({
    id: makeId("cus"),
    companyName: name,
    countryId: null,
    entityStatus: "provisional",
    sourceEventId: event.id,
    confidence: 0.55,
    aliases: [name],
    missingFields,
    confirmedAt: null,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  result.createdEntities.push({ type: "customer", id: customer.id, name: customer.companyName, status: customer.entityStatus });
  return customer;
}

async function createProvisionalContact(repo: WorkflowRepository, result: ProcessResult, event: DbBusinessEvent, name: string, customerId: string) {
  const contact = await repo.createContact({
    id: makeId("con"),
    name,
    customerId,
    role: "Owner",
    decisionRole: "Decision Maker",
    entityStatus: "provisional",
    sourceEventId: event.id,
    confidence: 0.6,
    aliases: [name],
    missingFields: ["联系方式"],
    countryId: null,
    confirmedAt: null,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  result.createdEntities.push({ type: "contact", id: contact.id, name: contact.name, status: contact.entityStatus });
  return contact;
}

function makeWorkflow(input: Partial<DbWorkflowInstance>): DbWorkflowInstance {
  const now = new Date();
  return { id: makeId("wf"), workflowType: "general", status: "active", context: {}, createdAt: now, updatedAt: now, ...input };
}

function makeMeeting(input: Partial<DbMeeting>): DbMeeting {
  const now = new Date();
  return { id: makeId("mtg"), status: "intent_created", intentText: "", missingFields: [], createdAt: now, updatedAt: now, ...input };
}

function makeOrder(input: Partial<DbOrder>): DbOrder {
  const now = new Date();
  return { id: makeId("ord"), orderDate: now, currency: "USD", paymentStatus: "awaiting_payment", fulfillmentStatus: "reported", missingFields: [], createdAt: now, updatedAt: now, ...input };
}

function makeTask(input: { name: string; sourceEventId?: string; priority?: string; dueAt?: string | Date; taskType?: string; relatedCustomerId?: string | null; relatedOrderId?: string | null; relatedMeetingId?: string | null; workflowInstanceId?: string | null; relatedProjectId?: string | null }): DbTask {
  const now = new Date();
  const dueAt = input.dueAt ? new Date(input.dueAt) : null;
  return {
    id: makeId("tsk"),
    name: input.name,
    relatedProjectId: input.relatedProjectId,
    relatedCustomerId: input.relatedCustomerId,
    relatedOrderId: input.relatedOrderId,
    relatedMeetingId: input.relatedMeetingId,
    workflowInstanceId: input.workflowInstanceId,
    taskType: input.taskType ?? "follow_up",
    status: "Action Required",
    priority: input.priority ?? "P2",
    dueAt,
    suggestedDueAt: dueAt,
    hardDeadline: input.priority === "P0" ? dueAt : null,
    reminderLevel: input.priority === "P0" ? "Risk Alert" : "Important",
    reminderReason: "由业务事件自动生成",
    timezone: "Asia/Shanghai",
    sourceEventId: input.sourceEventId,
    history: [],
    createdAt: now,
    updatedAt: now
  };
}

function makeCheckpoint(input: Partial<DbCheckpoint> & { prompt: string; checkpointType: string }): DbCheckpoint {
  const now = new Date();
  return { id: makeId("chk"), status: "open", options: [], payload: {}, createdAt: now, updatedAt: now, ...input };
}

async function completeOrderTasks(repo: WorkflowRepository, orderId: string, taskType: string) {
  const tasks = await repo.listTasks();
  for (const task of tasks.filter((item) => item.relatedOrderId === orderId && item.taskType === taskType)) {
    await repo.updateTask(task.id, { status: "Completed" });
  }
}

function chooseLikelyPendingOrder(pending: DbOrder[], event: DbBusinessEvent) {
  if (pending.length === 1) return pending[0];
  const userCreated = pending
    .filter((order) => order.sourceEventId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  if (userCreated.length === 1) return userCreated[0];

  if (userCreated.length > 1) {
    const [first, second] = userCreated;
    const firstDistance = Math.abs(event.occurredAt.getTime() - first.createdAt.getTime());
    const secondDistance = Math.abs(event.occurredAt.getTime() - second.createdAt.getTime());
    if (firstDistance < 24 * 60 * 60 * 1000 && firstDistance + 60 * 60 * 1000 < secondDistance) return first;
  }

  return null;
}
