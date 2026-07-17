"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Clock3,
  Database,
  Globe2,
  ListChecks,
  Loader2,
  MessageSquareText,
  Search,
  ShieldAlert,
  Sparkles,
  Pencil,
  Save,
  TimerReset,
  Trash2,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getCustomerMetrics, formatCurrency } from "@/lib/customer-metrics";
import { daysUntil, formatShortDate } from "@/lib/date-utils";
import {
  eventImportanceLabel,
  marketEventTypeLabel,
  riskLevelLabel,
  stageLabel,
  taskStatusLabel
} from "@/lib/labels";
import { generateBriefing } from "@/lib/rules";
import type { Country, Customer, Priority, Product, Project, RiskEvent, Task, WorkspaceData } from "@/lib/types";

const sampleInputs = [
  "下周约 David 会议，David 是 ABC 客户的老板",
  "下周二跟进和 David 约会的具体时间",
  "韩国客户下订单150台",
  "付过了",
  "韩国的150台已经发出了",
  "俄罗斯客户确认可以支付50%定金，但需要先确认 Wi-Fi 频段。",
  "沙特客户表示有兴趣，但需要先看样机。",
  "客户已经收到合同，正在内部审核。",
  "墨西哥客户说广告投入后销量没有明显增长。"
];

interface WorkflowApiResult {
  message: string;
  event: { id: string; eventType: string; rawText: string; source: string; processingLog?: string[] };
  createdEntities: Array<{ type: string; id: string; name: string; status: string }>;
  updatedEntities: Array<{ type: string; id: string; name: string }>;
  tasks: Array<{ id: string; name: string; priority: string; dueAt?: string | null; status: string }>;
  checkpoints: Array<{ id: string; checkpointType: string; prompt: string; options: string[]; status: string }>;
  workflows: Array<{ id: string; workflowType: string; status: string }>;
  meetings: Array<{ id: string; status: string; missingFields?: string[] }>;
  orders: Array<{ id: string; quantity?: number | null; paymentStatus: string; fulfillmentStatus: string; missingFields?: string[] }>;
  processingLog: string[];
}

