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

export interface WorkflowRepository {
  listCustomers(): Promise<DbCustomer[]>;
  listContacts(): Promise<DbContact[]>;
  listProjects(): Promise<DbProject[]>;
  listTasks(): Promise<DbTask[]>;
  listOrders(): Promise<DbOrder[]>;
  listMeetings(): Promise<DbMeeting[]>;
  listCheckpoints(): Promise<DbCheckpoint[]>;
  listEvents(): Promise<DbBusinessEvent[]>;
  listWorkflows(): Promise<DbWorkflowInstance[]>;
  getContext(rawText: string): Promise<WorkflowContext>;

  createEvent(event: DbBusinessEvent): Promise<DbBusinessEvent>;
  updateEvent(id: string, patch: Partial<DbBusinessEvent>): Promise<DbBusinessEvent>;

  createCustomer(customer: DbCustomer): Promise<DbCustomer>;
  updateCustomer(id: string, patch: Partial<DbCustomer>): Promise<DbCustomer>;
  createContact(contact: DbContact): Promise<DbContact>;
  updateContact(id: string, patch: Partial<DbContact>): Promise<DbContact>;
  createProject(project: DbProject): Promise<DbProject>;

  createTask(task: DbTask): Promise<DbTask>;
  updateTask(id: string, patch: Partial<DbTask>): Promise<DbTask>;
  createWorkflow(workflow: DbWorkflowInstance): Promise<DbWorkflowInstance>;
  updateWorkflow(id: string, patch: Partial<DbWorkflowInstance>): Promise<DbWorkflowInstance>;
  createMeeting(meeting: DbMeeting): Promise<DbMeeting>;
  updateMeeting(id: string, patch: Partial<DbMeeting>): Promise<DbMeeting>;
  createOrder(order: DbOrder): Promise<DbOrder>;
  updateOrder(id: string, patch: Partial<DbOrder>): Promise<DbOrder>;
  createCheckpoint(checkpoint: DbCheckpoint): Promise<DbCheckpoint>;
  updateCheckpoint(id: string, patch: Partial<DbCheckpoint>): Promise<DbCheckpoint>;
}

