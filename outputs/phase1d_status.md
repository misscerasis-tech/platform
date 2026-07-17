# Phase 1D Status — Context-Aware BD Workflow Engine

## Version

- Version tag target: `v0.5-phase1d-context-workflow`
- Base version: `v0.4-phase1c-customer-task-loop`
- Date: 2026-07-17

## Completed

- Added a persistent Business Event layer. Every quick input now creates a `BusinessEvent` first, preserving raw text, source, timestamps, parsed entities, confidence, processing log, and related workflow objects.
- Added provisional entity support for Customer, Contact, and Project-compatible records: `entityStatus`, `sourceEventId`, `confidence`, `aliases`, `missingFields`, and confirmation timestamps.
- Implemented deterministic Entity Resolver with scoring from name, alias, country hint, confirmed status, recent context, pending orders, pending meetings, and provisional entities.
- Implemented Meeting Workflow:
  - Unknown customer/contact no longer blocks task creation.
  - Creates provisional customer/contact, relationship, meeting, workflow, time-confirmation task, and checkpoint.
  - Follow-up meeting input links to the existing pending meeting instead of duplicating it.
  - “尚未确认” updates the original reminder rather than creating duplicate tasks.
- Implemented Order Workflow:
  - Creates provisional order from inputs like “韩国客户下订单150台”.
  - Does not count unpaid orders in paid quarterly/yearly stats.
  - “付过了” links to the unique or contextually most recent pending order.
  - Multiple pending orders create an entity-selection checkpoint instead of unsafe updates.
  - Payment confirmation creates shipping tasks.
  - Shipping confirmation creates customer-notification and delivery-confirmation tasks.
- Added persistent Checkpoint center for missing fields, entity disambiguation, workflow status, and time confirmation.
- Migrated core data source from LocalStorage to Prisma-backed database. LocalStorage is no longer the main data store.
- Added APIs:
  - `POST /api/business-events`
  - `POST /api/capture`
  - `POST /api/checkpoints/respond`
  - `POST /api/tasks/action`
  - `POST /api/orders/mark-paid`
- Added Feishu adapter scaffolding:
  - Bot input normalization
  - Card callback payload type
  - Bitable sync plan skeleton
- Added browser capture adapter scaffolding for Gmail, Outlook, WhatsApp Web, LinkedIn, Feishu Web, generic web, and manual input.
- Updated Chinese Dashboard:
  - AI quick-input workflow preview
  - Persistent pending-confirmation center
  - Customer details with contacts, workflows, meetings, orders, pending payment, pending shipment, recent business events
  - Activity Timeline showing raw input, AI/rule logs, and auto actions
  - Task edit/complete/delete now calls server APIs

## Data Model Changes

New Prisma models:

- `BusinessEvent`
- `Customer`
- `Contact`
- `Project`
- `Product`
- `Task`
- `WorkflowInstance`
- `Meeting`
- `OrderRecord`
- `Checkpoint`
- `Inventory`
- `AuditLog`
- `Reminder`
- `Country`
- `RiskEvent`
- `MarketEvent`
- `KnowledgeItem`

Important fields added:

- Entity status: `confirmed`, `provisional`, `needs_review`, `merged`, `archived`
- Task reminder fields: `dueAt`, `suggestedDueAt`, `hardDeadline`, `snoozedUntil`, `recurrence`, `reminderLevel`, `timezone`
- Order workflow fields: payment, fulfillment, shipment, customer notification, delivery, source event, missing fields
- Workflow audit fields: source event, processing log, related entity IDs

## Database

Current local development database:

```bash
DATABASE_URL="file:./dev.db"
npm run db:migrate
npm run db:seed
```

Production recommendation remains PostgreSQL:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/overseas_bd_os?schema=public"
```

Note: Prisma 7 changed datasource configuration. This project is pinned to Prisma `6.19.0` for stable local migration and easy PostgreSQL migration later.

## Usage

Start local app:

```bash
DATABASE_URL="file:./dev.db" npm run dev
```

Quick-input examples:

- `下周约 David 会议，David 是 ABC 客户的老板`
- `下周二跟进和 David 约会的具体时间`
- `韩国客户下订单150台`
- `付过了`
- `韩国的150台已经发出了`

API smoke examples:

```bash
curl -X POST http://localhost:3000/api/business-events \
  -H "Content-Type: application/json" \
  -d '{"rawText":"韩国客户下订单150台","source":"manual"}'
```

## Verification

Passed:

- `npm run db:migrate`
- `npm run db:seed`
- `npm run typecheck`
- `npm test`
- `npm run lint`
- `DATABASE_URL="file:./dev.db" npm run build`
- API smoke test for:
  - order creation
  - payment confirmation
  - shipment confirmation
  - checkpoint response

Automated tests:

- 22 tests passed.
- Covered new customer/contact meeting creation, relationship linking, meeting follow-up association, reminder snooze, custom reminder time, order creation, payment matching, multi-order disambiguation, paid stats, shipping tasks, customer notification, delivery confirmation, raw input preservation, persistence in repository, and low-confidence protection.

## Known Limits

- Local development uses SQLite for zero-install setup. PostgreSQL is still the recommended production database.
- Prisma `migrate dev` returned a schema-engine error in this local environment, so `db:migrate` executes a committed SQL migration through `prisma db execute`.
- OpenAI parsing remains optional. Current core workflow uses deterministic parsing/rules first.
- Feishu and browser plugin adapters are structured but not connected to production credentials yet.
- Checkpoint UI supports direct default actions now; custom date/time picker can be made richer in Phase 1E.
- Entity resolver is deterministic and testable, but semantic matching/vector search is not yet added.

## Next Phase Recommendation

Phase 1E should focus on:

- richer Checkpoint UI with custom date/time input and entity-selection cards;
- order detail page with editable payment/shipping/logistics fields;
- project creation/update workflow for samples, contracts, certifications, and launch prep;
- real OpenAI structured parser behind the same Business Event API;
- notification/reminder delivery channels, starting with Feishu Bot;
- PostgreSQL deployment profile and backup/export flow.
