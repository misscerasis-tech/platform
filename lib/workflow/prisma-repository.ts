import { prisma } from "@/lib/prisma";
import { parseJsonArray, parseJsonObject, toJson } from "@/lib/json";
import { makeId } from "@/lib/id";
import type {
  DbBusinessEvent,
  DbCheckpoint,
  DbContact,
  DbCustomer,
  DbMeeting,
  DbOrder,
  DbProject,
  DbTask,
  DbWorkflowInstance,
  EntityStatus,
  WorkflowContext
} from "./models";
import type { WorkflowRepository } from "./repository";

type Row = Record<string, unknown>;

export class PrismaWorkflowRepository implements WorkflowRepository {
  async listCustomers() {
    const rows = await prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200 });
    return rows.map(customerFromRow);
  }

  async listContacts() {
    const rows = await prisma.contact.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200 });
    return rows.map(contactFromRow);
  }

  async listProjects() {
    const rows = await prisma.project.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200 });
    return rows.map(projectFromRow);
  }

  async listTasks() {
    const rows = await prisma.task.findMany({ where: { deletedAt: null }, orderBy: [{ status: "asc" }, { dueAt: "asc" }] });
    return rows.map(taskFromRow);
  }

  async listOrders() {
    const rows = await prisma.orderRecord.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 300 });
    return rows.map(orderFromRow);
  }

  async listMeetings() {
    const rows = await prisma.meeting.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200 });
    return rows.map(meetingFromRow);
  }

  async listCheckpoints() {
    const rows = await prisma.checkpoint.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200 });
    return rows.map(checkpointFromRow);
  }

  async listEvents() {
    const rows = await prisma.businessEvent.findMany({ where: { deletedAt: null }, orderBy: { capturedAt: "desc" }, take: 300 });
    return rows.map(eventFromRow);
  }

  async listWorkflows() {
    const rows = await prisma.workflowInstance.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 200 });
    return rows.map(workflowFromRow);
  }

  async getContext(): Promise<WorkflowContext> {
    const [recentEvents, recentCustomers, recentContacts, openTasks, activeWorkflows, pendingOrders, pendingMeetings, provisionalCustomers] =
      await Promise.all([
        prisma.businessEvent.findMany({ where: { deletedAt: null }, orderBy: { capturedAt: "desc" }, take: 8 }),
        prisma.customer.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 12 }),
        prisma.contact.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 12 }),
        prisma.task.findMany({ where: { deletedAt: null, NOT: { status: { in: ["Completed", "Cancelled"] } } }, orderBy: { dueAt: "asc" }, take: 30 }),
        prisma.workflowInstance.findMany({ where: { deletedAt: null, NOT: { status: { in: ["closed", "cancelled"] } } }, orderBy: { updatedAt: "desc" }, take: 30 }),
        prisma.orderRecord.findMany({ where: { deletedAt: null, paymentStatus: "awaiting_payment" }, orderBy: { updatedAt: "desc" }, take: 30 }),
        prisma.meeting.findMany({ where: { deletedAt: null, status: { in: ["intent_created", "time_pending"] } }, orderBy: { updatedAt: "desc" }, take: 30 }),
        prisma.customer.findMany({ where: { deletedAt: null, NOT: { entityStatus: "confirmed" } }, orderBy: { updatedAt: "desc" }, take: 20 })
      ]);

    return {
      recentEvents: recentEvents.map(eventFromRow),
      recentCustomers: recentCustomers.map(customerFromRow),
      recentContacts: recentContacts.map(contactFromRow),
      openTasks: openTasks.map(taskFromRow),
      activeWorkflows: activeWorkflows.map(workflowFromRow),
      pendingOrders: pendingOrders.map(orderFromRow),
      pendingMeetings: pendingMeetings.map(meetingFromRow),
      provisionalCustomers: provisionalCustomers.map(customerFromRow)
    };
  }

  async createEvent(event: DbBusinessEvent) {
    await prisma.businessEvent.create({ data: serializeEvent(event) });
    await audit("BusinessEvent", event.id, "create", null, event, event.id);
    return event;
  }

  async updateEvent(id: string, patch: Partial<DbBusinessEvent>) {
    const before = await prisma.businessEvent.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.businessEvent.update({ where: { id }, data: serializeEventPatch(patch) });
    await audit("BusinessEvent", id, "update", before, updated, patch.id ?? id);
    return eventFromRow(updated);
  }

  async createCustomer(customer: DbCustomer) {
    await prisma.customer.create({ data: serializeCustomer(customer) });
    await audit("Customer", customer.id, "create", null, customer, customer.sourceEventId);
    return customer;
  }

  async updateCustomer(id: string, patch: Partial<DbCustomer>) {
    const before = await prisma.customer.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.customer.update({ where: { id }, data: serializeCustomerPatch(patch) });
    await audit("Customer", id, "update", before, updated, patch.sourceEventId);
    return customerFromRow(updated);
  }

  async createContact(contact: DbContact) {
    await prisma.contact.create({ data: serializeContact(contact) });
    await audit("Contact", contact.id, "create", null, contact, contact.sourceEventId);
    return contact;
  }

  async updateContact(id: string, patch: Partial<DbContact>) {
    const before = await prisma.contact.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.contact.update({ where: { id }, data: serializeContactPatch(patch) });
    await audit("Contact", id, "update", before, updated, patch.sourceEventId);
    return contactFromRow(updated);
  }

  async createProject(project: DbProject) {
    await prisma.project.create({ data: serializeProject(project) });
    await audit("Project", project.id, "create", null, project, project.sourceEventId);
    return project;
  }

  async createTask(task: DbTask) {
    await prisma.task.create({ data: serializeTask(task) });
    await audit("Task", task.id, "create", null, task, task.sourceEventId);
    return task;
  }

  async updateTask(id: string, patch: Partial<DbTask>) {
    const before = await prisma.task.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.task.update({ where: { id }, data: serializeTaskPatch(patch) });
    await audit("Task", id, "update", before, updated, patch.sourceEventId);
    return taskFromRow(updated);
  }

  async createWorkflow(workflow: DbWorkflowInstance) {
    await prisma.workflowInstance.create({ data: serializeWorkflow(workflow) });
    await audit("WorkflowInstance", workflow.id, "create", null, workflow, workflow.sourceEventId);
    return workflow;
  }

  async updateWorkflow(id: string, patch: Partial<DbWorkflowInstance>) {
    const before = await prisma.workflowInstance.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.workflowInstance.update({ where: { id }, data: serializeWorkflowPatch(patch) });
    await audit("WorkflowInstance", id, "update", before, updated, patch.sourceEventId);
    return workflowFromRow(updated);
  }

  async createMeeting(meeting: DbMeeting) {
    await prisma.meeting.create({ data: serializeMeeting(meeting) });
    await audit("Meeting", meeting.id, "create", null, meeting, meeting.sourceEventId);
    return meeting;
  }

  async updateMeeting(id: string, patch: Partial<DbMeeting>) {
    const before = await prisma.meeting.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.meeting.update({ where: { id }, data: serializeMeetingPatch(patch) });
    await audit("Meeting", id, "update", before, updated, patch.sourceEventId);
    return meetingFromRow(updated);
  }

  async createOrder(order: DbOrder) {
    await prisma.orderRecord.create({ data: serializeOrder(order) });
    await audit("OrderRecord", order.id, "create", null, order, order.sourceEventId);
    return order;
  }

  async updateOrder(id: string, patch: Partial<DbOrder>) {
    const before = await prisma.orderRecord.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.orderRecord.update({ where: { id }, data: serializeOrderPatch(patch) });
    await audit("OrderRecord", id, "update", before, updated, patch.sourceEventId);
    return orderFromRow(updated);
  }

  async createCheckpoint(checkpoint: DbCheckpoint) {
    await prisma.checkpoint.create({ data: serializeCheckpoint(checkpoint) });
    await audit("Checkpoint", checkpoint.id, "create", null, checkpoint, checkpoint.sourceEventId);
    return checkpoint;
  }

  async updateCheckpoint(id: string, patch: Partial<DbCheckpoint>) {
    const before = await prisma.checkpoint.findUniqueOrThrow({ where: { id } });
    const updated = await prisma.checkpoint.update({ where: { id }, data: serializeCheckpointPatch(patch) });
    await audit("Checkpoint", id, "update", before, updated, patch.sourceEventId);
    return checkpointFromRow(updated);
  }
}

