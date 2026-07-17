"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Database,
  Eye,
  Globe2,
  History,
  Info,
  ListChecks,
  Loader2,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Search,
  Send,
  Settings2,
  Sparkles,
  TimerReset,
  Trash2,
  Undo2,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { getCustomerMetrics, formatCurrency } from "@/lib/customer-metrics";
import { daysUntil, formatShortDate } from "@/lib/date-utils";
import { eventImportanceLabel, marketEventTypeLabel, stageLabel, taskStatusLabel } from "@/lib/labels";
import { generateBriefing } from "@/lib/rules";
import type {
  CheckpointRecord,
  Country,
  Customer,
  KnowledgeItem,
  MarketEvent,
  OrderRecord,
  Priority,
  Product,
  Project,
  RecommendationRecord,
  RiskEvent,
  SystemStatus,
  Task,
  WorkspaceData
} from "@/lib/types";

const sampleInputs = [
  "下周约 David 会议，David 是 ABC 客户的老板",
  "下周联系邹总，客户待关联",
  "韩国客户下订单150台",
  "付过了",
  "韩国的150台已经发出了",
  "墨西哥客户说广告投入后销量没有明显增长。"
];

interface WorkflowApiResult {
  message: string;
  event: { id: string; eventType: string; rawText: string; source: string; processingLog?: string[]; confidence?: number };
  createdEntities: Array<{ type: string; id: string; name: string; status: string }>;
  updatedEntities: Array<{ type: string; id: string; name: string }>;
  tasks: Array<{ id: string; name: string; priority: string; dueAt?: string | null; status: string }>;
  checkpoints: Array<{ id: string; checkpointType: string; prompt: string; options: string[]; status: string }>;
  workflows: Array<{ id: string; workflowType: string; status: string }>;
  meetings: Array<{ id: string; status: string; missingFields?: string[] }>;
  orders: Array<{ id: string; quantity?: number | null; paymentStatus: string; fulfillmentStatus: string; missingFields?: string[] }>;
  processingLog: string[];
}

type DetailKind =
  | "task"
  | "customer"
  | "project"
  | "order"
  | "meeting"
  | "workflow"
  | "risk"
  | "market"
  | "knowledge"
  | "recommendation"
  | "activity"
  | "checkpoint"
  | "status"
  | "pulse"
  | "kpi";

type DetailState = { kind: DetailKind; id?: string; title: string; filter?: string } | null;

type TaskFilter =
  | "must"
  | "suggested"
  | "overdue"
  | "waiting_customer"
  | "waiting_internal"
  | "scheduled"
  | "snoozed"
  | "completed"
  | "all";

type TaskOutcome = "done" | "actual_paid" | "customer_said_paid" | "not_paid" | "not_done" | "shipped" | "customer_notified";

interface SearchResult {
  type: DetailKind;
  id: string;
  title: string;
  subtitle: string;
  status?: string;
}

export function Dashboard({ workspace }: { workspace: WorkspaceData }) {
  const [workspaceState, setWorkspaceState] = useState(workspace);
  const [rawText, setRawText] = useState("");
  const [workflowResult, setWorkflowResult] = useState<WorkflowApiResult | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(workspace.customers[0]?.id ?? "");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskDraft, setTaskDraft] = useState({ name: "", reason: "", dueDate: "" });
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);
  const [inputHistory, setInputHistory] = useState<string[]>([]);
  const [detail, setDetail] = useState<DetailState>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("must");
  const [completionTask, setCompletionTask] = useState<Task | null>(null);
  const [showDemo, setShowDemo] = useState(true);
  const [feishuTesting, setFeishuTesting] = useState(false);

  useEffect(() => {
    setWorkspaceState(workspace);
    if (!selectedCustomerId && workspace.customers[0]) setSelectedCustomerId(workspace.customers[0].id);
    if (selectedCustomerId && !workspace.customers.some((customer) => customer.id === selectedCustomerId)) {
      setSelectedCustomerId(workspace.customers[0]?.id ?? "");
    }
  }, [workspace]);

  const visibleWorkspace = useMemo(() => (showDemo ? workspaceState : hideDemoWorkspace(workspaceState)), [workspaceState, showDemo]);
  const briefing = useMemo(() => generateBriefing(visibleWorkspace), [visibleWorkspace]);
  const projectById = useMemo(() => new Map(workspaceState.projects.map((project) => [project.id, project])), [workspaceState.projects]);
  const countryById = useMemo(() => new Map(workspaceState.countries.map((country) => [country.id, country])), [workspaceState.countries]);
  const customerById = useMemo(() => new Map(workspaceState.customers.map((customer) => [customer.id, customer])), [workspaceState.customers]);
  const productById = useMemo(() => new Map(workspaceState.products.map((product) => [product.id, product])), [workspaceState.products]);
  const contactById = useMemo(() => new Map(workspaceState.contacts.map((contact) => [contact.id, contact])), [workspaceState.contacts]);
  const orderById = useMemo(() => new Map(workspaceState.orders.map((order) => [order.id, order])), [workspaceState.orders]);
  const selectedCustomer = visibleWorkspace.customers.find((customer) => customer.id === selectedCustomerId) ?? visibleWorkspace.customers[0];
  const openCheckpoints = visibleWorkspace.checkpoints.filter((checkpoint) => checkpoint.status === "open");
  const mustTasks = useMemo(() => sortMustTasks(visibleWorkspace.tasks, visibleWorkspace.risks), [visibleWorkspace.tasks, visibleWorkspace.risks]);
  const filteredTasks = useMemo(() => filterTasks(visibleWorkspace.tasks, taskFilter), [visibleWorkspace.tasks, taskFilter]);
  const activeRecommendations = visibleWorkspace.recommendations
    .filter((item) => item.status === "new" || item.status === "viewed")
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || b.confidence - a.confidence)
    .slice(0, 8);
  const searchResults = useMemo(() => buildSearchResults(searchQuery, visibleWorkspace, { customerById, projectById, countryById, productById }), [searchQuery, visibleWorkspace, customerById, projectById, countryById, productById]);

  async function parseInput() {
    const text = rawText.trim();
    if (!text) return;

    setIsParsing(true);
    setParseError(null);
    setToast(null);

    try {
      const response = await fetch("/api/business-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text, source: "manual", occurredAt: new Date().toISOString() })
      });

      if (!response.ok) throw new Error("本次 AI 解析失败，原始输入已保存失败。请稍后重试。");
      const payload = (await response.json()) as { result: WorkflowApiResult; workspace: WorkspaceData };
      setWorkflowResult(payload.result);
      setWorkspaceState(payload.workspace);
      setInputHistory((items) => [text, ...items.filter((item) => item !== text)].slice(0, 8));
      setRawText("");
      setToast(payload.result.message);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "本次 AI 解析失败，原始输入已保存。你可以重试或手动创建任务。");
    } finally {
      setIsParsing(false);
    }
  }

  function onQuickRecordKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void parseInput();
    }
  }

  function startEditTask(task: Task) {
    setEditingTaskId(task.id);
    setTaskDraft({ name: task.name, reason: task.reason, dueDate: toDateTimeLocal(task.dueDate) });
  }

  async function saveTaskEdit(taskId: string) {
    await mutateTask({ taskId, action: "update", name: taskDraft.name, reason: taskDraft.reason, dueAt: taskDraft.dueDate ? new Date(taskDraft.dueDate).toISOString() : undefined });
    setEditingTaskId(null);
    setToast("任务已更新。");
  }

  async function completeTask(taskId: string, outcome: TaskOutcome = "done", note?: string) {
    await mutateTask({ taskId, action: "complete", outcome, note });
    setCompletionTask(null);
    setToast("任务结果已记录，并已按业务流程推进。");
  }

  async function snoozeTask(taskId: string) {
    await mutateTask({ taskId, action: "snooze", snoozeUntil: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() });
    setToast("已延后 3 天提醒。");
  }

  async function deleteTask(taskId: string) {
    await mutateTask({ taskId, action: "delete" });
    setToast("任务已取消。");
  }

  async function mutateTask(body: Record<string, unknown>) {
    const response = await fetch("/api/tasks/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error("任务更新失败");
    const payload = (await response.json()) as { workspace: WorkspaceData };
    setWorkspaceState(payload.workspace);
  }

  async function markOrderPaid(orderId: string) {
    const response = await fetch("/api/orders/mark-paid", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId })
    });
    if (!response.ok) {
      setToast("订单付款更新失败，请稍后再试。");
      return;
    }
    const payload = (await response.json()) as { workspace: WorkspaceData };
    setWorkspaceState(payload.workspace);
    setToast("已记录付款，并生成发货安排。");
  }

  async function respondCheckpoint(checkpointId: string, action: string, extra: Record<string, unknown> = {}) {
    const response = await fetch("/api/checkpoints/respond", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkpointId, action, ...extra })
    });
    if (!response.ok) {
      setToast("确认项更新失败，请稍后再试。");
      return;
    }
    const payload = (await response.json()) as { workspace: WorkspaceData };
    setWorkspaceState(payload.workspace);
    setToast("确认项已更新。");
  }

  async function runAgentTick() {
    const response = await fetch("/api/scheduler/tick", { method: "POST" });
    if (!response.ok) {
      setToast("Agent 主动检查失败，请稍后再试。");
      return;
    }
    const payload = (await response.json()) as { workspace: WorkspaceData };
    setWorkspaceState(payload.workspace);
    setToast("Agent 已完成主动检查。");
  }

  async function actRecommendation(recommendationId: string, action: string) {
    const response = await fetch("/api/recommendations/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recommendationId,
        action,
        note: action === "inaccurate" ? "用户在验收中反馈判断不准确" : undefined,
        snoozeUntil: action === "snooze" ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() : undefined
      })
    });
    if (!response.ok) {
      setToast("建议操作失败，请稍后再试。");
      return;
    }
    const payload = (await response.json()) as { workspace: WorkspaceData };
    setWorkspaceState(payload.workspace);
    setToast(action === "inaccurate" ? "已记录“判断不准确”反馈。" : "AI 主动建议已更新。");
  }

  async function undoWorkflowResult() {
    if (!workflowResult) return;
    const response = await fetch("/api/business-events/undo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: workflowResult.event.id })
    });
    if (!response.ok) {
      setToast("撤销失败，请稍后再试。");
      return;
    }
    const payload = (await response.json()) as { workspace: WorkspaceData; affected: Array<{ model: string; count: number }> };
    setWorkspaceState(payload.workspace);
    setToast(`已撤销本次 AI 操作，影响 ${payload.affected.reduce((sum, item) => sum + item.count, 0)} 条新记录。`);
    setWorkflowResult(null);
  }

  async function testFeishuMock() {
    setFeishuTesting(true);
    try {
      const response = await fetch("/api/feishu/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardType: "reminder" })
      });
      const payload = (await response.json()) as { message?: string; mode?: string };
      setToast(payload.message ?? `飞书测试完成：${payload.mode}`);
    } catch {
      setToast("飞书测试失败，请检查本地服务。");
    } finally {
      setFeishuTesting(false);
    }
  }

  const highRiskCount = visibleWorkspace.risks.filter((risk) => risk.level === "High" || risk.level === "Critical").length;
  const dueTodayCount = visibleWorkspace.tasks.filter((task) => daysUntil(task.dueDate) <= 0 && task.status !== "Completed").length;
  const waitingCount = visibleWorkspace.tasks.filter((task) => task.status === "Waiting Customer" || task.status === "Waiting Internal").length;

  return (
    <main className="shell">
      <aside className="sidebar" aria-label="主导航">
        <div className="brand">
          <div className="brandMark">BD</div>
          <div>
            <strong>海外 BD OS</strong>
            <span>v0.6.1 验收修复</span>
          </div>
        </div>

        <nav className="navList">
          <a className="active" href="#today">
            <CircleDotIcon />
            今日工作台
          </a>
          <a href="#tasks">
            <ListChecks size={16} />
            任务
          </a>
          <a href="#customers">
            <Users size={16} />
            客户管理
          </a>
          <a href="#calendar">
            <CalendarDays size={16} />
            市场日历
          </a>
          <a href="#knowledge">
            <Database size={16} />
            知识库
          </a>
          <button className="navButton" onClick={() => setDetail({ kind: "status", title: "系统状态" })}>
            <Settings2 size={16} />
            系统状态
          </button>
        </nav>
      </aside>

      <section className="workspace" id="today">
        <header className="topbar">
          <GlobalSearch
            query={searchQuery}
            onQueryChange={setSearchQuery}
            results={searchResults}
            onOpen={(result) => {
              setDetail({ kind: result.type, id: result.id, title: result.title });
              setSearchQuery("");
            }}
          />
          <SystemPills status={workspaceState.systemStatus} />
        </header>

        <section className="homeHero">
          <QuickRecord
            rawText={rawText}
            isParsing={isParsing}
            showExamples={showExamples}
            inputHistory={inputHistory}
            systemStatus={workspaceState.systemStatus}
            onTextChange={setRawText}
            onSubmit={parseInput}
            onKeyDown={onQuickRecordKeyDown}
            onToggleExamples={() => setShowExamples((value) => !value)}
            onUseExample={setRawText}
          />

          <TodayMustDo
            tasks={mustTasks.slice(0, 5)}
            projectById={projectById}
            customerById={customerById}
            orderById={orderById}
            onOpen={(task) => setDetail({ kind: "task", id: task.id, title: task.name })}
            onComplete={setCompletionTask}
            onSnooze={snoozeTask}
          />
        </section>

        {toast ? <div className="successLine">{toast}</div> : null}
        {parseError ? <div className="errorLine">{parseError}</div> : null}

        {workflowResult ? (
          <WorkflowPreview
            result={workflowResult}
            customerById={customerById}
            contactById={contactById}
            onClose={() => setWorkflowResult(null)}
            onUndo={undoWorkflowResult}
            onOpenDetail={(kind, id, title) => setDetail({ kind, id, title })}
          />
        ) : (
          <section className="panel mutedPanel">
            <PanelHeader eyebrow="本次解析结果" title="等待你的下一条输入" icon={<Sparkles size={17} />} />
            <p className="panelHelp">这里只显示你刚刚提交后的 AI 理解、自动写入和待确认项，不再和系统主动建议混在一起。</p>
          </section>
        )}

        <RecommendationPanel
          workspace={visibleWorkspace}
          recommendations={activeRecommendations}
          onAction={actRecommendation}
          onRunAgent={runAgentTick}
          onOpen={(recommendation) => setDetail({ kind: "recommendation", id: recommendation.id, title: recommendation.title })}
        />

        <TaskBoard
          tasks={filteredTasks}
          allTasks={visibleWorkspace.tasks}
          filter={taskFilter}
          projectById={projectById}
          customerById={customerById}
          onFilterChange={setTaskFilter}
          editingTaskId={editingTaskId}
          taskDraft={taskDraft}
          onEdit={startEditTask}
          onDraftChange={setTaskDraft}
          onSave={saveTaskEdit}
          onCancel={() => setEditingTaskId(null)}
          onComplete={setCompletionTask}
          onSnooze={snoozeTask}
          onDelete={deleteTask}
          onOpen={(task) => setDetail({ kind: "task", id: task.id, title: task.name })}
        />

        <section className="grid twoColumns">
          <CheckpointCenter
            workspace={visibleWorkspace}
            checkpoints={openCheckpoints}
            onRespond={respondCheckpoint}
            onOpen={(checkpoint) => setDetail({ kind: "checkpoint", id: checkpoint.id, title: checkpoint.prompt })}
          />

          <PulsePanel
            activeProjects={visibleWorkspace.projects.filter((project) => project.stageStatus === "Active").length}
            highRiskCount={highRiskCount}
            dueTodayCount={dueTodayCount}
            waitingCount={waitingCount}
            onOpen={(filter) => setDetail({ kind: "pulse", title: "本周脉冲", filter })}
          />
        </section>

        <section className="grid threeColumns">
          <ModuleCard
            eyebrow="等待事项"
            title="未闭环事项"
            icon={<MessageSquareText size={17} />}
            count={briefing.waiting.length + openCheckpoints.length}
            help="等待客户、等待内部、需要补充的信息都在这里。"
            onClick={() => setDetail({ kind: "kpi", title: "等待事项", filter: "waiting" })}
          />
          <ModuleCard
            eyebrow="风险中心"
            title="需要关注"
            icon={<AlertTriangle size={17} />}
            count={highRiskCount}
            help="高风险项目、逾期任务和业务阻塞。"
            onClick={() => setDetail({ kind: "risk", title: "风险中心" })}
          />
          <ModuleCard
            eyebrow="项目地图"
            title="当前运营面"
            icon={<ArrowUpRight size={17} />}
            count={visibleWorkspace.projects.length}
            help="项目阶段、客户、国家、下一步动作的总览。"
            onClick={() => setDetail({ kind: "kpi", title: "项目地图", filter: "projects" })}
          />
        </section>

        <section className="grid twoColumns">
          <MarketCalendar events={visibleWorkspace.marketEvents} countryById={countryById} onOpen={(event) => setDetail({ kind: "market", id: event.id, title: event.name })} />
          <KnowledgePanel knowledge={visibleWorkspace.knowledge} countryById={countryById} onOpen={(item) => setDetail({ kind: "knowledge", id: item.id, title: item.title })} />
        </section>

        {selectedCustomer ? (
          <CustomerManagement
            workspace={visibleWorkspace}
            selectedCustomer={selectedCustomer}
            onSelectCustomer={setSelectedCustomerId}
            countryById={countryById}
            productById={productById}
            onMarkOrderPaid={markOrderPaid}
            onOpen={(kind, id, title) => setDetail({ kind, id, title })}
          />
        ) : null}

        <ActivityTimeline workspace={visibleWorkspace} onOpen={(id, title) => setDetail({ kind: "activity", id, title })} />

        <ProjectMap
          projects={visibleWorkspace.projects}
          customerById={customerById}
          countryById={countryById}
          onOpen={(project) => setDetail({ kind: "project", id: project.id, title: project.name })}
        />

        <SystemStatusCenter
          status={workspaceState.systemStatus}
          showDemo={showDemo}
          onToggleDemo={() => setShowDemo((value) => !value)}
          onClearDemo={() => {
            setShowDemo(false);
            setToast("已隐藏演示数据。真实数据不会被删除。");
          }}
          onTestFeishu={testFeishuMock}
          feishuTesting={feishuTesting}
        />
      </section>

      {completionTask ? (
        <TaskCompletionModal
          task={completionTask}
          onClose={() => setCompletionTask(null)}
          onSubmit={(outcome, note) => completeTask(completionTask.id, outcome, note)}
        />
      ) : null}

      <DetailDrawer
        detail={detail}
        workspace={workspaceState}
        maps={{ customerById, projectById, countryById, productById, orderById, contactById }}
        onClose={() => setDetail(null)}
        onOpen={(next) => setDetail(next)}
      />
    </main>
  );
}

