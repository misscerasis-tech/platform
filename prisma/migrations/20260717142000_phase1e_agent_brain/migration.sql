CREATE TABLE IF NOT EXISTS "AgentRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agentType" TEXT NOT NULL,
    "triggerType" TEXT NOT NULL,
    "triggerId" TEXT,
    "status" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL,
    "completedAt" DATETIME,
    "model" TEXT,
    "inputContext" TEXT NOT NULL DEFAULT '{}',
    "reasoningSummary" TEXT NOT NULL DEFAULT '',
    "proposedActions" TEXT NOT NULL DEFAULT '[]',
    "executedActions" TEXT NOT NULL DEFAULT '[]',
    "toolCalls" TEXT NOT NULL DEFAULT '[]',
    "tokenUsage" TEXT NOT NULL DEFAULT '{}',
    "estimatedCost" REAL NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "nextRunAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "Recommendation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recommendationType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "observation" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "recommendedAction" TEXT NOT NULL,
    "consequenceIfIgnored" TEXT NOT NULL,
    "relatedCustomerId" TEXT,
    "relatedProjectId" TEXT,
    "relatedOrderId" TEXT,
    "relatedMarketEventId" TEXT,
    "priority" TEXT NOT NULL,
    "confidence" REAL NOT NULL,
    "actionableBySystem" BOOLEAN NOT NULL DEFAULT false,
    "approvalLevel" TEXT NOT NULL,
    "suggestedDueAt" DATETIME,
    "expiresAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'new',
    "deduplicationKey" TEXT NOT NULL,
    "sourceAgentRunId" TEXT,
    "evidence" TEXT NOT NULL DEFAULT '[]',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE UNIQUE INDEX IF NOT EXISTS "Recommendation_deduplicationKey_key" ON "Recommendation"("deduplicationKey");

CREATE TABLE IF NOT EXISTS "JobQueue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "jobType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "payload" TEXT NOT NULL DEFAULT '{}',
    "runAt" DATETIME NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 5,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "lockedAt" DATETIME,
    "lockedBy" TEXT,
    "lastError" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE UNIQUE INDEX IF NOT EXISTS "JobQueue_idempotencyKey_key" ON "JobQueue"("idempotencyKey");

CREATE TABLE IF NOT EXISTS "PlaybookRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "config" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "MarketIntelligenceItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "publishedAt" DATETIME,
    "fetchedAt" DATETIME NOT NULL,
    "country" TEXT,
    "topic" TEXT NOT NULL,
    "relatedProducts" TEXT NOT NULL DEFAULT '[]',
    "relatedCustomers" TEXT NOT NULL DEFAULT '[]',
    "relevanceScore" REAL NOT NULL,
    "actionabilityScore" REAL NOT NULL,
    "timelinessScore" REAL NOT NULL DEFAULT 0,
    "commercialValue" REAL NOT NULL DEFAULT 0,
    "confidence" REAL NOT NULL,
    "summary" TEXT NOT NULL,
    "suggestedAction" TEXT NOT NULL,
    "expiresAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'archive',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "ResearchArchive" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "marketItemId" TEXT,
    "title" TEXT NOT NULL,
    "reasonArchived" TEXT NOT NULL,
    "rawPayload" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "RuleProposal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "proposedRule" TEXT NOT NULL,
    "evidence" TEXT NOT NULL DEFAULT '[]',
    "confidence" REAL NOT NULL,
    "affectedWorkflow" TEXT NOT NULL,
    "expectedBenefit" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "sourceAgentRunId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

CREATE TABLE IF NOT EXISTS "BriefingRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "briefingType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sourceAgentRunId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);