function customerFromRow(row: Row): DbCustomer {
  return {
    id: stringValue(row.id),
    companyName: stringValue(row.companyName),
    countryId: nullableString(row.countryId),
    entityStatus: entityStatus(row.entityStatus),
    sourceEventId: nullableString(row.sourceEventId),
    confidence: numberValue(row.confidence),
    aliases: parseJsonArray<string>(nullableString(row.aliases)),
    missingFields: parseJsonArray<string>(nullableString(row.missingFields)),
    confirmedAt: nullableDate(row.confirmedAt),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function contactFromRow(row: Row): DbContact {
  return {
    id: stringValue(row.id),
    name: stringValue(row.name),
    customerId: nullableString(row.customerId),
    countryId: nullableString(row.countryId),
    role: nullableString(row.role),
    decisionRole: nullableString(row.decisionRole),
    entityStatus: entityStatus(row.entityStatus),
    sourceEventId: nullableString(row.sourceEventId),
    confidence: numberValue(row.confidence),
    aliases: parseJsonArray<string>(nullableString(row.aliases)),
    missingFields: parseJsonArray<string>(nullableString(row.missingFields)),
    confirmedAt: nullableDate(row.confirmedAt),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function projectFromRow(row: Row): DbProject {
  return {
    id: stringValue(row.id),
    name: stringValue(row.name),
    customerId: nullableString(row.customerId),
    countryId: nullableString(row.countryId),
    productId: nullableString(row.productId),
    currentStage: stringValue(row.currentStage),
    entityStatus: entityStatus(row.entityStatus),
    sourceEventId: nullableString(row.sourceEventId),
    confidence: numberValue(row.confidence),
    aliases: parseJsonArray<string>(nullableString(row.aliases)),
    missingFields: parseJsonArray<string>(nullableString(row.missingFields)),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function eventFromRow(row: Row): DbBusinessEvent {
  return {
    id: stringValue(row.id),
    eventType: stringValue(row.eventType),
    rawText: stringValue(row.rawText),
    source: stringValue(row.source),
    sourceUrl: nullableString(row.sourceUrl),
    occurredAt: dateValue(row.occurredAt),
    capturedAt: dateValue(row.capturedAt),
    parsedEntities: parseJsonObject(nullableString(row.parsedEntities)),
    confidence: numberValue(row.confidence),
    relatedCustomerId: nullableString(row.relatedCustomerId),
    relatedContactId: nullableString(row.relatedContactId),
    relatedProjectId: nullableString(row.relatedProjectId),
    relatedOrderId: nullableString(row.relatedOrderId),
    relatedMeetingId: nullableString(row.relatedMeetingId),
    relatedTaskId: nullableString(row.relatedTaskId),
    workflowInstanceId: nullableString(row.workflowInstanceId),
    requiresConfirmation: Boolean(row.requiresConfirmation),
    confirmationQuestions: parseJsonArray<string>(nullableString(row.confirmationQuestions)),
    status: stringValue(row.status),
    createdBy: stringValue(row.createdBy),
    processingLog: parseJsonArray<string>(nullableString(row.processingLog)),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function taskFromRow(row: Row): DbTask {
  return {
    id: stringValue(row.id),
    name: stringValue(row.name),
    relatedProjectId: nullableString(row.relatedProjectId),
    relatedCustomerId: nullableString(row.relatedCustomerId),
    relatedOrderId: nullableString(row.relatedOrderId),
    relatedMeetingId: nullableString(row.relatedMeetingId),
    workflowInstanceId: nullableString(row.workflowInstanceId),
    taskType: stringValue(row.taskType),
    status: stringValue(row.status),
    priority: stringValue(row.priority),
    dueAt: nullableDate(row.dueAt),
    suggestedDueAt: nullableDate(row.suggestedDueAt),
    hardDeadline: nullableDate(row.hardDeadline),
    snoozedUntil: nullableDate(row.snoozedUntil),
    recurrence: nullableString(row.recurrence),
    reminderLevel: stringValue(row.reminderLevel),
    reminderReason: nullableString(row.reminderReason),
    timezone: nullableString(row.timezone),
    sourceEventId: nullableString(row.sourceEventId),
    history: parseJsonArray<string>(nullableString(row.history)),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function workflowFromRow(row: Row): DbWorkflowInstance {
  return {
    id: stringValue(row.id),
    workflowType: stringValue(row.workflowType),
    status: stringValue(row.status),
    relatedCustomerId: nullableString(row.relatedCustomerId),
    relatedContactId: nullableString(row.relatedContactId),
    relatedProjectId: nullableString(row.relatedProjectId),
    relatedOrderId: nullableString(row.relatedOrderId),
    relatedMeetingId: nullableString(row.relatedMeetingId),
    sourceEventId: nullableString(row.sourceEventId),
    context: parseJsonObject(nullableString(row.context)),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function meetingFromRow(row: Row): DbMeeting {
  return {
    id: stringValue(row.id),
    customerId: nullableString(row.customerId),
    contactId: nullableString(row.contactId),
    projectId: nullableString(row.projectId),
    status: stringValue(row.status),
    intentText: stringValue(row.intentText),
    scheduledAt: nullableDate(row.scheduledAt),
    timezone: nullableString(row.timezone),
    sourceEventId: nullableString(row.sourceEventId),
    workflowInstanceId: nullableString(row.workflowInstanceId),
    missingFields: parseJsonArray<string>(nullableString(row.missingFields)),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function orderFromRow(row: Row): DbOrder {
  return {
    id: stringValue(row.id),
    customerId: nullableString(row.customerId),
    projectId: nullableString(row.projectId),
    productId: nullableString(row.productId),
    orderDate: dateValue(row.orderDate),
    quantity: nullableNumber(row.quantity),
    unitPrice: nullableNumber(row.unitPrice),
    currency: stringValue(row.currency) || "USD",
    totalAmount: nullableNumber(row.totalAmount),
    paymentTerms: nullableString(row.paymentTerms),
    expectedPaymentDate: nullableDate(row.expectedPaymentDate),
    paymentStatus: stringValue(row.paymentStatus),
    paymentDate: nullableDate(row.paymentDate),
    fulfillmentStatus: stringValue(row.fulfillmentStatus),
    shipmentDate: nullableDate(row.shipmentDate),
    trackingNumber: nullableString(row.trackingNumber),
    customerNotifiedAt: nullableDate(row.customerNotifiedAt),
    deliveryDate: nullableDate(row.deliveryDate),
    sourceEventId: nullableString(row.sourceEventId),
    workflowInstanceId: nullableString(row.workflowInstanceId),
    missingFields: parseJsonArray<string>(nullableString(row.missingFields)),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function checkpointFromRow(row: Row): DbCheckpoint {
  return {
    id: stringValue(row.id),
    checkpointType: stringValue(row.checkpointType),
    status: stringValue(row.status),
    prompt: stringValue(row.prompt),
    options: parseJsonArray<string>(nullableString(row.options)),
    relatedCustomerId: nullableString(row.relatedCustomerId),
    relatedOrderId: nullableString(row.relatedOrderId),
    relatedMeetingId: nullableString(row.relatedMeetingId),
    relatedTaskId: nullableString(row.relatedTaskId),
    workflowInstanceId: nullableString(row.workflowInstanceId),
    sourceEventId: nullableString(row.sourceEventId),
    dueAt: nullableDate(row.dueAt),
    payload: parseJsonObject(nullableString(row.payload)),
    response: nullableString(row.response),
    createdAt: dateValue(row.createdAt),
    updatedAt: dateValue(row.updatedAt),
    deletedAt: nullableDate(row.deletedAt)
  };
}

function serializeEvent(event: DbBusinessEvent) {
  return {
    ...event,
    parsedEntities: toJson(event.parsedEntities),
    confirmationQuestions: toJson(event.confirmationQuestions),
    processingLog: toJson(event.processingLog)
  };
}

function serializeEventPatch(patch: Partial<DbBusinessEvent>) {
  return jsonPatch(patch, ["parsedEntities"], ["confirmationQuestions", "processingLog"]);
}

function serializeCustomer(customer: DbCustomer) {
  return {
    ...customer,
    aliases: toJson(customer.aliases),
    missingFields: toJson(customer.missingFields)
  };
}

function serializeCustomerPatch(patch: Partial<DbCustomer>) {
  return jsonPatch(patch, [], ["aliases", "missingFields"]);
}

function serializeContact(contact: DbContact) {
  return {
    ...contact,
    aliases: toJson(contact.aliases),
    missingFields: toJson(contact.missingFields)
  };
}

function serializeContactPatch(patch: Partial<DbContact>) {
  return jsonPatch(patch, [], ["aliases", "missingFields"]);
}

function serializeProject(project: DbProject) {
  return {
    ...project,
    aliases: toJson(project.aliases),
    missingFields: toJson(project.missingFields)
  };
}

function serializeTask(task: DbTask) {
  return { ...task, history: toJson(task.history) };
}

function serializeTaskPatch(patch: Partial<DbTask>) {
  return jsonPatch(patch, [], ["history"]);
}

function serializeWorkflow(workflow: DbWorkflowInstance) {
  return { ...workflow, context: toJson(workflow.context) };
}

function serializeWorkflowPatch(patch: Partial<DbWorkflowInstance>) {
  return jsonPatch(patch, ["context"], []);
}

function serializeMeeting(meeting: DbMeeting) {
  return { ...meeting, missingFields: toJson(meeting.missingFields) };
}

function serializeMeetingPatch(patch: Partial<DbMeeting>) {
  return jsonPatch(patch, [], ["missingFields"]);
}

function serializeOrder(order: DbOrder) {
  return { ...order, missingFields: toJson(order.missingFields) };
}

function serializeOrderPatch(patch: Partial<DbOrder>) {
  return jsonPatch(patch, [], ["missingFields"]);
}

function serializeCheckpoint(checkpoint: DbCheckpoint) {
  return {
    ...checkpoint,
    options: toJson(checkpoint.options),
    payload: toJson(checkpoint.payload)
  };
}

function serializeCheckpointPatch(patch: Partial<DbCheckpoint>) {
  return jsonPatch(patch, ["payload"], ["options"]);
}

function jsonPatch(patch: object, objectKeys: string[], arrayKeys: string[]) {
  const result: Record<string, unknown> = { ...patch };
  for (const key of objectKeys) {
    if (key in result) result[key] = toJson(result[key]);
  }
  for (const key of arrayKeys) {
    if (key in result) result[key] = toJson(result[key]);
  }
  delete result.id;
  delete result.createdAt;
  return result;
}

async function audit(entityType: string, entityId: string, action: string, beforeValue: unknown, afterValue: unknown, sourceEventId?: string | null) {
  await prisma.auditLog.create({
    data: {
      id: makeId("aud"),
      entityType,
      entityId,
      action,
      beforeValue: beforeValue ? toJson(beforeValue) : null,
      afterValue: afterValue ? toJson(afterValue) : null,
      sourceEventId: sourceEventId ?? null
    }
  });
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function nullableString(value: unknown) {
  return typeof value === "string" ? value : null;
}

function numberValue(value: unknown) {
  return typeof value === "number" ? value : 0;
}

function nullableNumber(value: unknown) {
  return typeof value === "number" ? value : null;
}

function dateValue(value: unknown) {
  return value instanceof Date ? value : new Date();
}

function nullableDate(value: unknown) {
  return value instanceof Date ? value : null;
}

function entityStatus(value: unknown): EntityStatus {
  return value === "confirmed" || value === "needs_review" || value === "merged" || value === "archived" ? value : "provisional";
}