export function Dashboard({ workspace }: { workspace: WorkspaceData }) {
  const [workspaceState, setWorkspaceState] = useState(workspace);
  const [rawText, setRawText] = useState(sampleInputs[0]);
  const [workflowResult, setWorkflowResult] = useState<WorkflowApiResult | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState(workspace.customers[0]?.id ?? "");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskDraft, setTaskDraft] = useState({ name: "", reason: "", dueDate: "" });
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setWorkspaceState(workspace);
    if (!selectedCustomerId && workspace.customers[0]) setSelectedCustomerId(workspace.customers[0].id);
    if (selectedCustomerId && !workspace.customers.some((customer) => customer.id === selectedCustomerId)) {
      setSelectedCustomerId(workspace.customers[0]?.id ?? "");
    }
  }, [workspace]);

  const briefing = useMemo(() => generateBriefing(workspaceState), [workspaceState]);
  const projectById = useMemo(() => new Map(workspaceState.projects.map((project) => [project.id, project])), [workspaceState.projects]);
  const countryById = useMemo(() => new Map(workspaceState.countries.map((country) => [country.id, country])), [workspaceState.countries]);
  const customerById = useMemo(() => new Map(workspaceState.customers.map((customer) => [customer.id, customer])), [workspaceState.customers]);
  const productById = useMemo(() => new Map(workspaceState.products.map((product) => [product.id, product])), [workspaceState.products]);
  const selectedCustomer = workspaceState.customers.find((customer) => customer.id === selectedCustomerId) ?? workspaceState.customers[0];
  const openCheckpoints = workspaceState.checkpoints.filter((checkpoint) => checkpoint.status === "open");
  const activeRecommendations = workspaceState.recommendations
    .filter((item) => item.status === "new" || item.status === "viewed")
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || b.confidence - a.confidence)
    .slice(0, 8);

  async function parseInput() {
    if (!rawText.trim()) return;

    setIsParsing(true);
    setParseError(null);
    setToast(null);

    try {
      const response = await fetch("/api/business-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, source: "manual", occurredAt: new Date().toISOString() })
      });

      if (!response.ok) throw new Error("解析失败，请稍后再试");
      const payload = (await response.json()) as { result: WorkflowApiResult; workspace: WorkspaceData };
      setWorkflowResult(payload.result);
      setWorkspaceState(payload.workspace);
      setRawText("");
      setToast(payload.result.message);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "解析失败，请稍后再试");
    } finally {
      setIsParsing(false);
    }
  }

  function startEditTask(task: Task) {
    setEditingTaskId(task.id);
    setTaskDraft({
      name: task.name,
      reason: task.reason,
      dueDate: toDateTimeLocal(task.dueDate)
    });
  }

  async function saveTaskEdit(taskId: string) {
    await mutateTask({ taskId, action: "update", name: taskDraft.name, reason: taskDraft.reason, dueAt: taskDraft.dueDate ? new Date(taskDraft.dueDate).toISOString() : undefined });
    setEditingTaskId(null);
    setToast("任务已更新。");
  }

  async function completeTask(taskId: string) {
    await mutateTask({ taskId, action: "complete" });
    setToast("任务已标记完成。");
  }

  async function deleteTask(taskId: string) {
    await mutateTask({ taskId, action: "delete" });
    setToast("任务已删除。");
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
    setToast("订单已标记付款，客户季度/年度订单已自动更新。");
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
        snoozeUntil: action === "snooze" ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() : undefined
      })
    });
    if (!response.ok) {
      setToast("建议操作失败，请稍后再试。");
      return;
    }
    const payload = (await response.json()) as { workspace: WorkspaceData };
    setWorkspaceState(payload.workspace);
    setToast("AI 主动建议已更新。");
  }

  const highRiskCount = workspaceState.risks.filter((risk) => risk.level === "High" || risk.level === "Critical").length;
  const dueTodayCount = workspaceState.tasks.filter((task) => daysUntil(task.dueDate) <= 0 && task.status !== "Completed").length;
  const waitingCount = workspaceState.tasks.filter((task) => task.status === "Waiting Customer" || task.status === "Waiting Internal").length;

  return (
    <main className="shell">
      <aside className="sidebar" aria-label="主导航">
        <div className="brand">
          <div className="brandMark">BD</div>
          <div>
            <strong>海外 BD OS</strong>
            <span>Phase 1E Agent Brain</span>
          </div>
        </div>

        <nav className="navList">
          <a className="active" href="#today">
            <CircleDot size={16} />
            今日工作台
          </a>
          <a href="#projects">
            <ListChecks size={16} />
            项目
          </a>
          <a href="#customers">
            <Users size={16} />
            客户管理
          </a>
          <a href="#risks">
            <ShieldAlert size={16} />
            风险
          </a>
          <a href="#calendar">
            <CalendarDays size={16} />
            日历
          </a>
          <a href="#knowledge">
            <Database size={16} />
            知识库
          </a>
        </nav>
      </aside>

      <section className="workspace" id="today">
        <header className="topbar">
          <div className="searchBox">
            <Search size={16} />
            <span>搜索国家、客户、项目或产品</span>
          </div>
          <div className="todayStamp">
            <Clock3 size={16} />
            {new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric" }).format(new Date())}
          </div>
        </header>

        <section className="quickRecord" aria-labelledby="quick-record-title">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">AI 快速记录</p>
              <h1 id="quick-record-title">今日执行工作台</h1>
            </div>
            <StatusBadge tone="green">本地闭环可用</StatusBadge>
          </div>

          <div className="inputRow">
            <textarea
              value={rawText}
              onChange={(event) => setRawText(event.target.value)}
              rows={3}
              aria-label="AI 快速记录"
              placeholder="直接输入客户原话，例如：沙特客户表示有兴趣，但需要先看样机。"
            />
            <button className="primaryButton" onClick={parseInput} disabled={isParsing || !rawText.trim()}>
              {isParsing ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
              解析
            </button>
          </div>

          <div className="sampleRow" aria-label="示例输入">
            {sampleInputs.slice(0, 5).map((sample) => (
              <button key={sample} onClick={() => setRawText(sample)} title={sample}>
                {sample.length > 28 ? `${sample.slice(0, 28)}...` : sample}
              </button>
            ))}
          </div>

          <div className="localStats">
            <span>数据库任务 {workspaceState.tasks.length}</span>
            <span>业务事件 {workspaceState.businessEvents.length}</span>
            <span>待确认 {openCheckpoints.length}</span>
            <span>候选客户 {workspaceState.customers.filter((customer) => customer.entityStatus && customer.entityStatus !== "confirmed").length}</span>
          </div>

          {toast ? <div className="successLine">{toast}</div> : null}
          {parseError ? <div className="errorLine">{parseError}</div> : null}
          {workflowResult ? <WorkflowPreview result={workflowResult} onClose={() => setWorkflowResult(null)} /> : null}
        </section>

        {openCheckpoints.length ? <CheckpointCenter workspace={workspaceState} checkpoints={openCheckpoints} onRespond={respondCheckpoint} /> : null}

        <RecommendationPanel
          workspace={workspaceState}
          recommendations={activeRecommendations}
          onAction={actRecommendation}
          onRunAgent={runAgentTick}
        />

        <section className="grid twoColumns">
          <div className="panel">
            <PanelHeader eyebrow="今日 AI 简报" title="必须处理" icon={<Bell size={17} />} />
            <div className="stack">
              {briefing.mustDo.map(({ task, project }) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  project={project ?? null}
                  editingTaskId={editingTaskId}
                  taskDraft={taskDraft}
                  onEdit={startEditTask}
                  onDraftChange={setTaskDraft}
                  onSave={saveTaskEdit}
                  onCancel={() => setEditingTaskId(null)}
                  onComplete={completeTask}
                  onDelete={deleteTask}
                />
              ))}
            </div>
          </div>

          <div className="panel pulsePanel">
            <PanelHeader eyebrow="本周脉冲" title="运营信号" icon={<TimerReset size={17} />} />
            <div className="metricGrid">
              <Metric label="活跃项目" value={workspaceState.projects.filter((project) => project.stageStatus === "Active").length} />
              <Metric label="高风险" value={highRiskCount} tone="red" />
              <Metric label="今日到期" value={dueTodayCount} tone="amber" />
              <Metric label="等待中" value={waitingCount} />
            </div>
            <div className="pipelineLine" aria-label="销售漏斗">
              {["线索", "样机", "报价", "合同", "上市", "增长"].map((stage, index) => (
                <div key={stage}>
                  <span>{stage}</span>
                  <strong>{[3, 4, 2, 2, 3, 5][index]}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="grid threeColumns">
          <div className="panel" id="projects">
            <PanelHeader eyebrow="优先任务" title="行动队列" icon={<ListChecks size={17} />} />
            <div className="stack">
              {workspaceState.tasks
                .filter((task) => task.status === "Action Required")
                .slice(0, 6)
                .map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    project={task.projectId ? projectById.get(task.projectId) ?? null : null}
                    compact
                    editingTaskId={editingTaskId}
                    taskDraft={taskDraft}
                    onEdit={startEditTask}
                    onDraftChange={setTaskDraft}
                    onSave={saveTaskEdit}
                    onCancel={() => setEditingTaskId(null)}
                    onComplete={completeTask}
                    onDelete={deleteTask}
                  />
                ))}
            </div>
          </div>

          <div className="panel" id="risks">
            <PanelHeader eyebrow="风险中心" title="需要关注" icon={<AlertTriangle size={17} />} />
            <div className="stack">
              {workspaceState.risks.map((risk) => (
                <RiskRow key={risk.id} risk={risk} project={projectById.get(risk.projectId) ?? null} />
              ))}
            </div>
          </div>

          <div className="panel">
            <PanelHeader eyebrow="等待事项" title="未闭环事项" icon={<MessageSquareText size={17} />} />
            <div className="stack">
              {briefing.waiting.map(({ task, project }) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  project={project ?? null}
                  compact
                  editingTaskId={editingTaskId}
                  taskDraft={taskDraft}
                  onEdit={startEditTask}
                  onDraftChange={setTaskDraft}
                  onSave={saveTaskEdit}
                  onCancel={() => setEditingTaskId(null)}
                  onComplete={completeTask}
                  onDelete={deleteTask}
                />
              ))}
              {openCheckpoints.slice(0, 3).map((item) => (
                <CheckpointMiniRow key={item.id} checkpoint={item} />
              ))}
              {briefing.waiting.length === 0 && openCheckpoints.length === 0 ? <EmptyLine text="暂无等待事项" /> : null}
            </div>
          </div>
        </section>

        <section className="grid twoColumns">
          <div className="panel" id="calendar">
            <PanelHeader eyebrow="市场提醒" title="未来 60 天" icon={<Globe2 size={17} />} />
            <div className="marketList">
              {workspaceState.marketEvents.map((event) => (
                <div className="marketItem" key={event.id}>
                  <div>
                    <strong>{event.name}</strong>
                    <span>
                      {countryById.get(event.countryId)?.chineseName} · {marketEventTypeLabel[event.eventType]}
                    </span>
                  </div>
                  <div className="marketDue">
                    <strong>{daysUntil(event.eventDate)}天</strong>
                    <span>{eventImportanceLabel[event.importance]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel" id="knowledge">
            <PanelHeader eyebrow="知识沉淀" title="最新经验" icon={<Database size={17} />} />
            <div className="knowledgeList">
              {workspaceState.knowledge.map((item) => (
                <article key={item.id}>
                  <strong>{item.title}</strong>
                  <p>{item.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {selectedCustomer ? (
          <CustomerManagement
            workspace={workspaceState}
            selectedCustomer={selectedCustomer}
            onSelectCustomer={setSelectedCustomerId}
            countryById={countryById}
            productById={productById}
            onMarkOrderPaid={markOrderPaid}
          />
        ) : null}

        <ActivityTimeline workspace={workspaceState} />

        <section className="panel dataPanel">
          <PanelHeader eyebrow="项目地图" title="当前运营面" icon={<ArrowUpRight size={17} />} />
          <div className="tableLike">
            {workspaceState.projects.map((project) => (
              <div className="tableRow" key={project.id}>
                <div>
                  <strong>{project.name}</strong>
                  <span>
                    {customerById.get(project.customerId)?.companyName} · {countryById.get(project.countryId)?.chineseName}
                  </span>
                </div>
                <StatusBadge tone={stageTone(project.healthLevel)}>{stageLabel[project.currentStage]}</StatusBadge>
                <PriorityBadge priority={project.priority} />
                <span className="dueText">{formatShortDate(project.nextActionDue)}</span>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

function WorkflowPreview({ result, onClose }: { result: WorkflowApiResult; onClose: () => void }) {
  return (
    <div className="parsePreview">
      <div className="parseHeader">
        <div>
          <span>业务事件已写入</span>
          <strong>{businessEventLabel(result.event.eventType)}</strong>
        </div>
        <div className="parseActionsTop">
          <StatusBadge tone={result.checkpoints.length ? "amber" : "green"}>{result.checkpoints.length ? "需要确认" : "已触发流程"}</StatusBadge>
          <button className="iconButton" onClick={onClose} aria-label="关闭解析结果">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="parseGrid">
        <ResultBox label="原始输入" value={result.event.rawText} note={result.event.source} />
        <ResultBox label="候选实体" value={result.createdEntities.length ? result.createdEntities.map((item) => item.name).join(" / ") : "未新建"} note={result.createdEntities.map((item) => entityStatusLabel(item.status)).join("、")} />
        <ResultBox label="工作流" value={result.workflows.length ? result.workflows.map((item) => workflowLabel(item.workflowType)).join(" / ") : "未触发专项流程"} note={result.workflows.map((item) => item.status).join("、")} />
        <ResultBox label="待确认" value={`${result.checkpoints.length} 项`} note={result.checkpoints.map((item) => checkpointTypeLabel(item.checkpointType)).join("、") || "无需确认"} />
      </div>

      <div className="parseDetails">
        <div>
          <p className="eyebrow">将创建或更新的任务</p>
          {result.tasks.length ? (
            result.tasks.map((task) => (
              <article key={task.id} className="actionCard">
                <strong>{task.name}</strong>
                <span>
                  {task.priority} · {task.status}
                </span>
                <small>{task.dueAt ? `提醒：${formatShortDate(task.dueAt)}` : "时间待确认"}</small>
              </article>
            ))
          ) : (
            <EmptyLine text="本次未生成新任务" />
          )}
          {result.orders.map((order) => (
            <article key={order.id} className="actionCard">
              <strong>订单 {order.quantity ?? "数量待确认"} 台</strong>
              <span>
                付款：{order.paymentStatus} · 履约：{order.fulfillmentStatus}
              </span>
              {order.missingFields?.length ? <small>缺失：{order.missingFields.join("、")}</small> : null}
            </article>
          ))}
          {result.meetings.map((meeting) => (
            <article key={meeting.id} className="actionCard">
              <strong>会议流程：{meeting.status}</strong>
              {meeting.missingFields?.length ? <span>缺失：{meeting.missingFields.join("、")}</span> : <span>会议信息已更新</span>}
            </article>
          ))}
        </div>
        <div>
          <p className="eyebrow">AI 解析与规则日志</p>
          <div className="tagWrap">
            {result.processingLog.slice(0, 6).map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          {result.checkpoints.length ? (
            <>
              <p className="eyebrow riskEyebrow">需要你最少确认</p>
              <div className="tagWrap">
                {result.checkpoints.map((item) => (
                  <span key={item.id}>{item.prompt}</span>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

    </div>
  );
}

function RecommendationPanel({
  workspace,
  recommendations,
  onAction,
  onRunAgent
}: {
  workspace: WorkspaceData;
  recommendations: WorkspaceData["recommendations"];
  onAction: (recommendationId: string, action: string) => void | Promise<void>;
  onRunAgent: () => void | Promise<void>;
}) {
  const customerById = new Map(workspace.customers.map((customer) => [customer.id, customer]));
  const orderById = new Map(workspace.orders.map((order) => [order.id, order]));
  const latestRun = workspace.agentRuns[0];

  return (
    <section className="panel recommendationPanel">
      <PanelHeader eyebrow="Agent Brain" title="AI 主动建议" icon={<Sparkles size={17} />} />
      <div className="recommendationToolbar">
        <span>
          {latestRun ? `最近检查：${formatShortDate(latestRun.startedAt)} · ${agentTypeLabel(latestRun.agentType)}` : "尚未运行主动检查"}
        </span>
        <button className="secondaryButton compactButton" onClick={onRunAgent}>
          立即主动检查
        </button>
      </div>
      <div className="recommendationList">
        {recommendations.length ? (
          recommendations.map((item) => {
            const customer = item.relatedCustomerId ? customerById.get(item.relatedCustomerId) : null;
            const order = item.relatedOrderId ? orderById.get(item.relatedOrderId) : null;
            return (
              <article className="recommendationCard" key={item.id}>
                <div className="recommendationMain">
                  <div className="recommendationTitle">
                    <PriorityBadge priority={item.priority} />
                    <strong>{item.title}</strong>
                  </div>
                  <p>{item.observation}</p>
                  <p>
                    <b>为什么重要：</b>
                    {item.reason}
                  </p>
                  <p>
                    <b>建议动作：</b>
                    {item.recommendedAction}
                  </p>
                  <p>
                    <b>不处理风险：</b>
                    {item.consequenceIfIgnored}
                  </p>
                  <small>
                    {customer?.companyName ?? "未关联客户"}
                    {order ? ` · 订单 ${order.quantity} 台` : ""} · 最晚 {item.suggestedDueAt ? formatShortDate(item.suggestedDueAt) : "待确认"} · 置信度 {Math.round(item.confidence * 100)}%
                  </small>
                  {item.evidence.length ? <small>判断依据：{item.evidence.join(" / ")}</small> : null}
                </div>
                <div className="recommendationActions">
                  <StatusBadge tone={item.approvalLevel === "auto" ? "green" : item.approvalLevel === "confirm" ? "amber" : "red"}>
                    {approvalLabel(item.approvalLevel)}
                  </StatusBadge>
                  <button className="textButton" onClick={() => onAction(item.id, "accept")}>
                    接受建议
                  </button>
                  <button className="textButton" onClick={() => onAction(item.id, "create_task")}>
                    创建任务
                  </button>
                  <button className="textButton" onClick={() => onAction(item.id, "snooze")}>
                    延后
                  </button>
                  <button className="textButton" onClick={() => onAction(item.id, "dismiss")}>
                    忽略
                  </button>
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

function CheckpointCenter({
  workspace,
  checkpoints,
  onRespond
}: {
  workspace: WorkspaceData;
  checkpoints: WorkspaceData["checkpoints"];
  onRespond: (checkpointId: string, action: string, extra?: Record<string, unknown>) => void;
}) {
  const customerById = new Map(workspace.customers.map((customer) => [customer.id, customer]));
  const orderById = new Map(workspace.orders.map((order) => [order.id, order]));
  const meetingById = new Map(workspace.meetings.map((meeting) => [meeting.id, meeting]));

  return (
    <section className="panel pendingPanel">
      <PanelHeader eyebrow="待确认中心" title="需要你最少确认的信息" icon={<MessageSquareText size={17} />} />
      <div className="pendingList">
        {checkpoints.map((checkpoint) => {
          const order = checkpoint.relatedOrderId ? orderById.get(checkpoint.relatedOrderId) : null;
          const meeting = checkpoint.relatedMeetingId ? meetingById.get(checkpoint.relatedMeetingId) : null;
          const customer = checkpoint.relatedCustomerId ? customerById.get(checkpoint.relatedCustomerId) : null;
          return (
            <article className="pendingCard" key={checkpoint.id}>
              <div>
                <StatusBadge tone="amber">{checkpointTypeLabel(checkpoint.checkpointType)}</StatusBadge>
                <strong>{checkpoint.prompt}</strong>
                <span>
                  {customer?.companyName ?? "客户待确认"}
                  {order ? ` · 订单 ${order.quantity} 台` : ""}
                  {meeting ? ` · 会议 ${meeting.status}` : ""}
                </span>
                {checkpoint.options.length ? <small>选项：{checkpoint.options.join(" / ")}</small> : null}
              </div>
              <div className="rowActions checkpointActions">
                {checkpoint.checkpointType === "date_time" || checkpoint.checkpointType === "workflow_status" ? (
                  <>
                    <button className="textButton" onClick={() => onRespond(checkpoint.id, "confirmed_time", { dateTime: defaultTomorrowDateTime() })}>
                      已确认时间
                    </button>
                    <button className="textButton" onClick={() => onRespond(checkpoint.id, "not_confirmed")}>
                      3天后提醒
                    </button>
                  </>
                ) : null}
                {checkpoint.checkpointType === "missing_field" ? (
                  <button className="textButton" onClick={() => onRespond(checkpoint.id, "not_confirmed")}>
                    暂未补齐，3天后提醒
                  </button>
                ) : null}
                <button className="textButton" onClick={() => onRespond(checkpoint.id, "paused", { note: "人工暂时搁置" })}>
                  暂停
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function CheckpointMiniRow({ checkpoint }: { checkpoint: WorkspaceData["checkpoints"][number] }) {
  return (
    <article className="pendingRow">
      <StatusBadge tone="amber">{checkpointTypeLabel(checkpoint.checkpointType)}</StatusBadge>
      <div>
        <strong>{checkpoint.prompt}</strong>
        <span>来源事件：{checkpoint.sourceEventId ?? "待关联"}</span>
      </div>
    </article>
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

function PanelHeader({ eyebrow, title, icon }: { eyebrow: string; title: string; icon: React.ReactNode }) {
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

function TaskRow({
  task,
  project,
  compact = false,
  editingTaskId,
  taskDraft,
  onEdit,
  onDraftChange,
  onSave,
  onCancel,
  onComplete,
  onDelete
}: {
  task: Task;
  project: Project | null;
  compact?: boolean;
  editingTaskId: string | null;
  taskDraft: { name: string; reason: string; dueDate: string };
  onEdit: (task: Task) => void;
  onDraftChange: (draft: { name: string; reason: string; dueDate: string }) => void;
  onSave: (taskId: string) => void | Promise<void>;
  onCancel: () => void;
  onComplete: (taskId: string) => void | Promise<void>;
  onDelete: (taskId: string) => void | Promise<void>;
}) {
  const isEditing = editingTaskId === task.id;

  if (isEditing) {
    return (
      <article className="taskRow editingTask">
        <PriorityBadge priority={task.priority} />
        <div className="taskEditForm">
          <input
            value={taskDraft.name}
            onChange={(event) => onDraftChange({ ...taskDraft, name: event.target.value })}
            aria-label="任务名称"
          />
          <textarea
            value={taskDraft.reason}
            onChange={(event) => onDraftChange({ ...taskDraft, reason: event.target.value })}
            rows={2}
            aria-label="任务原因"
          />
          <input
            type="datetime-local"
            value={taskDraft.dueDate}
            onChange={(event) => onDraftChange({ ...taskDraft, dueDate: event.target.value })}
            aria-label="任务截止时间"
          />
        </div>
        <div className="rowActions">
          <button className="iconButton" onClick={() => onSave(task.id)} aria-label="保存任务" title="保存">
            <Save size={15} />
          </button>
          <button className="iconButton" onClick={onCancel} aria-label="取消编辑" title="取消">
            <X size={15} />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className={`taskRow ${task.status === "Completed" ? "completedTask" : ""}`}>
      <PriorityBadge priority={task.priority} />
      <div>
        <strong>{task.name}</strong>
        <span>
          {project?.name ?? taskContextLabel(task)} · {taskStatusLabel[task.status]}
        </span>
        {!compact ? <small>{task.reason}</small> : null}
      </div>
      <time>{formatShortDate(task.dueDate)}</time>
      <div className="rowActions">
        {task.status !== "Completed" ? (
          <button className="iconButton" onClick={() => onComplete(task.id)} aria-label="完成任务" title="完成">
            <CheckCircle2 size={15} />
          </button>
        ) : null}
        <button className="iconButton" onClick={() => onEdit(task)} aria-label="编辑任务" title="编辑">
          <Pencil size={15} />
        </button>
        <button className="iconButton dangerButton" onClick={() => onDelete(task.id)} aria-label="删除任务" title="删除">
          <Trash2 size={15} />
        </button>
      </div>
    </article>
  );
}

function CustomerManagement({
  workspace,
  selectedCustomer,
  onSelectCustomer,
  countryById,
  productById,
  onMarkOrderPaid
}: {
  workspace: WorkspaceData;
  selectedCustomer: Customer;
  onSelectCustomer: (customerId: string) => void;
  countryById: Map<string, Country>;
  productById: Map<string, Product>;
  onMarkOrderPaid: (orderId: string) => void | Promise<void>;
}) {
  const metrics = getCustomerMetrics(selectedCustomer, workspace);
  const country = countryById.get(selectedCustomer.countryId);
  const projects = workspace.projects.filter((project) => project.customerId === selectedCustomer.id);
  const inventory = workspace.inventory.filter((item) => item.customerId === selectedCustomer.id);
  const contacts = workspace.contacts.filter((contact) => contact.customerId === selectedCustomer.id);
  const workflows = workspace.workflows.filter((workflow) => workflow.relatedCustomerId === selectedCustomer.id && !["closed", "cancelled"].includes(workflow.status));
  const meetings = workspace.meetings.filter((meeting) => meeting.customerId === selectedCustomer.id);
  const orders = workspace.orders.filter((order) => order.customerId === selectedCustomer.id);
  const recentEvents = workspace.businessEvents.filter((event) => event.relatedCustomerId === selectedCustomer.id).slice(0, 5);
  const pendingShipments = orders.filter((order) => order.status === "Paid" && order.fulfillmentStatus !== "shipped");
  const primaryCurrency = metrics.paidOrders[0]?.currency ?? workspace.orders.find((order) => order.customerId === selectedCustomer.id)?.currency ?? "USD";

  return (
    <section className="panel customerPanel" id="customers">
      <PanelHeader eyebrow="客户管理" title="客户经营视图" icon={<Users size={17} />} />
      <div className="customerLayout">
        <div className="customerList">
          {workspace.customers.map((customer) => {
            const itemMetrics = getCustomerMetrics(customer, workspace);
            return (
              <button
                key={customer.id}
                className={customer.id === selectedCustomer.id ? "customerButton active" : "customerButton"}
                onClick={() => onSelectCustomer(customer.id)}
              >
                <strong>{customer.companyName}</strong>
                <span>
                  {countryById.get(customer.countryId)?.chineseName} · 库存 {itemMetrics.inventoryQty}
                </span>
              </button>
            );
          })}
        </div>

        <div className="customerDetail">
          <div className="customerHero">
            <div>
              <p className="eyebrow">客户详情</p>
              <h2>{selectedCustomer.companyName}</h2>
              <span>
                {country?.chineseName} / {country?.region} · 等级 {selectedCustomer.tier}
              </span>
            </div>
            <StatusBadge tone={selectedCustomer.investmentLevel === "High" ? "green" : "amber"}>投入 {selectedCustomer.investmentLevel}</StatusBadge>
          </div>

          <div className="customerMetrics">
            <Metric label="库存" value={metrics.inventoryQty} tone={metrics.inventoryQty > 150 ? "amber" : "blue"} />
            <Metric label="本季度已付款数量" value={metrics.paidQuarterQty} />
            <Metric label="今年已付款数量" value={metrics.paidYearQty} />
            <div className="metric moneyMetric">
              <span>成交均价</span>
              <strong>{metrics.averagePaidUnitPrice ? formatCurrency(metrics.averagePaidUnitPrice, primaryCurrency) : "待确认"}</strong>
            </div>
          </div>

          <div className="customerInfoGrid">
            <InfoBox title="地区" value={`${country?.chineseName ?? "-"} · ${country?.timezone ?? "-"}`} />
            <InfoBox title="价格" value={metrics.averagePaidUnitPrice ? `均价 ${formatCurrency(metrics.averagePaidUnitPrice, primaryCurrency)}` : "暂无已付款订单"} />
            <InfoBox title="渠道" value={[...selectedCustomer.channelCapability, ...new Set(metrics.paidOrders.map((order) => order.channel))].join(" / ")} />
            <InfoBox title="项目" value={`${projects.length} 个项目，当前 ${projects.filter((project) => project.stageStatus === "Active").length} 个活跃`} />
          </div>

          <div className="customerSubgrid">
            <section>
              <h3>联系人关系</h3>
              <div className="miniTable">
                {contacts.length ? (
                  contacts.map((contact) => (
                    <div key={contact.id}>
                      <span>
                        {contact.name} · {contact.role ?? "角色待确认"}
                      </span>
                      <strong>{contact.decisionRole ?? entityStatusLabel(contact.entityStatus)}</strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无联系人" />
                )}
              </div>
            </section>

            <section>
              <h3>活跃工作流</h3>
              <div className="miniTable">
                {workflows.length ? (
                  workflows.map((workflow) => (
                    <div key={workflow.id}>
                      <span>{workflowLabel(workflow.workflowType)}</span>
                      <strong>{workflow.status}</strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无活跃工作流" />
                )}
              </div>
            </section>

            <section>
              <h3>库存明细</h3>
              <div className="miniTable">
                {inventory.map((item) => (
                  <div key={item.id}>
                    <span>{productById.get(item.productId)?.name ?? item.productId}</span>
                    <strong>{item.quantity}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3>每季度订单</h3>
              <div className="miniTable">
                {metrics.quarterly.length ? (
                  metrics.quarterly.map((item) => (
                    <div key={item.quarter}>
                      <span>{item.quarter}</span>
                      <strong>
                        {item.quantity} · {formatCurrency(item.amount, primaryCurrency)}
                      </strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无已付款订单" />
                )}
              </div>
            </section>

            <section>
              <h3>每年订单</h3>
              <div className="miniTable">
                {metrics.yearly.length ? (
                  metrics.yearly.map((item) => (
                    <div key={item.year}>
                      <span>{item.year}</span>
                      <strong>
                        {item.quantity} · {formatCurrency(item.amount, primaryCurrency)}
                      </strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无已付款订单" />
                )}
              </div>
            </section>

            <section>
              <h3>待付款订单</h3>
              <div className="miniTable">
                {metrics.pendingOrders.length ? (
                  metrics.pendingOrders.map((order) => (
                    <div key={order.id}>
                      <span>
                        {productById.get(order.productId)?.name ?? order.productId} · {order.quantity}
                      </span>
                      <button className="textButton" onClick={() => onMarkOrderPaid(order.id)}>
                        标记已付款
                      </button>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无待付款订单" />
                )}
              </div>
            </section>

            <section>
              <h3>待发货</h3>
              <div className="miniTable">
                {pendingShipments.length ? (
                  pendingShipments.map((order) => (
                    <div key={order.id}>
                      <span>
                        {productById.get(order.productId)?.name ?? order.productId} · {order.quantity}
                      </span>
                      <strong>{order.fulfillmentStatus ?? "待发货"}</strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无待发货订单" />
                )}
              </div>
            </section>

            <section>
              <h3>会议</h3>
              <div className="miniTable">
                {meetings.length ? (
                  meetings.map((meeting) => (
                    <div key={meeting.id}>
                      <span>{meeting.scheduledAt ? formatShortDate(meeting.scheduledAt) : "时间待确认"}</span>
                      <strong>{meeting.status}</strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无会议" />
                )}
              </div>
            </section>

            <section>
              <h3>订单详情</h3>
              <div className="miniTable">
                {orders.slice(0, 6).map((order) => (
                  <div key={order.id}>
                    <span>
                      {productById.get(order.productId)?.name ?? order.productId} · {order.quantity} 台 · {order.paymentStatus ?? order.status}
                    </span>
                    <strong>{formatCurrency(order.amount, order.currency)}</strong>
                  </div>
                ))}
                {orders.length === 0 ? <EmptyLine text="暂无订单" /> : null}
              </div>
            </section>

            <section>
              <h3>最近业务事件</h3>
              <div className="miniTable">
                {recentEvents.length ? (
                  recentEvents.map((event) => (
                    <div key={event.id}>
                      <span>{businessEventLabel(event.eventType)}</span>
                      <strong>{formatShortDate(event.occurredAt)}</strong>
                    </div>
                  ))
                ) : (
                  <EmptyLine text="暂无业务事件" />
                )}
              </div>
            </section>
          </div>
        </div>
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

function ActivityTimeline({ workspace }: { workspace: WorkspaceData }) {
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

  const items = [...eventItems, ...taskEvents]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 12);

  return (
    <section className="panel">
      <PanelHeader eyebrow="Activity Timeline" title="原始输入与自动动作" icon={<Database size={17} />} />
      <div className="timelineList">
        {items.length ? (
          items.map((item) => {
            const sourceEvent = item.source ? eventById.get(item.source) : null;
            return (
              <article className="timelineItem" key={item.id}>
                <time>{formatShortDate(item.time)}</time>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                  {sourceEvent?.processingLog.length ? <small>{sourceEvent.processingLog[0]}</small> : null}
                </div>
              </article>
            );
          })
        ) : (
          <EmptyLine text="暂无业务事件，输入一条客户反馈后会自动出现时间线。" />
        )}
      </div>
    </section>
  );
}

function RiskRow({ risk, project }: { risk: RiskEvent; project: Project | null }) {
  return (
    <article className="riskRow">
      <StatusBadge tone={risk.level === "High" || risk.level === "Critical" ? "red" : "amber"}>{riskLevelLabel[risk.level]}</StatusBadge>
      <div>
        <strong>{project?.name ?? "项目待确认"}</strong>
        <span>{risk.reason}</span>
        <small>{risk.recommendedAction}</small>
      </div>
    </article>
  );
}

function Metric({ label, value, tone = "blue" }: { label: string; value: number; tone?: "blue" | "red" | "amber" }) {
  return (
    <div className={`metric ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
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

function StatusBadge({ children, tone }: { children: React.ReactNode; tone: "green" | "amber" | "red" | "blue" }) {
  return <span className={`statusBadge ${tone}`}>{children}</span>;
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

function taskContextLabel(task: Task) {
  if (task.orderId) return "订单任务";
  if (task.meetingId) return "会议任务";
  if (task.customerId) return "客户任务";
  return "业务任务";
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
