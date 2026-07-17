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
  TimerReset,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { daysUntil, formatShortDate } from "@/lib/date-utils";
import {
  eventImportanceLabel,
  eventTypeLabel,
  formatDueLabel,
  marketEventTypeLabel,
  parserModeLabel,
  riskLevelLabel,
  stageLabel,
  taskStatusLabel
} from "@/lib/labels";
import { generateBriefing } from "@/lib/rules";
import type { ActivityRecord, ParseResult, Priority, Project, RiskEvent, Task, WorkspaceData } from "@/lib/types";

const STORAGE_KEY = "overseas-bd-os-local-state-v1";

const sampleInputs = [
  "俄罗斯客户确认可以支付50%定金，但需要先确认 Wi-Fi 频段。",
  "沙特客户表示有兴趣，但需要先看样机。",
  "客户已经收到合同，正在内部审核。",
  "客户这个月只卖了20台，库存还有180台。",
  "巴西客户计划下个月做快闪店。",
  "墨西哥客户说广告投入后销量没有明显增长。"
];

interface PersistedState {
  activities: ActivityRecord[];
  tasks: Task[];
  pendingParses: ParseResult[];
}

export function Dashboard({ workspace }: { workspace: WorkspaceData }) {
  const [workspaceState, setWorkspaceState] = useState(workspace);
  const [pendingParses, setPendingParses] = useState<ParseResult[]>([]);
  const [rawText, setRawText] = useState(sampleInputs[0]);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = readLocalState();
    if (saved) {
      setWorkspaceState({
        ...workspace,
        activities: [...workspace.activities, ...saved.activities],
        tasks: [...workspace.tasks, ...saved.tasks]
      });
      setPendingParses(saved.pendingParses);
    }
    setHydrated(true);
  }, [workspace]);

  useEffect(() => {
    if (!hydrated) return;

    const seedTaskIds = new Set(workspace.tasks.map((task) => task.id));
    const seedActivityIds = new Set(workspace.activities.map((activity) => activity.id));
    const localState: PersistedState = {
      tasks: workspaceState.tasks.filter((task) => !seedTaskIds.has(task.id)),
      activities: workspaceState.activities.filter((activity) => !seedActivityIds.has(activity.id)),
      pendingParses
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
  }, [hydrated, pendingParses, workspace.activities, workspace.tasks, workspaceState.activities, workspaceState.tasks]);

  const briefing = useMemo(() => generateBriefing(workspaceState), [workspaceState]);
  const projectById = useMemo(() => new Map(workspaceState.projects.map((project) => [project.id, project])), [workspaceState.projects]);
  const countryById = useMemo(() => new Map(workspaceState.countries.map((country) => [country.id, country])), [workspaceState.countries]);
  const customerById = useMemo(() => new Map(workspaceState.customers.map((customer) => [customer.id, customer])), [workspaceState.customers]);

  async function parseInput() {
    if (!rawText.trim()) return;

    setIsParsing(true);
    setParseError(null);
    setToast(null);

    try {
      const response = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, activityTime: new Date().toISOString() })
      });

      if (!response.ok) throw new Error("解析失败，请稍后再试");
      setParseResult((await response.json()) as ParseResult);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "解析失败，请稍后再试");
    } finally {
      setIsParsing(false);
    }
  }

  function confirmParse(result: ParseResult) {
    const projectId = result.entityResolution.project.matchedId;
    const activity = createActivity(result, false);

    if (!projectId) {
      setWorkspaceState((current) => ({ ...current, activities: [...current.activities, createActivity(result, true)] }));
      setPendingParses((current) => [result, ...current]);
      setToast("项目不明确，已加入待确认队列。");
      setParseResult(null);
      return;
    }

    const newTasks = result.recommendedActions.map((action, index): Task => {
      const priority = action.priority;
      return {
        id: `LOCAL-TSK-${Date.now()}-${index}`,
        name: action.taskName,
        projectId,
        type: priority === "P0" ? "Check" : "Follow Up",
        status: action.status,
        priority,
        dueDate: action.dueDate,
        deadlineType: priority === "P0" ? "Hard Deadline" : "Recommended Follow-up",
        reminderLevel: priority === "P0" ? "Risk Alert" : "Important",
        reason: action.reason
      };
    });

    setWorkspaceState((current) => ({
      ...current,
      activities: [...current.activities, activity],
      tasks: [...newTasks, ...current.tasks]
    }));
    setParseResult(null);
    setRawText("");
    setToast(`已写入 ${newTasks.length} 个任务，并保存原始记录。`);
  }

  function queueParse(result: ParseResult) {
    setWorkspaceState((current) => ({ ...current, activities: [...current.activities, createActivity(result, true)] }));
    setPendingParses((current) => [result, ...current]);
    setParseResult(null);
    setToast("已保存原始记录，并加入待确认队列。");
  }

  function clearLocalState() {
    localStorage.removeItem(STORAGE_KEY);
    setWorkspaceState(workspace);
    setPendingParses([]);
    setParseResult(null);
    setToast("本地写入记录已清空。");
  }

  const highRiskCount = workspaceState.risks.filter((risk) => risk.level === "High" || risk.level === "Critical").length;
  const dueTodayCount = workspaceState.tasks.filter((task) => daysUntil(task.dueDate) <= 0 && task.status !== "Completed").length;
  const waitingCount = workspaceState.tasks.filter((task) => task.status === "Waiting Customer" || task.status === "Waiting Internal").length;
  const localTaskCount = workspaceState.tasks.filter((task) => task.id.startsWith("LOCAL-")).length;

  return (
    <main className="shell">
      <aside className="sidebar" aria-label="主导航">
        <div className="brand">
          <div className="brandMark">BD</div>
          <div>
            <strong>海外 BD OS</strong>
            <span>Phase 1B</span>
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
            <span>本地任务 {localTaskCount}</span>
            <span>原始记录 {workspaceState.activities.length}</span>
            <span>待确认 {pendingParses.length}</span>
            {localTaskCount || workspaceState.activities.length || pendingParses.length ? (
              <button onClick={clearLocalState}>清空本地记录</button>
            ) : null}
          </div>

          {toast ? <div className="successLine">{toast}</div> : null}
          {parseError ? <div className="errorLine">{parseError}</div> : null}
          {parseResult ? <ParsePreview result={parseResult} onConfirm={confirmParse} onQueue={queueParse} onClose={() => setParseResult(null)} /> : null}
        </section>

        <section className="grid twoColumns">
          <div className="panel">
            <PanelHeader eyebrow="今日 AI 简报" title="必须处理" icon={<Bell size={17} />} />
            <div className="stack">
              {briefing.mustDo.map(({ task, project }) => (
                <TaskRow key={task.id} task={task} project={project!} />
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
                  <TaskRow key={task.id} task={task} project={projectById.get(task.projectId)!} compact />
                ))}
            </div>
          </div>

          <div className="panel" id="risks">
            <PanelHeader eyebrow="风险中心" title="需要关注" icon={<AlertTriangle size={17} />} />
            <div className="stack">
              {workspaceState.risks.map((risk) => (
                <RiskRow key={risk.id} risk={risk} project={projectById.get(risk.projectId)!} />
              ))}
            </div>
          </div>

          <div className="panel">
            <PanelHeader eyebrow="等待事项" title="未闭环事项" icon={<MessageSquareText size={17} />} />
            <div className="stack">
              {briefing.waiting.map(({ task, project }) => (
                <TaskRow key={task.id} task={task} project={project!} compact />
              ))}
              {pendingParses.slice(0, 3).map((item, index) => (
                <article className="pendingRow" key={`${item.rawActivity.activityTime}-${index}`}>
                  <StatusBadge tone="amber">待确认</StatusBadge>
                  <div>
                    <strong>{eventTypeLabel[item.structuredEvent.eventType]}</strong>
                    <span>{item.rawActivity.rawText}</span>
                  </div>
                </article>
              ))}
              {briefing.waiting.length === 0 && pendingParses.length === 0 ? <EmptyLine text="暂无等待事项" /> : null}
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

function ParsePreview({
  result,
  onConfirm,
  onQueue,
  onClose
}: {
  result: ParseResult;
  onConfirm: (result: ParseResult) => void;
  onQueue: (result: ParseResult) => void;
  onClose: () => void;
}) {
  return (
    <div className="parsePreview">
      <div className="parseHeader">
        <div>
          <span>{parserModeLabel[result.parserMode]}</span>
          <strong>{eventTypeLabel[result.structuredEvent.eventType]}</strong>
        </div>
        <div className="parseActionsTop">
          <StatusBadge tone={result.writePolicy.needsUserConfirmation ? "amber" : "green"}>
            {result.writePolicy.needsUserConfirmation ? "需要确认" : "可写入"}
          </StatusBadge>
          <button className="iconButton" onClick={onClose} aria-label="关闭解析结果">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="parseGrid">
        <EntityBox label="客户" match={result.entityResolution.customer} />
        <EntityBox label="项目" match={result.entityResolution.project} />
        <EntityBox label="国家" match={result.entityResolution.country} />
        <EntityBox label="产品" match={result.entityResolution.product} />
      </div>

      <div className="parseDetails">
        <div>
          <p className="eyebrow">下一步动作</p>
          {result.recommendedActions.map((action) => (
            <article key={`${action.taskName}-${action.dueLabel}`} className="actionCard">
              <strong>{action.taskName}</strong>
              <span>{action.reason}</span>
              <small>
                {action.priority} · {formatDueLabel(action.dueLabel)} · {taskStatusLabel[action.status]}
              </small>
              {action.afterDone ? <small>完成后：{action.afterDone}</small> : null}
            </article>
          ))}
        </div>
        <div>
          <p className="eyebrow">缺失信息</p>
          <div className="tagWrap">
            {result.structuredEvent.missingInfo.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          {result.structuredEvent.riskSignals.length ? (
            <>
              <p className="eyebrow riskEyebrow">风险信号</p>
              <div className="tagWrap danger">
                {result.structuredEvent.riskSignals.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </>
          ) : null}
          {result.writePolicy.confirmationQuestions.length ? (
            <>
              <p className="eyebrow riskEyebrow">需要确认</p>
              <div className="tagWrap">
                {result.writePolicy.confirmationQuestions.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <div className="parseFooter">
        <button className="primaryButton compactButton" onClick={() => onConfirm(result)}>
          确认并写入任务
        </button>
        <button className="secondaryButton" onClick={() => onQueue(result)}>
          加入待确认
        </button>
      </div>
    </div>
  );
}

function EntityBox({ label, match }: { label: string; match: ParseResult["entityResolution"]["customer"] }) {
  return (
    <div className="entityBox">
      <span>{label}</span>
      <strong>{match.displayName ?? "待确认"}</strong>
      <small>
        {Math.round(match.confidence * 100)}% · {match.resolutionNote}
      </small>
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

function TaskRow({ task, project, compact = false }: { task: Task; project: Project; compact?: boolean }) {
  return (
    <article className="taskRow">
      <PriorityBadge priority={task.priority} />
      <div>
        <strong>{task.name}</strong>
        <span>
          {project.name} · {taskStatusLabel[task.status]}
        </span>
        {!compact ? <small>{task.reason}</small> : null}
      </div>
      <time>{formatShortDate(task.dueDate)}</time>
    </article>
  );
}

function RiskRow({ risk, project }: { risk: RiskEvent; project: Project }) {
  return (
    <article className="riskRow">
      <StatusBadge tone={risk.level === "High" || risk.level === "Critical" ? "red" : "amber"}>{riskLevelLabel[risk.level]}</StatusBadge>
      <div>
        <strong>{project.name}</strong>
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

function createActivity(result: ParseResult, needsConfirmation: boolean): ActivityRecord {
  return {
    id: `LOCAL-ACT-${Date.now()}`,
    rawText: result.rawActivity.rawText,
    sourceChannel: "Manual",
    activityTime: result.rawActivity.activityTime,
    customerId: result.entityResolution.customer.matchedId,
    projectId: result.entityResolution.project.matchedId,
    productId: result.entityResolution.product.matchedId,
    eventType: result.structuredEvent.eventType,
    needsConfirmation
  };
}

function readLocalState(): PersistedState | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    return {
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      pendingParses: Array.isArray(parsed.pendingParses) ? parsed.pendingParses : []
    };
  } catch {
    return null;
  }
}

