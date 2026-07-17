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
  WorkflowContext
} from "./models";
import type { WorkflowRepository } from "./repository";

export class InMemoryWorkflowRepository implements WorkflowRepository {
  customers: DbCustomer[] = [];
  contacts: DbContact[] = [];
  projects: DbProject[] = [];
  tasks: DbTask[] = [];
  orders: DbOrder[] = [];
  meetings: DbMeeting[] = [];
  checkpoints: DbCheckpoint[] = [];
  events: DbBusinessEvent[] = [];
  workflows: DbWorkflowInstance[] = [];

  async listCustomers() { return this.customers.filter((item) => !item.deletedAt); }
  async listContacts() { return this.contacts.filter((item) => !item.deletedAt); }
  async listProjects() { return this.projects.filter((item) => !item.deletedAt); }
  async listTasks() { return this.tasks.filter((item) => !item.deletedAt); }
  async listOrders() { return this.orders.filter((item) => !item.deletedAt); }
  async listMeetings() { return this.meetings.filter((item) => !item.deletedAt); }
  async listCheckpoints() { return this.checkpoints.filter((item) => !item.deletedAt); }
  async listEvents() { return this.events.filter((item) => !item.deletedAt); }
  async listWorkflows() { return this.workflows.filter((item) => !item.deletedAt); }

  async getContext(): Promise<WorkflowContext> {
    return {
      recentEvents: this.events.slice(-8),
      recentCustomers: this.customers.slice(-8),
      recentContacts: this.contacts.slice(-8),
      openTasks: this.tasks.filter((task) => task.status !== "Completed" && task.status !== "Cancelled"),
      activeWorkflows: this.workflows.filter((workflow) => !["closed", "cancelled"].includes(workflow.status)),
      pendingOrders: this.orders.filter((order) => order.paymentStatus === "awaiting_payment"),
      pendingMeetings: this.meetings.filter((meeting) => ["intent_created", "time_pending"].includes(meeting.status)),
      provisionalCustomers: this.customers.filter((customer) => customer.entityStatus !== "confirmed")
    };
  }

  async createEvent(event: DbBusinessEvent) { this.events.push(event); return event; }
  async updateEvent(id: string, patch: Partial<DbBusinessEvent>) { return update(this.events, id, patch); }
  async createCustomer(customer: DbCustomer) { this.customers.push(customer); return customer; }
  async updateCustomer(id: string, patch: Partial<DbCustomer>) { return update(this.customers, id, patch); }
  async createContact(contact: DbContact) { this.contacts.push(contact); return contact; }
  async updateContact(id: string, patch: Partial<DbContact>) { return update(this.contacts, id, patch); }
  async createProject(project: DbProject) { this.projects.push(project); return project; }
  async createTask(task: DbTask) { this.tasks.push(task); return task; }
  async updateTask(id: string, patch: Partial<DbTask>) { return update(this.tasks, id, patch); }
  async createWorkflow(workflow: DbWorkflowInstance) { this.workflows.push(workflow); return workflow; }
  async updateWorkflow(id: string, patch: Partial<DbWorkflowInstance>) { return update(this.workflows, id, patch); }
  async createMeeting(meeting: DbMeeting) { this.meetings.push(meeting); return meeting; }
  async updateMeeting(id: string, patch: Partial<DbMeeting>) { return update(this.meetings, id, patch); }
  async createOrder(order: DbOrder) { this.orders.push(order); return order; }
  async updateOrder(id: string, patch: Partial<DbOrder>) { return update(this.orders, id, patch); }
  async createCheckpoint(checkpoint: DbCheckpoint) { this.checkpoints.push(checkpoint); return checkpoint; }
  async updateCheckpoint(id: string, patch: Partial<DbCheckpoint>) { return update(this.checkpoints, id, patch); }
}

export function nowRecord<T extends { id: string; createdAt: Date; updatedAt: Date }>(record: Omit<T, "createdAt" | "updatedAt">): T {
  const now = new Date();
  return { ...record, createdAt: now, updatedAt: now } as T;
}

export function emptyRepo() {
  return new InMemoryWorkflowRepository();
}

export function basicCustomer(name: string): DbCustomer {
  return nowRecord<DbCustomer>({
    id: makeId("cus"),
    companyName: name,
    entityStatus: "confirmed",
    confidence: 1,
    aliases: [name],
    missingFields: [],
    countryId: null,
    sourceEventId: null,
    confirmedAt: new Date()
  });
}

function update<T extends { id: string; updatedAt: Date }>(items: T[], id: string, patch: Partial<T>): T {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) throw new Error(`Record not found: ${id}`);
  items[index] = { ...items[index], ...patch, updatedAt: new Date() };
  return items[index];
}