function QuickRecord({
  rawText,
  isParsing,
  showExamples,
  inputHistory,
  systemStatus,
  onTextChange,
  onSubmit,
  onKeyDown,
  onToggleExamples,
  onUseExample
}: {
  rawText: string;
  isParsing: boolean;
  showExamples: boolean;
  inputHistory: string[];
  systemStatus: SystemStatus;
  onTextChange: (value: string) => void;
  onSubmit: () => void | Promise<void>;
  onKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onToggleExamples: () => void;
  onUseExample: (value: string) => void;
}) {
  return (
    <section className="quickRecord" aria-labelledby="quick-record-title">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">用户输入入口</p>
          <h1 id="quick-record-title">快速记录</h1>
        </div>
        <StatusBadge tone={systemStatus.openAI === "live" ? "green" : "amber"}>{systemStatus.openAI === "live" ? "Live AI" : "Mock AI"}</StatusBadge>
      </div>

      <div className="inputRow">
        <textarea
          value={rawText}
          onChange={(event) => onTextChange(event.target.value)}
          onKeyDown={onKeyDown}
          rows={3}
          aria-label="快速记录输入框"
          placeholder="直接写一句业务进展，例如：下周联系邹总，韩国客户下订单150台，客户说已经付款了。"
        />
        <button className="primaryButton" onClick={onSubmit} disabled={isParsing || !rawText.trim()}>
          {isParsing ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
          {isParsing ? "处理中" : "提交"}
        </button>
      </div>

      <div className="quickRecordMeta">
        <button className="textButton" onClick={onToggleExamples}>
          <ChevronDown size={14} />
          查看输入示例
        </button>
        <span>支持 Ctrl / Cmd + Enter 提交</span>
      </div>

      {showExamples ? (
        <div className="samplePanel" aria-label="试用示例">
          <p>这些只是试用示例，不是已有任务。</p>
          <div className="sampleRow">
            {sampleInputs.map((sample) => (
              <button key={sample} onClick={() => onUseExample(sample)} title={sample}>
                {sample}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {inputHistory.length ? (
        <details className="historyBox">
          <summary>最近输入历史</summary>
          <div>
            {inputHistory.map((item) => (
              <button key={item} onClick={() => onUseExample(item)}>
                {item}
              </button>
            ))}
          </div>
        </details>
      ) : null}
    </section>
  );
}

function WorkflowPreview({
  result,
  customerById,
  contactById,
  onClose,
  onUndo,
  onOpenDetail
}: {
  result: WorkflowApiResult;
  customerById: Map<string, Customer>;
  contactById: Map<string, { name: string }>;
  onClose: () => void;
  onUndo: () => void | Promise<void>;
  onOpenDetail: (kind: DetailKind, id: string, title: string) => void;
}) {
  const createdCustomers = result.createdEntities.filter((item) => item.type === "customer");
  const createdContacts = result.createdEntities.filter((item) => item.type === "contact");
  const relatedCustomer = createdCustomers[0] ? customerById.get(createdCustomers[0].id) : null;
  const relatedContact = createdContacts[0] ? contactById.get(createdContacts[0].id) : null;

  return (
    <section className="panel parsePreview">
      <div className="parseHeader">
        <div>
          <p className="eyebrow">本次解析结果</p>
          <h2>{businessEventLabel(result.event.eventType)}</h2>
        </div>
        <div className="parseActionsTop">
          <StatusBadge tone={result.checkpoints.length ? "amber" : "green"}>{result.checkpoints.length ? "需要确认" : "已写入"}</StatusBadge>
          <button className="iconButton" onClick={onClose} aria-label="关闭解析结果">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="parseGrid">
        <ResultBox label="原始输入" value={result.event.rawText} note={sourceLabel(result.event.source)} />
        <ResultBox label="识别客户" value={relatedCustomer?.companyName ?? createdCustomers[0]?.name ?? "客户待关联"} note={createdCustomers[0] ? entityStatusLabel(createdCustomers[0].status) : "未新建"} />
        <ResultBox label="识别联系人" value={relatedContact?.name ?? createdContacts[0]?.name ?? "联系人待补充"} note={createdContacts[0] ? entityStatusLabel(createdContacts[0].status) : "未新建"} />
        <ResultBox label="置信度" value={`${Math.round((result.event.confidence ?? 0.76) * 100)}%`} note="低置信度不会覆盖已确认数据" />
      </div>

      <div className="parseDetails">
        <div>
          <p className="eyebrow">系统自动做了什么</p>
          <ActionList
            result={result}
            onOpenDetail={onOpenDetail}
          />
        </div>
        <div>
          <p className="eyebrow">还需要你确认</p>
          {result.checkpoints.length ? (
            <div className="tagWrap">
              {result.checkpoints.map((item) => (
                <button className="tagButton" key={item.id} onClick={() => onOpenDetail("checkpoint", item.id, item.prompt)}>
                  {item.prompt}
                </button>
              ))}
            </div>
          ) : (
            <EmptyLine text="本次不需要额外确认。" />
          )}

          <p className="eyebrow riskEyebrow">判断依据</p>
          <div className="tagWrap mutedTags">
            {result.processingLog.slice(0, 6).map((item) => (
              <span key={item}>{humanizeLog(item)}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="parseFooter">
        <button className="secondaryButton" onClick={() => onOpenDetail("activity", result.event.id, "本次原始输入")}>
          <Eye size={15} />
          查看详情
        </button>
        <button className="secondaryButton">
          <Pencil size={15} />
          修改关联
        </button>
        <button className="secondaryButton">
          <Info size={15} />
          补充信息
        </button>
        <button className="secondaryButton dangerOutline" onClick={onUndo}>
          <Undo2 size={15} />
          撤销本次操作
        </button>
      </div>
    </section>
  );
}

function ActionList({ result, onOpenDetail }: { result: WorkflowApiResult; onOpenDetail: (kind: DetailKind, id: string, title: string) => void }) {
  const items = [
    ...result.createdEntities.map((item) => ({ id: item.id, kind: item.type === "customer" ? "customer" as DetailKind : "activity" as DetailKind, title: item.name, meta: `${entityTypeLabel(item.type)} · ${entityStatusLabel(item.status)}` })),
    ...result.workflows.map((item) => ({ id: item.id, kind: "workflow" as DetailKind, title: workflowLabel(item.workflowType), meta: workflowStatusLabel(item.status) })),
    ...result.tasks.map((item) => ({ id: item.id, kind: "task" as DetailKind, title: item.name, meta: `${item.priority} · ${taskStatusText(item.status)}${item.dueAt ? ` · ${formatShortDate(item.dueAt)}` : ""}` })),
    ...result.orders.map((item) => ({ id: item.id, kind: "order" as DetailKind, title: `${item.quantity ?? "数量待确认"} 台订单`, meta: `${paymentStatusLabel(item.paymentStatus)} · ${fulfillmentStatusLabel(item.fulfillmentStatus)}` })),
    ...result.meetings.map((item) => ({ id: item.id, kind: "meeting" as DetailKind, title: "会议事项", meta: workflowStatusLabel(item.status) }))
  ];

  if (!items.length) return <EmptyLine text="本次只保存了原始业务事件。" />;

  return (
    <div className="actionList">
      {items.map((item) => (
        <button className="actionCard clickableCard" key={`${item.kind}-${item.id}`} onClick={() => onOpenDetail(item.kind, item.id, item.title)}>
          <strong>{item.title}</strong>
          <span>{item.meta}</span>
        </button>
      ))}
    </div>
  );
}

function TodayMustDo({
  tasks,
  projectById,
  customerById,
  orderById,
  onOpen,
  onComplete,
  onSnooze
}: {
  tasks: Task[];
  projectById: Map<string, Project>;
  customerById: Map<string, Customer>;
  orderById: Map<string, OrderRecord>;
  onOpen: (task: Task) => void;
  onComplete: (task: Task) => void;
  onSnooze: (taskId: string) => void | Promise<void>;
}) {
  return (
    <section className="panel mustDoPanel">
      <PanelHeader eyebrow="今日必须处理" title="最优先的事" icon={<Bell size={17} />} />
      <div className="stack">
        {tasks.length ? (
          tasks.map((task) => (
            <MustTaskCard
              key={task.id}
              task={task}
              project={task.projectId ? projectById.get(task.projectId) ?? null : null}
              customer={task.customerId ? customerById.get(task.customerId) ?? null : null}
              order={task.orderId ? orderById.get(task.orderId) ?? null : null}
              onOpen={() => onOpen(task)}
              onComplete={() => onComplete(task)}
              onSnooze={() => onSnooze(task.id)}
            />
          ))
        ) : (
          <EmptyLine text="今天没有必须处理的任务。" />
        )}
      </div>
    </section>
  );
}

function MustTaskCard({
  task,
  project,
  customer,
  order,
  onOpen,
  onComplete,
  onSnooze
}: {
  task: Task;
  project: Project | null;
  customer: Customer | null;
  order: OrderRecord | null;
  onOpen: () => void;
  onComplete: () => void;
  onSnooze: () => void | Promise<void>;
}) {
  return (
    <article className="mustTaskCard">
      <div>
        <div className="recommendationTitle">
          <PriorityBadge priority={task.priority} />
          {task.isDemo ? <DemoBadge /> : null}
          <strong>{naturalTaskTitle(task, order)}</strong>
        </div>
        <p>{customer?.companyName ?? project?.name ?? taskContextLabel(task)}</p>
        <small>为什么今天必须做：{task.reason}</small>
        <small>
          截止：{formatShortDate(task.dueDate)} · 当前状态：{taskStatusLabel[task.status]}{task.workflowInstanceId ? " · 已关联工作流" : ""}
        </small>
      </div>
      <div className="rowActions verticalActions">
        <button className="textButton" onClick={onComplete}>已完成</button>
        <button className="textButton" onClick={onSnooze}>延后</button>
        <button className="textButton" onClick={onOpen}>详情</button>
      </div>
    </article>
  );
}

function RecommendationPanel({
  workspace,
  recommendations,
  onAction,
  onRunAgent,
  onOpen
}: {
  workspace: WorkspaceData;
  recommendations: WorkspaceData["recommendations"];
  onAction: (recommendationId: string, action: string) => void | Promise<void>;
  onRunAgent: () => void | Promise<void>;
  onOpen: (recommendation: RecommendationRecord) => void;
}) {
  const customerById = new Map(workspace.customers.map((customer) => [customer.id, customer]));
  const orderById = new Map(workspace.orders.map((order) => [order.id, order]));
  const latestRun = workspace.agentRuns[0];

  return (
    <section className="panel recommendationPanel">
      <PanelHeader eyebrow="系统主动发现" title="AI 主动建议" icon={<Sparkles size={17} />} />
      <div className="recommendationToolbar">
        <span>{latestRun ? `最近检查：${formatShortDate(latestRun.startedAt)} · ${agentTypeLabel(latestRun.agentType)}` : "当前没有持续 Agent Loop，只能手动触发主动检查。"}</span>
        <button className="secondaryButton compactButton" onClick={onRunAgent}>
          立即主动检查
        </button>
      </div>
      <div className="recommendationList">
        {recommendations.length ? (
          recommendations.map((item) => {
            const customer = item.relatedCustomerId ? customerById.get(item.relatedCustomerId) ?? null : null;
            const order = item.relatedOrderId ? orderById.get(item.relatedOrderId) ?? null : null;
            return (
              <article className="recommendationCard" key={item.id}>
                <button className="recommendationMain clickableReset" onClick={() => onOpen(item)}>
                  <div className="recommendationTitle">
                    <PriorityBadge priority={item.priority} />
                    <span className="actionWord">{recommendationActionWord(item)}</span>
                    <strong>{naturalRecommendationTitle(item, customer, order)}</strong>
                  </div>
                  <p className="observationText">{naturalObservation(item, customer, order)}</p>
                  <div className="microGrid">
                    <span>最晚：{item.suggestedDueAt ? formatShortDate(item.suggestedDueAt) : "待确认"}</span>
                    <span>置信度：{Math.round(item.confidence * 100)}%</span>
                  </div>
                  <small>为什么重要：{item.reason}</small>
                  <small>不处理风险：{item.consequenceIfIgnored}</small>
                  {item.evidence.length ? <small>依据：{item.evidence.slice(0, 2).map((evidence) => naturalEvidence(evidence, order)).join(" / ")}</small> : null}
                </button>
                <div className="recommendationActions">
                  <StatusBadge tone={item.approvalLevel === "auto" ? "green" : item.approvalLevel === "confirm" ? "amber" : "red"}>
                    {approvalLabel(item.approvalLevel)}
                  </StatusBadge>
                  <button className="textButton" onClick={() => onAction(item.id, "done")}>我已处理</button>
                  <button className="textButton" onClick={() => onAction(item.id, "create_task")}>帮我创建任务</button>
                  <button className="textButton" onClick={() => onAction(item.id, "snooze")}>稍后提醒</button>
                  <button className="textButton" onClick={() => onAction(item.id, "inaccurate")}>判断不准确</button>
                  <button className="textButton" onClick={() => onAction(item.id, "dismiss")}>忽略本次</button>
                </div>
              </article>
            );
          })
        ) : (
          <EmptyLine text="暂无高价值主动建议。可以点击立即主动检查。" />
        )}
      </div>
    </section>
  );
}

function TaskBoard({
  tasks,
  allTasks,
  filter,
  projectById,
  customerById,
  editingTaskId,
  taskDraft,
  onFilterChange,
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
  onComplete,
  onSnooze,
  onDelete,
  onOpen
}: {
  tasks: Task[];
  allTasks: Task[];
  filter: TaskFilter;
  projectById: Map<string, Project>;
  customerById: Map<string, Customer>;
  editingTaskId: string | null;
  taskDraft: { name: string; reason: string; dueDate: string };
  onFilterChange: (filter: TaskFilter) => void;
  onEdit: (task: Task) => void;
  onDraftChange: (draft: { name: string; reason: string; dueDate: string }) => void;
  onSave: (taskId: string) => void | Promise<void>;
  onCancel: () => void;
  onComplete: (task: Task) => void;
  onSnooze: (taskId: string) => void | Promise<void>;
  onDelete: (taskId: string) => void | Promise<void>;
  onOpen: (task: Task) => void;
}) {
  return (
    <section className="panel taskBoard" id="tasks">
      <PanelHeader eyebrow="任务明细" title="可执行清单" icon={<ListChecks size={17} />} />
      <div className="filterBar">
        {taskFilters.map((item) => (
          <button key={item.value} className={filter === item.value ? "active" : ""} onClick={() => onFilterChange(item.value)}>
            {item.label}
            <span>{filterTasks(allTasks, item.value).length}</span>
          </button>
        ))}
      </div>
      <div className="stack">
        {tasks.length ? (
          tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              project={task.projectId ? projectById.get(task.projectId) ?? null : null}
              customer={task.customerId ? customerById.get(task.customerId) ?? null : null}
              editingTaskId={editingTaskId}
              taskDraft={taskDraft}
              onEdit={onEdit}
              onDraftChange={onDraftChange}
              onSave={onSave}
              onCancel={onCancel}
              onComplete={onComplete}
              onSnooze={onSnooze}
              onDelete={onDelete}
              onOpen={onOpen}
            />
          ))
        ) : (
          <EmptyLine text={filter === "completed" ? "还没有完成记录。" : "当前分类下没有任务。"} />
        )}
      </div>
    </section>
  );
}

function TaskRow({
  task,
  project,
  customer,
  editingTaskId,
  taskDraft,
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
  onComplete,
  onSnooze,
  onDelete,
  onOpen
}: {
  task: Task;
  project: Project | null;
  customer: Customer | null;
  editingTaskId: string | null;
  taskDraft: { name: string; reason: string; dueDate: string };
  onEdit: (task: Task) => void;
  onDraftChange: (draft: { name: string; reason: string; dueDate: string }) => void;
  onSave: (taskId: string) => void | Promise<void>;
  onCancel: () => void;
  onComplete: (task: Task) => void;
  onSnooze: (taskId: string) => void | Promise<void>;
  onDelete: (taskId: string) => void | Promise<void>;
  onOpen: (task: Task) => void;
}) {
  const isEditing = editingTaskId === task.id;

  if (isEditing) {
    return (
      <article className="taskRow editingTask">
        <PriorityBadge priority={task.priority} />
        <div className="taskEditForm">
          <input value={taskDraft.name} onChange={(event) => onDraftChange({ ...taskDraft, name: event.target.value })} aria-label="任务名称" />
          <textarea value={taskDraft.reason} onChange={(event) => onDraftChange({ ...taskDraft, reason: event.target.value })} rows={2} aria-label="任务原因" />
          <input type="datetime-local" value={taskDraft.dueDate} onChange={(event) => onDraftChange({ ...taskDraft, dueDate: event.target.value })} aria-label="任务截止时间" />
        </div>
        <div className="rowActions">
          <button className="textButton" onClick={() => onSave(task.id)}>保存</button>
          <button className="textButton" onClick={onCancel}>取消</button>
        </div>
      </article>
    );
  }

  return (
    <article className={`taskRow ${task.status === "Completed" ? "completedTask" : ""}`}>
      <button className="taskMain clickableReset" onClick={() => onOpen(task)}>
        <div className="recommendationTitle">
          <PriorityBadge priority={task.priority} />
          {task.isDemo ? <DemoBadge /> : null}
          <strong>{naturalTaskTitle(task, null)}</strong>
        </div>
        <span>{customer?.companyName ?? project?.name ?? taskContextLabel(task)} · {taskStatusLabel[task.status]}</span>
        <small>{task.reason}</small>
      </button>
      <time>{formatShortDate(task.dueDate)}</time>
      <div className="rowActions">
        {task.status !== "Completed" ? (
          <button className="iconButton" onClick={() => onComplete(task)} aria-label="完成任务" title="完成">
            <CheckCircle2 size={15} />
          </button>
        ) : null}
        <button className="iconButton" onClick={() => onSnooze(task.id)} aria-label="延后任务" title="延后">
          <RotateCcw size={15} />
        </button>
        <button className="iconButton" onClick={() => onEdit(task)} aria-label="编辑任务" title="编辑">
          <Pencil size={15} />
        </button>
        <button className="iconButton dangerButton" onClick={() => onDelete(task.id)} aria-label="取消任务" title="取消">
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}

function CheckpointCenter({
  workspace,
  checkpoints,
  onRespond,
  onOpen
}: {
  workspace: WorkspaceData;
  checkpoints: WorkspaceData["checkpoints"];
  onRespond: (checkpointId: string, action: string, extra?: Record<string, unknown>) => void;
  onOpen: (checkpoint: CheckpointRecord) => void;
}) {
  const customerById = new Map(workspace.customers.map((customer) => [customer.id, customer]));
  const orderById = new Map(workspace.orders.map((order) => [order.id, order]));
  const meetingById = new Map(workspace.meetings.map((meeting) => [meeting.id, meeting]));
  const eventById = new Map(workspace.businessEvents.map((event) => [event.id, event]));

  return (
    <section className="panel pendingPanel">
      <PanelHeader eyebrow="待确认中心" title="需要你最少确认的信息" icon={<MessageSquareText size={17} />} />
      <div className="pendingList">
        {checkpoints.length ? checkpoints.map((checkpoint) => {
          const order = checkpoint.relatedOrderId ? orderById.get(checkpoint.relatedOrderId) : null;
          const meeting = checkpoint.relatedMeetingId ? meetingById.get(checkpoint.relatedMeetingId) : null;
          const customer = checkpoint.relatedCustomerId ? customerById.get(checkpoint.relatedCustomerId) : null;
          return (
            <article className="pendingCard" key={checkpoint.id}>
              <button className="clickableReset pendingMain" onClick={() => onOpen(checkpoint)}>
                <StatusBadge tone="amber">{checkpointTypeLabel(checkpoint.checkpointType)}</StatusBadge>
                <strong>{displayCheckpointPrompt(checkpoint, eventById)}</strong>
                <span>
                  {customer?.companyName ?? "客户待关联"}
                  {order ? ` · ${order.quantity || "数量待确认"} 台订单` : ""}
                  {meeting ? ` · ${workflowStatusLabel(meeting.status)}` : ""}
                </span>
                {checkpoint.options.length ? <small>可选：{checkpoint.options.join(" / ")}</small> : null}
              </button>
              <div className="rowActions checkpointActions">
                {checkpoint.checkpointType === "date_time" || checkpoint.checkpointType === "workflow_status" ? (
                  <>
                    <button className="textButton" onClick={() => onRespond(checkpoint.id, "confirmed_time", { dateTime: defaultTomorrowDateTime() })}>已确认时间</button>
                    <button className="textButton" onClick={() => onRespond(checkpoint.id, "not_confirmed")}>3天后提醒</button>
                  </>
                ) : null}
                {checkpoint.checkpointType === "missing_field" ? <button className="textButton" onClick={() => onRespond(checkpoint.id, "not_confirmed")}>暂未补齐</button> : null}
                <button className="textButton" onClick={() => onRespond(checkpoint.id, "paused", { note: "人工暂时搁置" })}>暂停</button>
              </div>
            </article>
          );
        }) : <EmptyLine text="当前没有待确认事项。" />}
      </div>
    </section>
  );
}

function PulsePanel({ activeProjects, highRiskCount, dueTodayCount, waitingCount, onOpen }: { activeProjects: number; highRiskCount: number; dueTodayCount: number; waitingCount: number; onOpen: (filter: string) => void }) {
  return (
    <section className="panel pulsePanel">
      <PanelHeader eyebrow="本周脉冲" title="运营信号" icon={<TimerReset size={17} />} />
      <div className="metricGrid">
        <MetricButton label="活跃项目" value={activeProjects} onClick={() => onOpen("active-projects")} />
        <MetricButton label="高风险" value={highRiskCount} tone="red" onClick={() => onOpen("risks")} />
        <MetricButton label="今日到期" value={dueTodayCount} tone="amber" onClick={() => onOpen("due-today")} />
        <MetricButton label="等待中" value={waitingCount} onClick={() => onOpen("waiting")} />
      </div>
      <button className="pipelineLine clickableReset" onClick={() => onOpen("pipeline")}>
        {["线索", "样机", "报价", "合同", "上市", "增长"].map((stage, index) => (
          <span key={stage}>
            <small>{stage}</small>
            <strong>{[3, 4, 2, 2, 3, 5][index]}</strong>
          </span>
        ))}
      </button>
    </section>
  );
}

function MarketCalendar({ events, countryById, onOpen }: { events: MarketEvent[]; countryById: Map<string, Country>; onOpen: (event: MarketEvent) => void }) {
  return (
    <section className="panel" id="calendar">
      <PanelHeader eyebrow="市场提醒" title="未来 60 天" icon={<Globe2 size={17} />} />
      <div className="marketList">
        {events.length ? events.map((event) => (
          <button className="marketItem clickableCard" key={event.id} onClick={() => onOpen(event)}>
            <div>
              <div className="recommendationTitle">
                <strong>{event.name}</strong>
                <CredibilityBadge status={event.credibilityStatus ?? "needs_verification"} />
                {event.isDemo ? <DemoBadge /> : null}
              </div>
              <span>{countryById.get(event.countryId)?.chineseName} · {marketEventTypeLabel[event.eventType]} · {event.sourceName ?? "来源待确认"}</span>
            </div>
            <div className="marketDue">
              <strong>{daysUntil(event.eventDate)}天</strong>
              <span>{eventImportanceLabel[event.importance]}</span>
            </div>
          </button>
        )) : <EmptyLine text="当前没有已验证的市场节点。接入市场检索后会自动更新。" />}
      </div>
    </section>
  );
}

function KnowledgePanel({ knowledge, countryById, onOpen }: { knowledge: KnowledgeItem[]; countryById: Map<string, Country>; onOpen: (item: KnowledgeItem) => void }) {
  return (
    <section className="panel" id="knowledge">
      <PanelHeader eyebrow="知识沉淀" title="最新经验与市场动态" icon={<Database size={17} />} />
      <div className="knowledgeList">
        {knowledge.length ? knowledge.map((item) => (
          <button className="clickableCard knowledgeCard" key={item.id} onClick={() => onOpen(item)}>
            <div className="recommendationTitle">
              <strong>{item.title}</strong>
              <CredibilityBadge status={item.credibilityStatus ?? "needs_verification"} />
              {item.isDemo ? <DemoBadge /> : null}
            </div>
            <p>{item.summary}</p>
            <small>{item.sourceName ?? "来源待确认"}{item.relatedCountryId ? ` · ${countryById.get(item.relatedCountryId)?.chineseName ?? ""}` : ""}</small>
          </button>
        )) : <EmptyLine text="当前没有知识记录。后续可接入 AI 市场动态和行业新闻。" />}
      </div>
    </section>
  );
}

function CustomerManagement({
  workspace,
  selectedCustomer,
  onSelectCustomer,
  countryById,
  productById,
  onMarkOrderPaid,
  onOpen
}: {
  workspace: WorkspaceData;
  selectedCustomer: Customer;
  onSelectCustomer: (customerId: string) => void;
  countryById: Map<string, Country>;
  productById: Map<string, Product>;
  onMarkOrderPaid: (orderId: string) => void | Promise<void>;
  onOpen: (kind: DetailKind, id: string, title: string) => void;
}) {
  const metrics = getCustomerMetrics(selectedCustomer, workspace);
  const country = countryById.get(selectedCustomer.countryId);
  const projects = workspace.projects.filter((project) => project.customerId === selectedCustomer.id);
  const inventory = workspace.inventory.filter((item) => item.customerId === selectedCustomer.id);
  const contacts = workspace.contacts.filter((contact) => contact.customerId === selectedCustomer.id);
  const workflows = workspace.workflows.filter((workflow) => workflow.relatedCustomerId === selectedCustomer.id && !["closed", "cancelled"].includes(workflow.status));
  const meetings = workspace.meetings.filter((meeting) => meeting.customerId === selectedCustomer.id);
  const orders = workspace.orders.filter((order) => order.customerId === selectedCustomer.id);
  const pendingShipments = orders.filter((order) => order.status === "Paid" && order.fulfillmentStatus !== "shipped");
  const primaryCurrency = metrics.paidOrders[0]?.currency ?? orders[0]?.currency ?? "USD";

  return (
    <section className="panel customerPanel" id="customers">
      <PanelHeader eyebrow="客户管理" title="客户经营视图" icon={<Users size={17} />} />
      <div className="customerChartGrid">
        {workspace.customers.slice(0, 6).map((customer) => {
          const customerMetrics = getCustomerMetrics(customer, workspace);
          const risk = workspace.risks.filter((item) => workspace.projects.find((project) => project.id === item.projectId)?.customerId === customer.id).length;
          return (
            <button className="barRow" key={customer.id} onClick={() => onSelectCustomer(customer.id)}>
              <span>{customer.companyName}</span>
              <div><i style={{ width: `${Math.min(100, customerMetrics.inventoryQty / 3)}%` }} /></div>
              <strong>{customerMetrics.inventoryQty} 库存 · {risk} 风险</strong>
            </button>
          );
        })}
      </div>

      <div className="customerLayout">
        <div className="customerList">
          {workspace.customers.map((customer) => {
            const itemMetrics = getCustomerMetrics(customer, workspace);
            return (
              <button key={customer.id} className={customer.id === selectedCustomer.id ? "customerButton active" : "customerButton"} onClick={() => onSelectCustomer(customer.id)}>
                <strong>{customer.companyName}</strong>
                <span>{countryById.get(customer.countryId)?.chineseName} · 库存 {itemMetrics.inventoryQty}{customer.isDemo ? " · 演示" : ""}</span>
              </button>
            );
          })}
        </div>

        <div className="customerDetail">
          <div className="customerHero">
            <button className="clickableReset" onClick={() => onOpen("customer", selectedCustomer.id, selectedCustomer.companyName)}>
              <p className="eyebrow">客户详情</p>
              <h2>{selectedCustomer.companyName}</h2>
              <span>{country?.chineseName} / {country?.region} · 等级 {selectedCustomer.tier}</span>
            </button>
            <StatusBadge tone={selectedCustomer.investmentLevel === "High" ? "green" : "amber"}>投入 {selectedCustomer.investmentLevel}</StatusBadge>
          </div>

          <div className="customerMetrics">
            <MetricButton label="库存" value={metrics.inventoryQty} tone={metrics.inventoryQty > 150 ? "amber" : "blue"} onClick={() => onOpen("customer", selectedCustomer.id, "库存明细")} />
            <MetricButton label="本季度已付款数量" value={metrics.paidQuarterQty} onClick={() => onOpen("order", orders[0]?.id, "本季度订单")} />
            <MetricButton label="今年已付款数量" value={metrics.paidYearQty} onClick={() => onOpen("order", orders[0]?.id, "年度订单")} />
            <button className="metric moneyMetric clickableReset" onClick={() => onOpen("customer", selectedCustomer.id, "价格与成交")}>
              <span>成交均价</span>
              <strong>{metrics.averagePaidUnitPrice ? formatCurrency(metrics.averagePaidUnitPrice, primaryCurrency) : "待确认"}</strong>
            </button>
          </div>

          <div className="customerInfoGrid">
            <InfoBox title="地区" value={`${country?.chineseName ?? "-"} · ${country?.timezone ?? "-"}`} />
            <InfoBox title="预警逻辑" value={`运输周期与工作日会按 ${country?.chineseName ?? "客户地区"} 调整`} />
            <InfoBox title="渠道" value={[...selectedCustomer.channelCapability, ...new Set(metrics.paidOrders.map((order) => order.channel))].join(" / ") || "待补充"} />
            <InfoBox title="项目" value={`${projects.length} 个项目，当前 ${projects.filter((project) => project.stageStatus === "Active").length} 个活跃`} />
          </div>

          <div className="customerSubgrid">
            <MiniSection title="联系人关系" empty="暂无联系人">{contacts.map((contact) => <button key={contact.id} onClick={() => onOpen("customer", selectedCustomer.id, contact.name)}><span>{contact.name} · {contact.role ?? "角色待确认"}</span><strong>{contact.decisionRole ?? entityStatusLabel(contact.entityStatus)}</strong></button>)}</MiniSection>
            <MiniSection title="活跃工作流" empty="暂无活跃工作流">{workflows.map((workflow) => <button key={workflow.id} onClick={() => onOpen("workflow", workflow.id, workflowLabel(workflow.workflowType))}><span>{workflowLabel(workflow.workflowType)}</span><strong>{workflowStatusLabel(workflow.status)}</strong></button>)}</MiniSection>
            <MiniSection title="产品与库存" empty="暂无库存">{inventory.map((item) => <button key={item.id} onClick={() => onOpen("customer", selectedCustomer.id, "产品信息")}><span>{productById.get(item.productId)?.name ?? "待确认产品"}</span><strong>{item.quantity}</strong></button>)}</MiniSection>
            <MiniSection title="待付款订单" empty="暂无待付款订单">{metrics.pendingOrders.map((order) => <div key={order.id}><span>{productById.get(order.productId)?.name ?? "待确认产品"} · {order.quantity} 台</span><button className="textButton" onClick={() => onMarkOrderPaid(order.id)}>标记已付款</button></div>)}</MiniSection>
            <MiniSection title="待发货" empty="暂无待发货订单">{pendingShipments.map((order) => <button key={order.id} onClick={() => onOpen("order", order.id, `${selectedCustomer.companyName} ${order.quantity} 台订单`)}><span>{productById.get(order.productId)?.name ?? "待确认产品"} · {order.quantity} 台</span><strong>{fulfillmentStatusLabel(order.fulfillmentStatus ?? "ready_to_ship")}</strong></button>)}</MiniSection>
            <MiniSection title="会议" empty="暂无会议">{meetings.map((meeting) => <button key={meeting.id} onClick={() => onOpen("meeting", meeting.id, "会议详情")}><span>{meeting.scheduledAt ? formatShortDate(meeting.scheduledAt) : "时间待确认"}</span><strong>{workflowStatusLabel(meeting.status)}</strong></button>)}</MiniSection>
            <MiniSection title="订单详情" empty="暂无订单">{orders.slice(0, 6).map((order) => <button key={order.id} onClick={() => onOpen("order", order.id, `${selectedCustomer.companyName} ${order.quantity} 台订单`)}><span>{productById.get(order.productId)?.name ?? "待确认产品"} · {order.quantity} 台 · {paymentStatusLabel(order.paymentStatus ?? order.status)}</span><strong>{formatCurrency(order.amount, order.currency)}</strong></button>)}</MiniSection>
            <MiniSection title="编辑产品信息" empty="暂无产品入口"><button onClick={() => onOpen("customer", selectedCustomer.id, "产品信息编辑")}><span>补充产品名称、型号、价格、库存</span><strong>进入详情</strong></button></MiniSection>
          </div>
        </div>
      </div>
    </section>
  );
}

function ActivityTimeline({ workspace, onOpen }: { workspace: WorkspaceData; onOpen: (id: string, title: string) => void }) {
  const eventById = new Map(workspace.businessEvents.map((event) => [event.id, event]));
  const taskEvents = workspace.tasks
    .filter((task) => task.sourceEventId)
    .slice(0, 8)
    .map((task) => ({ id: `${task.id}-task`, title: `自动任务：${task.name}`, body: task.reason, time: task.dueDate, source: task.sourceEventId ?? null }));
  const eventItems = workspace.businessEvents.slice(0, 10).map((event) => ({
    id: event.id,
    title: businessEventLabel(event.eventType),
    body: event.rawText,
    time: event.capturedAt,
    source: event.id
  }));
  const items = [...eventItems, ...taskEvents].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 12);

  return (
    <section className="panel">
      <PanelHeader eyebrow="Activity Timeline" title="原始输入与自动动作" icon={<History size={17} />} />
      <p className="panelHelp">这里用于审计和回溯：你输入了什么、AI 怎么理解、系统自动创建了什么、人工又改了什么。</p>
      <div className="timelineList">
        {items.length ? items.map((item) => {
          const sourceEvent = item.source ? eventById.get(item.source) : null;
          return (
            <button className="timelineItem clickableCard" key={item.id} onClick={() => onOpen(item.source ?? item.id, item.title)}>
              <time>{formatShortDate(item.time)}</time>
              <div>
                <strong>{item.title}</strong>
                <span>{item.body}</span>
                {sourceEvent?.processingLog.length ? <small>{humanizeLog(sourceEvent.processingLog[0])}</small> : null}
              </div>
            </button>
          );
        }) : <EmptyLine text="暂无业务事件，输入一条客户反馈后会自动出现时间线。" />}
      </div>
    </section>
  );
}

function ProjectMap({ projects, customerById, countryById, onOpen }: { projects: Project[]; customerById: Map<string, Customer>; countryById: Map<string, Country>; onOpen: (project: Project) => void }) {
  return (
    <section className="panel dataPanel">
      <PanelHeader eyebrow="项目地图" title="当前运营面" icon={<ArrowUpRight size={17} />} />
      <p className="panelHelp">这部分用来回答：每个项目当前到哪一步、卡在哪里、下一步是什么。</p>
      <div className="tableLike">
        {projects.map((project) => (
          <button className="tableRow clickableCard" key={project.id} onClick={() => onOpen(project)}>
            <div>
              <strong>{project.name}</strong>
              <span>{customerById.get(project.customerId)?.companyName} · {countryById.get(project.countryId)?.chineseName}</span>
            </div>
            <StatusBadge tone={stageTone(project.healthLevel)}>{stageLabel[project.currentStage]}</StatusBadge>
            <PriorityBadge priority={project.priority} />
            <span className="dueText">{formatShortDate(project.nextActionDue)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function SystemStatusCenter({
  status,
  showDemo,
  onToggleDemo,
  onClearDemo,
  onTestFeishu,
  feishuTesting
}: {
  status: SystemStatus;
  showDemo: boolean;
  onToggleDemo: () => void;
  onClearDemo: () => void;
  onTestFeishu: () => void | Promise<void>;
  feishuTesting: boolean;
}) {
  return (
    <section className="panel statusCenter" id="system-status">
      <PanelHeader eyebrow="运行状态" title="真实接入与 Mock 状态" icon={<Settings2 size={17} />} />
      <div className="statusGrid">
        <StatusItem label="Database" value={status.database === "connected" ? `Connected · ${status.databaseMode}` : "Disconnected"} tone={status.database === "connected" ? "green" : "red"} />
        <StatusItem label="OpenAI" value={status.openAI === "live" ? "Live" : status.openAI === "mock" ? "Mock / Dry Run" : "Disabled"} tone={status.openAI === "live" ? "green" : "amber"} />
        <StatusItem label="Scheduler" value={status.scheduler === "running" ? "Running" : "Stopped"} tone={status.scheduler === "running" ? "green" : "amber"} />
        <StatusItem label="Job Queue" value={status.jobQueue} tone={status.jobQueue === "error" ? "red" : status.jobQueue === "running" ? "green" : "amber"} />
        <StatusItem label="Market Research" value={status.marketResearch === "live" ? "Live" : "Mock / Not real-time"} tone={status.marketResearch === "live" ? "green" : "amber"} />
        <StatusItem label="Feishu" value={status.feishu === "connected" ? "Connected" : "Not Configured"} tone={status.feishu === "connected" ? "green" : "amber"} />
        <StatusItem label="Browser Extension" value={extensionStatusLabel(status.browserExtension)} tone={status.browserExtension === "available" ? "green" : "amber"} />
        <StatusItem label="Last Agent Run" value={status.lastAgentRun ? formatShortDate(status.lastAgentRun) : "No recent run"} tone="blue" />
      </div>
      <div className="statusActions">
        <button className="secondaryButton" onClick={onToggleDemo}>{showDemo ? "隐藏演示数据" : "显示演示数据"}</button>
        <button className="secondaryButton" onClick={onClearDemo}>清除演示数据视图</button>
        <button className="secondaryButton" onClick={onTestFeishu} disabled={feishuTesting}>
          {feishuTesting ? <Loader2 className="spin" size={15} /> : <Send size={15} />}
          飞书 Mock 测试
        </button>
      </div>
      <p className="panelHelp">飞书尚未配置时不影响 Web 工作台使用；当前测试会走 Mock，不会真的发送外部消息。</p>
    </section>
  );
}

function DetailDrawer({
  detail,
  workspace,
  maps,
  onClose,
  onOpen
}: {
  detail: DetailState;
  workspace: WorkspaceData;
  maps: {
    customerById: Map<string, Customer>;
    projectById: Map<string, Project>;
    countryById: Map<string, Country>;
    productById: Map<string, Product>;
    orderById: Map<string, OrderRecord>;
    contactById: Map<string, { name: string }>;
  };
  onClose: () => void;
  onOpen: (detail: DetailState) => void;
}) {
  if (!detail) return null;

  const content = buildDetailContent(detail, workspace, maps, onOpen);

  return (
    <aside className="drawerBackdrop" role="dialog" aria-modal="true">
      <div className="drawer">
        <header>
          <div>
            <p className="eyebrow">{detailKindLabel(detail.kind)}</p>
            <h2>{detail.title}</h2>
          </div>
          <button className="iconButton" onClick={onClose} aria-label="关闭详情">
            <X size={16} />
          </button>
        </header>
        <div className="drawerBody">{content}</div>
      </div>
    </aside>
  );
}

function buildDetailContent(detail: NonNullable<DetailState>, workspace: WorkspaceData, maps: Parameters<typeof DetailDrawer>[0]["maps"], onOpen: (detail: DetailState) => void) {
  if (detail.kind === "task") {
    const task = workspace.tasks.find((item) => item.id === detail.id);
    if (!task) return <EmptyLine text="任务不存在或已被撤销。" />;
    return (
      <DetailStack
        rows={[
          ["任务名称", task.name],
          ["状态", taskStatusLabel[task.status]],
          ["优先级", task.priority],
          ["截止时间", formatShortDate(task.dueDate)],
          ["创建原因", task.reason],
          ["关联客户", task.customerId ? maps.customerById.get(task.customerId)?.companyName ?? "客户待关联" : "未关联"],
          ["关联项目", task.projectId ? maps.projectById.get(task.projectId)?.name ?? "项目待关联" : "未关联"],
          ["关联订单", task.orderId ? orderDisplayName(maps.orderById.get(task.orderId), maps.customerById, maps.productById) : "未关联"],
          ["来源原文", task.sourceEventId ? workspace.businessEvents.find((event) => event.id === task.sourceEventId)?.rawText ?? "来源待确认" : "无"]
        ]}
      >
        {task.history?.length ? <MiniHistory items={task.history} /> : <EmptyLine text="暂无任务历史。" />}
      </DetailStack>
    );
  }

  if (detail.kind === "market") {
    const event = workspace.marketEvents.find((item) => item.id === detail.id);
    if (!event) return <EmptyLine text="市场节点不存在。" />;
    return (
      <DetailStack
        rows={[
          ["国家", maps.countryById.get(event.countryId)?.chineseName ?? "待确认"],
          ["类型", marketEventTypeLabel[event.eventType]],
          ["日期", formatShortDate(event.eventDate)],
          ["来源", event.sourceName ?? "来源待确认"],
          ["可信状态", credibilityLabel(event.credibilityStatus ?? "needs_verification")],
          ["置信度", `${Math.round((event.confidence ?? 0) * 100)}%`],
          ["推荐准备周期", `${event.recommendedPrepDays ?? 0} 天`],
          ["建议动作", event.suggestedAction]
        ]}
      >
        <CampaignTimeline event={event} />
      </DetailStack>
    );
  }

  if (detail.kind === "knowledge") {
    const item = workspace.knowledge.find((entry) => entry.id === detail.id);
    if (!item) return <EmptyLine text="知识记录不存在。" />;
    return (
      <DetailStack
        rows={[
          ["摘要", item.summary],
          ["来源", item.sourceName ?? "来源待确认"],
          ["可信状态", credibilityLabel(item.credibilityStatus ?? "needs_verification")],
          ["置信度", `${Math.round((item.confidence ?? 0) * 100)}%`],
          ["地区", item.relatedCountryId ? maps.countryById.get(item.relatedCountryId)?.chineseName ?? "待确认" : "未关联"],
          ["状态", item.status]
        ]}
      />
    );
  }

  if (detail.kind === "order") {
    const order = workspace.orders.find((item) => item.id === detail.id) ?? workspace.orders[0];
    if (!order) return <EmptyLine text="暂无订单。" />;
    return (
      <DetailStack
        rows={[
          ["订单", orderDisplayName(order, maps.customerById, maps.productById)],
          ["付款", paymentStatusLabel(order.paymentStatus ?? order.status)],
          ["发货", fulfillmentStatusLabel(order.fulfillmentStatus ?? "reported")],
          ["订单日期", formatShortDate(order.orderDate)],
          ["金额", formatCurrency(order.amount, order.currency)],
          ["物流单号", order.trackingNumber ?? "待补充"],
          ["高级信息", order.id]
        ]}
      />
    );
  }

  if (detail.kind === "status") {
    return <SystemStatusReadout status={workspace.systemStatus} />;
  }

  if (detail.kind === "pulse" || detail.kind === "kpi") {
    return (
      <div className="drawerList">
        {workspace.tasks.slice(0, 10).map((task) => (
          <button key={task.id} className="drawerListItem" onClick={() => onOpen({ kind: "task", id: task.id, title: task.name })}>
            <strong>{task.name}</strong>
            <span>{taskStatusLabel[task.status]} · {formatShortDate(task.dueDate)}</span>
          </button>
        ))}
      </div>
    );
  }

  if (detail.kind === "activity") {
    const event = workspace.businessEvents.find((item) => item.id === detail.id);
    if (!event) return <EmptyLine text="暂无对应原始输入。" />;
    return (
      <DetailStack
        rows={[
          ["原始输入", event.rawText],
          ["事件类型", businessEventLabel(event.eventType)],
          ["来源", sourceLabel(event.source)],
          ["发生时间", formatShortDate(event.occurredAt)],
          ["状态", event.status]
        ]}
      >
        <MiniHistory items={event.processingLog.map(humanizeLog)} />
      </DetailStack>
    );
  }

  return (
    <div className="drawerList">
      <p className="panelHelp">这里是 {detail.title} 的详情入口。下一步会继续补充更完整的编辑表单和历史记录。</p>
      {workspace.projects.slice(0, 8).map((project) => (
        <button className="drawerListItem" key={project.id} onClick={() => onOpen({ kind: "project", id: project.id, title: project.name })}>
          <strong>{project.name}</strong>
          <span>{stageLabel[project.currentStage]} · {formatShortDate(project.nextActionDue)}</span>
        </button>
      ))}
    </div>
  );
}

function GlobalSearch({ query, onQueryChange, results, onOpen }: { query: string; onQueryChange: (value: string) => void; results: SearchResult[]; onOpen: (result: SearchResult) => void }) {
  return (
    <div className="searchWrap">
      <label className="searchBox">
        <Search size={16} />
        <input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="搜索客户、联系人、任务、订单、150台、原始输入..." aria-label="全局搜索" />
      </label>
      {query.trim() ? (
        <div className="searchResults">
          {results.length ? results.map((result) => (
            <button key={`${result.type}-${result.id}`} onClick={() => onOpen(result)}>
              <strong>{result.title}</strong>
              <span>{detailKindLabel(result.type)} · {result.subtitle}</span>
              {result.status ? <small>{result.status}</small> : null}
            </button>
          )) : (
            <div className="searchEmpty">
              <strong>没有找到结果</strong>
              <span>可以用“{query.trim()}”创建候选客户或联系人。</span>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function TaskCompletionModal({ task, onClose, onSubmit }: { task: Task; onClose: () => void; onSubmit: (outcome: TaskOutcome, note?: string) => void | Promise<void> }) {
  const [note, setNote] = useState("");
  const options = taskOutcomeOptions(task);

  return (
    <div className="modalBackdrop" role="dialog" aria-modal="true">
      <section className="modal">
        <header>
          <div>
            <p className="eyebrow">完成任务前确认结果</p>
            <h2>{task.name}</h2>
          </div>
          <button className="iconButton" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </header>
        <p className="panelHelp">不同结果会推进不同工作流，不会简单把任务关闭。</p>
        <div className="modalOptions">
          {options.map((option) => (
            <button key={option.value} onClick={() => onSubmit(option.value, note)}>
              <strong>{option.label}</strong>
              <span>{option.description}</span>
            </button>
          ))}
        </div>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} placeholder="可选备注" />
      </section>
    </div>
  );
}

function SystemPills({ status }: { status: SystemStatus }) {
  return (
    <div className="systemPills">
      <span>AI：{status.openAI === "live" ? "实时" : "Mock"}</span>
      <span>市场情报：{status.marketResearch === "live" ? "实时" : "待接入"}</span>
      <span>飞书：{status.feishu === "connected" ? "已连接" : "未连接"}</span>
    </div>
  );
}

function PanelHeader({ eyebrow, title, icon }: { eyebrow: string; title: string; icon: ReactNode }) {
  return (
    <div className="panelHeader">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      <div className="iconBox">{icon}</div>
    </div>
  );
}

function ResultBox({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="entityBox">
      <span>{label}</span>
      <strong>{value}</strong>
      {note ? <small>{note}</small> : null}
    </div>
  );
}

function ModuleCard({ eyebrow, title, icon, count, help, onClick }: { eyebrow: string; title: string; icon: ReactNode; count: number; help: string; onClick: () => void }) {
  return (
    <button className="panel moduleCard clickableCard" onClick={onClick}>
      <PanelHeader eyebrow={eyebrow} title={title} icon={icon} />
      <strong>{count}</strong>
      <span>{help}</span>
    </button>
  );
}

function MiniSection({ title, empty, children }: { title: string; empty: string; children: ReactNode[] | ReactNode }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children;
  return (
    <section>
      <h3>{title}</h3>
      <div className="miniTable">
        {Array.isArray(items) && items.length === 0 ? <EmptyLine text={empty} /> : items}
      </div>
    </section>
  );
}

function InfoBox({ title, value }: { title: string; value: string }) {
  return (
    <div className="infoBox">
      <span>{title}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MetricButton({ label, value, tone = "blue", onClick }: { label: string; value: number; tone?: "blue" | "red" | "amber"; onClick: () => void }) {
  return (
    <button className={`metric clickableReset ${tone}`} onClick={onClick}>
      <span>{label}</span>
      <strong>{value}</strong>
    </button>
  );
}

function EmptyLine({ text }: { text: string }) {
  return (
    <div className="emptyLine">
      <CheckCircle2 size={16} />
      {text}
    </div>
  );
}

function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priorityBadge ${priority.toLowerCase()}`}>{priority}</span>;
}

function StatusBadge({ children, tone }: { children: ReactNode; tone: "green" | "amber" | "red" | "blue" }) {
  return <span className={`statusBadge ${tone}`}>{children}</span>;
}

function DemoBadge() {
  return <span className="demoBadge">演示</span>;
}

function CredibilityBadge({ status }: { status: NonNullable<MarketEvent["credibilityStatus"]> }) {
  const tone = status === "verified" || status === "sourced" ? "green" : status === "mock" || status === "needs_verification" ? "amber" : status === "expired" ? "red" : "blue";
  return <StatusBadge tone={tone}>{credibilityLabel(status)}</StatusBadge>;
}

function StatusItem({ label, value, tone }: { label: string; value: string; tone: "green" | "amber" | "red" | "blue" }) {
  return (
    <div className="statusItem">
      <span>{label}</span>
      <StatusBadge tone={tone}>{value}</StatusBadge>
    </div>
  );
}

function DetailStack({ rows, children }: { rows: Array<[string, string]>; children?: ReactNode }) {
  return (
    <div className="detailStack">
      {rows.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value || "待确认"}</strong>
        </div>
      ))}
      {children}
    </div>
  );
}

function MiniHistory({ items }: { items: string[] }) {
  return (
    <div className="miniHistory">
      <p className="eyebrow">Activity History</p>
      {items.map((item) => <span key={item}>{item}</span>)}
    </div>
  );
}

function CampaignTimeline({ event }: { event: MarketEvent }) {
  const steps = [-90, -75, -60, -45, -30, -14, -3, 7, 14];
  const eventDate = new Date(event.eventDate);
  const now = new Date();
  return (
    <div className="campaignTimeline">
      <p className="eyebrow">营销倒排计划</p>
      {steps.map((offset) => {
        const stepDate = new Date(eventDate);
        stepDate.setDate(eventDate.getDate() + offset);
        const done = stepDate < now;
        const current = Math.abs(stepDate.getTime() - now.getTime()) < 3 * 24 * 60 * 60 * 1000;
        return (
          <div key={offset} className={current ? "current" : done ? "done" : ""}>
            <strong>{offset < 0 ? `T${offset}` : `T+${offset}`}</strong>
            <span>{formatShortDate(stepDate.toISOString())}</span>
            <small>{current ? "当前应处理" : done ? "已逾期/待复盘" : "尚未开始"}</small>
          </div>
        );
      })}
    </div>
  );
}

function SystemStatusReadout({ status }: { status: SystemStatus }) {
  return (
    <DetailStack
      rows={[
        ["Database", `${status.database} / ${status.databaseMode}`],
        ["OpenAI", status.openAI],
        ["Scheduler", status.scheduler],
        ["Job Queue", status.jobQueue],
        ["Market Research", status.marketResearch],
        ["Feishu", status.feishu],
        ["Browser Extension", extensionStatusLabel(status.browserExtension)],
        ["Last Agent Run", status.lastAgentRun ? formatShortDate(status.lastAgentRun) : "无"]
      ]}
    />
  );
}

function CircleDotIcon() {
  return <span className="navDot" />;
}

const taskFilters: Array<{ value: TaskFilter; label: string }> = [
  { value: "must", label: "必须处理" },
  { value: "suggested", label: "建议处理" },
  { value: "overdue", label: "已逾期" },
  { value: "waiting_customer", label: "等待客户" },
  { value: "waiting_internal", label: "等待内部" },
  { value: "scheduled", label: "已安排" },
  { value: "snoozed", label: "已延后" },
  { value: "completed", label: "已完成" },
  { value: "all", label: "全部" }
];

function sortMustTasks(tasks: Task[], risks: RiskEvent[]) {
  const riskyProjects = new Set(risks.filter((risk) => risk.level === "High" || risk.level === "Critical").map((risk) => risk.projectId));
  return tasks
    .filter((task) => task.status !== "Completed" && task.status !== "Cancelled")
    .filter((task) => task.priority === "P0" || daysUntil(task.dueDate) <= 0 || (task.projectId && riskyProjects.has(task.projectId)) || ["payment_follow_up", "order_ship", "meeting_time_confirm"].includes(task.taskType ?? ""))
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || daysUntil(a.dueDate) - daysUntil(b.dueDate));
}

function filterTasks(tasks: Task[], filter: TaskFilter) {
  const active = tasks.filter((task) => task.status !== "Cancelled");
  if (filter === "all") return active;
  if (filter === "must") return sortMustTasks(active, []);
  if (filter === "suggested") return active.filter((task) => task.status === "Action Required" && task.priority !== "P0" && daysUntil(task.dueDate) > 0);
  if (filter === "overdue") return active.filter((task) => task.status !== "Completed" && daysUntil(task.dueDate) < 0);
  if (filter === "waiting_customer") return active.filter((task) => task.status === "Waiting Customer");
  if (filter === "waiting_internal") return active.filter((task) => task.status === "Waiting Internal");
  if (filter === "scheduled") return active.filter((task) => task.status === "Scheduled" || daysUntil(task.dueDate) > 0);
  if (filter === "snoozed") return active.filter((task) => task.status !== "Completed" && task.history?.some((item) => item.includes("延后")));
  return active.filter((task) => task.status === "Completed");
}

function buildSearchResults(query: string, workspace: WorkspaceData, maps: { customerById: Map<string, Customer>; projectById: Map<string, Project>; countryById: Map<string, Country>; productById: Map<string, Product> }): SearchResult[] {
  const needle = normalize(query);
  if (!needle) return [];
  const results: SearchResult[] = [];
  const hit = (...values: Array<string | number | null | undefined>) => values.some((value) => normalize(String(value ?? "")).includes(needle));

  for (const customer of workspace.customers) {
    if (hit(customer.companyName, customer.originalMention, customer.aliases?.join(" "), maps.countryById.get(customer.countryId)?.chineseName)) {
      results.push({ type: "customer", id: customer.id, title: customer.companyName, subtitle: maps.countryById.get(customer.countryId)?.chineseName ?? "地区待确认", status: customer.entityStatus });
    }
  }
  for (const contact of workspace.contacts) {
    if (hit(contact.name, contact.originalMention, contact.role, contact.decisionRole)) {
      results.push({ type: "customer", id: contact.customerId ?? contact.id, title: contact.name, subtitle: "联系人", status: contact.entityStatus });
    }
  }
  for (const task of workspace.tasks) {
    if (hit(task.name, task.reason, task.taskType, task.sourceEventId)) results.push({ type: "task", id: task.id, title: task.name, subtitle: taskStatusLabel[task.status], status: formatShortDate(task.dueDate) });
  }
  for (const order of workspace.orders) {
    if (hit(order.quantity, orderDisplayName(order, maps.customerById, maps.productById), order.paymentStatus, order.fulfillmentStatus)) results.push({ type: "order", id: order.id, title: orderDisplayName(order, maps.customerById, maps.productById), subtitle: paymentStatusLabel(order.paymentStatus ?? order.status), status: fulfillmentStatusLabel(order.fulfillmentStatus ?? "reported") });
  }
  for (const event of workspace.businessEvents) {
    if (hit(event.rawText, event.eventType)) results.push({ type: "activity", id: event.id, title: event.rawText, subtitle: businessEventLabel(event.eventType), status: sourceLabel(event.source) });
  }
  for (const market of workspace.marketEvents) {
    if (hit(market.name, market.suggestedAction, maps.countryById.get(market.countryId)?.chineseName)) results.push({ type: "market", id: market.id, title: market.name, subtitle: maps.countryById.get(market.countryId)?.chineseName ?? "市场", status: credibilityLabel(market.credibilityStatus ?? "needs_verification") });
  }
  for (const item of workspace.knowledge) {
    if (hit(item.title, item.summary, item.sourceName)) results.push({ type: "knowledge", id: item.id, title: item.title, subtitle: item.sourceName ?? "知识", status: credibilityLabel(item.credibilityStatus ?? "needs_verification") });
  }

  return results.slice(0, 12);
}

function hideDemoWorkspace(workspace: WorkspaceData): WorkspaceData {
  return {
    ...workspace,
    customers: workspace.customers.filter((item) => !item.isDemo),
    contacts: workspace.contacts.filter((item) => !item.isDemo),
    orders: workspace.orders.filter((item) => !item.isDemo),
    tasks: workspace.tasks.filter((item) => !item.isDemo),
    marketEvents: workspace.marketEvents.filter((item) => !item.isDemo),
    knowledge: workspace.knowledge.filter((item) => !item.isDemo)
  };
}

function naturalTaskTitle(task: Task, order: OrderRecord | null) {
  if (task.taskType === "order_ship" || task.name.includes("出货") || task.name.includes("发货")) return `${task.priority} 付款后需要安排 ${order?.quantity ?? ""} 台订单发货`.replace(/\s+/g, " ").trim();
  return task.name;
}

function naturalRecommendationTitle(item: RecommendationRecord, customer: Customer | null, order: OrderRecord | null) {
  if (item.relatedOrderId || item.recommendationType.includes("order")) {
    const customerName = customer?.companyName ?? "客户";
    const qty = order?.quantity ? `${order.quantity} 台` : "";
    if (item.title.includes("发货") || item.recommendedAction.includes("发货") || item.recommendedAction.includes("出货")) return `今天确认${customerName}${qty}订单的发货安排`;
    if (item.title.includes("付款") || item.recommendedAction.includes("付款")) return `今天确认${customerName}${qty}订单的付款状态`;
  }
  return item.title.replace(/订单\s+[A-Z0-9-]+\s*/g, "");
}

function naturalObservation(item: RecommendationRecord, customer: Customer | null, order: OrderRecord | null) {
  if (order) {
    const customerName = customer?.companyName ?? "客户";
    return `${customerName}的 ${order.quantity || "数量待确认"} 台订单现在是“${fulfillmentStatusLabel(order.fulfillmentStatus ?? "reported")}”。`;
  }
  return item.observation.replace(/订单\s+[A-Z0-9-]+\s*/g, "这笔订单").replace(/[a-z_]+/g, (value) => workflowStatusLabel(value));
}

function naturalEvidence(evidence: string, order: OrderRecord | null) {
  if (!order) return evidence.replace(/订单\s+[A-Z0-9-]+/g, "相关订单");
  return evidence
    .replace(/订单\s+[A-Z0-9-]+/g, `${order.quantity || "数量待确认"} 台订单`)
    .replace(/payment_confirmed/g, "已确认付款")
    .replace(/ready_to_ship/g, "待发货")
    .replace(/awaiting_payment/g, "等待付款")
    .replace(/details_pending/g, "详情待补充")
    .replace(/shipped/g, "已发货");
}

function recommendationActionWord(item: RecommendationRecord) {
  const text = `${item.title} ${item.recommendedAction}`;
  if (/发货|出货/.test(text)) return "发货";
  if (/付款|到账/.test(text)) return "付款";
  if (/库存|动销/.test(text)) return "动销";
  if (/会议|时间/.test(text)) return "确认";
  return "跟进";
}

function taskOutcomeOptions(task: Task): Array<{ value: TaskOutcome; label: string; description: string }> {
  if (task.taskType?.includes("payment")) {
    return [
      { value: "actual_paid", label: "已实际到账", description: "更新订单为已付款，并创建发货任务。" },
      { value: "customer_said_paid", label: "客户说已付，财务未确认", description: "任务转为等待内部，明天再确认。" },
      { value: "not_paid", label: "尚未付款", description: "保留任务并 3 个工作日后提醒。" }
    ];
  }
  if (task.taskType === "order_ship") {
    return [
      { value: "shipped", label: "已经发货", description: "更新订单发货状态，并创建同步客户任务。" },
      { value: "not_done", label: "尚未发货", description: "保留任务并延后提醒。" }
    ];
  }
  if (task.taskType === "customer_notification") {
    return [
      { value: "customer_notified", label: "已同步客户", description: "记录客户已通知。" },
      { value: "not_done", label: "尚未同步", description: "保留任务并延后提醒。" }
    ];
  }
  return [
    { value: "done", label: "已完成", description: "关闭任务并记录完成历史。" },
    { value: "not_done", label: "尚未完成", description: "保留任务并延后提醒。" }
  ];
}

function orderDisplayName(order: OrderRecord | undefined | null, customerById: Map<string, Customer>, productById: Map<string, Product>) {
  if (!order) return "订单待确认";
  const customer = customerById.get(order.customerId)?.companyName ?? "客户";
  const product = productById.get(order.productId)?.name ?? "产品待确认";
  return `${customer}的 ${order.quantity || "数量待确认"} 台${product}订单`;
}

function displayCheckpointPrompt(checkpoint: CheckpointRecord, eventById: Map<string, { rawText: string }>) {
  if (!checkpoint.prompt.includes("待确认联系人")) return checkpoint.prompt;
  const mention = checkpoint.sourceEventId ? extractMentionFromRawText(eventById.get(checkpoint.sourceEventId)?.rawText ?? "") : null;
  return checkpoint.prompt.replace(/待确认联系人/g, mention ?? "待确认对象");
}

function extractMentionFromRawText(rawText: string) {
  const patterns = [
    /(?:联系|找|跟进)\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20})(?:，|,|。|\.|\s|$)/i,
    /和\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20})\s*(?:约|会议|见面)/i,
    /约(?!会)\s*([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20}?)(?:会议|见面|，|,|\s|$)/i,
    /([A-Za-z\u4e00-\u9fa5][A-Za-z\u4e00-\u9fa5\s]{0,20})\s*是/
  ];
  for (const pattern of patterns) {
    const match = rawText.match(pattern);
    const cleaned = match?.[1]?.replace(/下周|约|联系|找|跟进|会议|见面|具体时间/g, "").trim();
    if (cleaned) return cleaned;
  }
  return null;
}

function humanizeLog(log: string) {
  return log.replace(/"([^"]+)":/g, "$1：").replace(/[{}"]/g, "").replace(/_/g, " ");
}

function stageTone(level: Project["healthLevel"]): "green" | "amber" | "red" {
  if (level === "Green") return "green";
  if (level === "Yellow") return "amber";
  return "red";
}

function businessEventLabel(eventType: string) {
  const labels: Record<string, string> = {
    CONTACT_MENTIONED: "提到联系人",
    CUSTOMER_CREATED: "创建客户",
    RELATIONSHIP_IDENTIFIED: "识别关系",
    MEETING_INTENT_CREATED: "会议意向",
    MEETING_TIME_CONFIRMED: "会议时间确认",
    MEETING_COMPLETED: "会议完成",
    ORDER_CREATED: "订单创建",
    ORDER_PAYMENT_CONFIRMED: "订单付款确认",
    ORDER_SHIPPED: "订单已发货",
    CUSTOMER_NOTIFIED: "客户已通知",
    SAMPLE_SENT: "样机已发出",
    SAMPLE_RECEIVED: "样机已签收",
    CONTRACT_SENT: "合同已发出",
    CONTRACT_SIGNED: "合同已签署",
    PAYMENT_PROMISED: "承诺付款",
    PAYMENT_RECEIVED: "已收款",
    FOLLOW_UP_REQUESTED: "跟进请求",
    TASK_COMPLETED: "任务完成",
    REMINDER_RESCHEDULED: "提醒调整"
  };
  return labels[eventType] ?? eventType;
}

function workflowLabel(workflowType: string) {
  if (workflowType === "meeting") return "会议工作流";
  if (workflowType === "order") return "订单工作流";
  return "通用工作流";
}

function workflowStatusLabel(status: string) {
  const labels: Record<string, string> = {
    active: "进行中",
    time_pending: "等待确认会议时间",
    intent_created: "已记录意向",
    preparation_required: "需要准备",
    awaiting_payment: "等待付款",
    payment_confirmed: "已确认付款",
    ready_to_ship: "待发货",
    shipped: "已发货",
    completed: "已完成",
    closed: "已关闭",
    cancelled: "已取消",
    paused: "已暂停"
  };
  return labels[status] ?? status;
}

function paymentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    awaiting_payment: "等待付款",
    payment_confirmed: "已确认付款",
    payment_received: "已到账",
    Draft: "草稿",
    Confirmed: "已下单，待付款",
    Paid: "已付款",
    Shipped: "已发货",
    Cancelled: "已取消"
  };
  return labels[status] ?? status;
}

function fulfillmentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    reported: "已记录",
    details_pending: "详情待补充",
    ready_to_ship: "待发货",
    shipped: "已发货",
    customer_notification_pending: "待通知客户",
    customer_notified: "已通知客户",
    delivered: "已签收",
    closed: "已关闭"
  };
  return labels[status] ?? status;
}

function checkpointTypeLabel(checkpointType: string) {
  const labels: Record<string, string> = {
    boolean: "是/否确认",
    single_select: "单选确认",
    entity_select: "实体消歧",
    date_time: "时间确认",
    reschedule: "改期提醒",
    missing_field: "缺失字段",
    workflow_status: "流程状态"
  };
  return labels[checkpointType] ?? checkpointType;
}

function entityStatusLabel(status: string) {
  const labels: Record<string, string> = {
    confirmed: "已确认",
    provisional: "候选",
    needs_review: "需复核",
    merged: "已合并",
    archived: "已归档"
  };
  return labels[status] ?? status;
}

function entityTypeLabel(type: string) {
  const labels: Record<string, string> = { customer: "客户", contact: "联系人", task: "任务", order: "订单", meeting: "会议" };
  return labels[type] ?? type;
}

function taskContextLabel(task: Task) {
  if (task.orderId) return "订单任务";
  if (task.meetingId) return "会议任务";
  if (task.customerId) return "客户任务";
  return "业务任务";
}

function taskStatusText(status: string) {
  return taskStatusLabel[status as keyof typeof taskStatusLabel] ?? status;
}

function priorityRank(priority: Priority) {
  return { P0: 0, P1: 1, P2: 2, P3: 3 }[priority];
}

function agentTypeLabel(agentType: string) {
  const labels: Record<string, string> = {
    bd_orchestrator: "BD 总控",
    pipeline_coach: "项目推进教练",
    order_operations: "订单运营",
    customer_growth: "客户增长",
    market_intelligence: "市场情报",
    capture_agent: "信息捕获"
  };
  return labels[agentType] ?? agentType;
}

function approvalLabel(level: string) {
  if (level === "auto") return "可自动执行";
  if (level === "confirm") return "需确认";
  return "只能手动";
}

function credibilityLabel(status: NonNullable<MarketEvent["credibilityStatus"]>) {
  const labels: Record<string, string> = {
    verified: "已验证",
    sourced: "有来源",
    inferred: "规则推算",
    internal_experience: "内部经验",
    needs_verification: "待验证",
    expired: "已过期",
    mock: "演示数据"
  };
  return labels[status] ?? status;
}

function extensionStatusLabel(status: SystemStatus["browserExtension"]) {
  const labels: Record<SystemStatus["browserExtension"], string> = {
    available: "Available / Built",
    not_built: "Source exists / Not built",
    not_developed: "Not developed",
    installed_unknown: "Installed unknown"
  };
  return labels[status];
}

function detailKindLabel(kind: DetailKind) {
  const labels: Record<DetailKind, string> = {
    task: "任务详情",
    customer: "客户详情",
    project: "项目详情",
    order: "订单详情",
    meeting: "会议详情",
    workflow: "工作流详情",
    risk: "风险详情",
    market: "市场节点",
    knowledge: "知识详情",
    recommendation: "AI 建议",
    activity: "原始输入",
    checkpoint: "待确认",
    status: "系统状态",
    pulse: "运营信号",
    kpi: "筛选结果"
  };
  return labels[kind];
}

function sourceLabel(source: string) {
  const labels: Record<string, string> = {
    manual: "手动输入",
    feishu_bot: "飞书机器人",
    gmail: "Gmail",
    outlook: "Outlook",
    whatsapp_web: "WhatsApp Web",
    linkedin: "LinkedIn",
    feishu_web: "飞书网页",
    generic_web: "网页捕获"
  };
  return labels[source] ?? source;
}

function defaultTomorrowDateTime() {
  const next = new Date();
  next.setDate(next.getDate() + 1);
  next.setHours(10, 0, 0, 0);
  return next.toISOString();
}

function toDateTimeLocal(isoDate: string) {
  const date = new Date(isoDate);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "").replace(/台/g, "");
}
