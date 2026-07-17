CREATE TABLE IF NOT EXISTS "Country" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "chineseName" TEXT NOT NULL,
    "aliases" TEXT NOT NULL DEFAULT '[]',
    "region" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "workingDays" TEXT NOT NULL DEFAULT '[]',
    "weekendDays" TEXT NOT NULL DEFAULT '[]',
    "priorityMarket" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "BusinessEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventType" TEXT NOT NULL,
    "rawText" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "occurredAt" DATETIME NOT NULL,
    "capturedAt" DATETIME NOT NULL,
    "parsedEntities" TEXT NOT NULL DEFAULT '{}',
    "confidence" REAL NOT NULL DEFAULT 0,
    "relatedCustomerId" TEXT,
    "relatedContactId" TEXT,
    "relatedProjectId" TEXT,
    "relatedOrderId" TEXT,
    "relatedMeetingId" TEXT,
    "relatedTaskId" TEXT,
    "workflowInstanceId" TEXT,
    "requiresConfirmation" BOOLEAN NOT NULL DEFAULT false,
    "confirmationQuestions" TEXT NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "processingLog" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Customer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyName" TEXT NOT NULL,
    "countryId" TEXT,
    "tier" TEXT NOT NULL DEFAULT 'Watch',
    "businessType" TEXT NOT NULL DEFAULT '[]',
    "channels" TEXT NOT NULL DEFAULT '[]',
    "responseSpeed" TEXT NOT NULL DEFAULT 'Normal',
    "investmentLevel" TEXT NOT NULL DEFAULT 'Unknown',
    "entityStatus" TEXT NOT NULL DEFAULT 'provisional',
    "sourceEventId" TEXT,
    "confidence" REAL NOT NULL DEFAULT 0,
    "aliases" TEXT NOT NULL DEFAULT '[]',
    "missingFields" TEXT NOT NULL DEFAULT '[]',
    "confirmedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Contact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "customerId" TEXT,
    "countryId" TEXT,
    "role" TEXT,
    "decisionRole" TEXT,
    "entityStatus" TEXT NOT NULL DEFAULT 'provisional',
    "sourceEventId" TEXT,
    "confidence" REAL NOT NULL DEFAULT 0,
    "aliases" TEXT NOT NULL DEFAULT '[]',
    "missingFields" TEXT NOT NULL DEFAULT '[]',
    "confirmedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "customerId" TEXT,
    "countryId" TEXT,
    "productId" TEXT,
    "projectType" TEXT NOT NULL DEFAULT 'General',
    "currentStage" TEXT NOT NULL DEFAULT 'Lead',
    "stageStatus" TEXT NOT NULL DEFAULT 'Active',
    "priority" TEXT NOT NULL DEFAULT 'P2',
    "healthScore" INTEGER NOT NULL DEFAULT 50,
    "healthLevel" TEXT NOT NULL DEFAULT 'Yellow',
    "riskLevel" TEXT NOT NULL DEFAULT 'Low',
    "nextAction" TEXT NOT NULL DEFAULT '',
    "nextActionDue" DATETIME,
    "lastActivityAt" DATETIME,
    "expectedValue" REAL NOT NULL DEFAULT 0,
    "entityStatus" TEXT NOT NULL DEFAULT 'provisional',
    "sourceEventId" TEXT,
    "confidence" REAL NOT NULL DEFAULT 0,
    "aliases" TEXT NOT NULL DEFAULT '[]',
    "missingFields" TEXT NOT NULL DEFAULT '[]',
    "confirmedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "aliases" TEXT NOT NULL DEFAULT '[]',
    "certification" TEXT NOT NULL DEFAULT '[]',
    "recommendedPriceRange" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Task" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "relatedProjectId" TEXT,
    "relatedCustomerId" TEXT,
    "relatedOrderId" TEXT,
    "relatedMeetingId" TEXT,
    "workflowInstanceId" TEXT,
    "taskType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "dueAt" DATETIME,
    "suggestedDueAt" DATETIME,
    "hardDeadline" DATETIME,
    "snoozedUntil" DATETIME,
    "recurrence" TEXT,
    "reminderLevel" TEXT NOT NULL DEFAULT 'Normal',
    "reminderReason" TEXT,
    "timezone" TEXT,
    "sourceEventId" TEXT,
    "history" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "WorkflowInstance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workflowType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "relatedCustomerId" TEXT,
    "relatedContactId" TEXT,
    "relatedProjectId" TEXT,
    "relatedOrderId" TEXT,
    "relatedMeetingId" TEXT,
    "sourceEventId" TEXT,
    "context" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Meeting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT,
    "contactId" TEXT,
    "projectId" TEXT,
    "status" TEXT NOT NULL,
    "intentText" TEXT NOT NULL,
    "scheduledAt" DATETIME,
    "timezone" TEXT,
    "sourceEventId" TEXT,
    "workflowInstanceId" TEXT,
    "missingFields" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "OrderRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT,
    "projectId" TEXT,
    "productId" TEXT,
    "orderDate" DATETIME NOT NULL,
    "quantity" INTEGER,
    "unitPrice" REAL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "totalAmount" REAL,
    "channel" TEXT NOT NULL DEFAULT 'Direct',
    "paymentTerms" TEXT,
    "expectedPaymentDate" DATETIME,
    "paymentStatus" TEXT NOT NULL DEFAULT 'awaiting_payment',
    "paymentDate" DATETIME,
    "fulfillmentStatus" TEXT NOT NULL DEFAULT 'reported',
    "shipmentDate" DATETIME,
    "trackingNumber" TEXT,
    "customerNotifiedAt" DATETIME,
    "deliveryDate" DATETIME,
    "sourceEventId" TEXT,
    "workflowInstanceId" TEXT,
    "missingFields" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Checkpoint" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "checkpointType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT NOT NULL DEFAULT '[]',
    "relatedCustomerId" TEXT,
    "relatedOrderId" TEXT,
    "relatedMeetingId" TEXT,
    "relatedTaskId" TEXT,
    "workflowInstanceId" TEXT,
    "sourceEventId" TEXT,
    "dueAt" DATETIME,
    "payload" TEXT NOT NULL DEFAULT '{}',
    "response" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Inventory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "beforeValue" TEXT,
    "afterValue" TEXT,
    "sourceEventId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Reminder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "relatedTaskId" TEXT,
    "relatedWorkflowId" TEXT,
    "reminderType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "triggerAt" DATETIME NOT NULL,
    "timezone" TEXT,
    "reminderLevel" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "RiskEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "recommendedAction" TEXT NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "MarketEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "countryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "eventDate" DATETIME NOT NULL,
    "prepStartDate" DATETIME NOT NULL,
    "importance" TEXT NOT NULL,
    "suggestedAction" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "KnowledgeItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "relatedProjectId" TEXT,
    "relatedCountryId" TEXT,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);
