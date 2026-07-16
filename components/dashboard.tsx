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
  TimerReset
} from "lucide-react";
import { useMemo, useState } from "react";
import { daysUntil, formatShortDate } from "@/lib/date-utils";
import { generateBriefing } from "@/lib/rules";
import type { ParseResult, Priority, Project, RiskEvent, Task, WorkspaceData } from "@/lib/types";

const sampleInputs = [
  "Russia customer confirmed they are ready to pay 50% deposit, but want to confirm Wi-Fi bands first.",
  "沙特客户表示有兴趣，但需要先看样机。",
  "客户已经收到合同，正在内部审核。",
  "客户这个月只卖了20台，库存还有180台。",
  "巴西客户计划下个月做快闪店。",
  "墨西哥客户说广告投入后销量没有明显增长。"
];

export function Dashboard({ workspace }: { workspace: WorkspaceData }) {
  const [rawText, setRawText] = useState(sampleInputs[0]);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const briefing = useMemo(() => generateBriefing(workspace), [workspace]);
  const projectById = useMemo(() => new Map(workspace.projects.map((project) => [project.id, project])), [workspace.projects]);
  const countryById = useMemo(() => new Map(workspace.countries.map((country) => [country.id, country])), [workspace.countries]);
  const customerById = useMemo(() => new Map(workspace.customers.map((customer) => [customer.id, customer])), [workspace.customers]);

  async function parseInput() {
    if (!rawText.trim()) return;

    setIsParsing(true);
    setParseError(null);

    try {
      const response = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, activityTime: new Date().toISOString() })
      });

      if (!response.ok) throw new Error("Parse failed");
      setParseResult((await response.json()) as ParseResult);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "Parse failed");
    } finally {
      setIsParsing(false);
    }
  }

  const highRiskCount = workspace.risks.filter((risk) => risk.level === "High" || risk.level === "Critical").length;
  const dueTodayCount = workspace.tasks.filter((task) => daysUntil(task.dueDate) <= 0 && task.status !== "Completed").length;
  const waitingCount = workspace.tasks.filter((task) => task.status === "Waiting Customer" || task.status === "Waiting Internal").length;

  return (
    <main className="shell">
      <aside className="sidebar" aria-label="Primary">
        <div className="brand">
          <div className="brandMark">BD</div>
          <div>
            <strong>Overseas OS</strong>
            <span>Phase 1</span>
          </div>
        </div>

        <nav className="navList">
          <a className="active" href="#today">
            <CircleDot size={16} />
            Today
          </a>
          <a href="#projects">
            <ListChecks size={16} />
            Projects
          </a>
          <a href="#risks">
            <ShieldAlert size={16} />
            Risks
          </a>
          <a href="#calendar">
            <CalendarDays size={16} />
            Calendar
          </a>
          <a href="#knowledge">
            <Database size={16} />
            Knowledge
          </a>
        </nav>
      </aside>

      <section className="workspace" id="today">
        <header className="topbar">
          <div className="searchBox">
            <Search size={16} />
            <span>Search country, customer, project</span>
          </div>
          <div className="todayStamp">
            <Clock3 size={16} />
            Jul 16, 2026
          </div>
        </header>

        <section className="quickRecord" aria-labelledby="quick-record-title">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">AI Quick Record</p>
              <h1 id="quick-record-title">Today&apos;s operating desk</h1>
            </div>
            <StatusBadge tone="green">Local loop ready</StatusBadge>
          </div>

          <div className="inputRow">
            <textarea value={rawText} onChange={(event) => setRawText(event.target.value)} rows={3} aria-label="AI quick record" />
            <button className="primaryButton" onClick={parseInput} disabled={isParsing || !rawText.trim()}>
              {isParsing ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
              Parse
            </button>
          </div>

          <div className="sampleRow" aria-label="Sample inputs">
            {sampleInputs.slice(0, 5).map((sample) => (
              <button key={sample} onClick={() => setRawText(sample)} title={sample}>
                {sample.length > 28 ? `${sample.slice(0, 28)}...` : sample}
              </button>
            ))}
          </div>

          {parseError ? <div className="errorLine">{parseError}</div> : null}
          {parseResult ? <ParsePreview result={parseResult} /> : null}
        </section>

        <section className="grid twoColumns">
          <div className="panel">
            <PanelHeader eyebrow="AI Briefing" title="Must do" icon={<Bell size={17} />} />
            <div className="stack">
              {briefing.mustDo.map(({ task, project }) => (
                <TaskRow key={task.id} task={task} project={project!} />
              ))}
            </div>
          </div>

          <div className="panel pulsePanel">
            <PanelHeader eyebrow="Week Pulse" title="Operating signals" icon={<TimerReset size={17} />} />
            <div className="metricGrid">
              <Metric label="Active Projects" value={workspace.projects.filter((project) => project.stageStatus === "Active").length} />
              <Metric label="High Risk" value={highRiskCount} tone="red" />
              <Metric label="Due Today" value={dueTodayCount} tone="amber" />
              <Metric label="Waiting" value={waitingCount} />
            </div>
            <div className="pipelineLine" aria-label="Pipeline">
              {["Lead", "Sample", "Quotation", "Contract", "Launch", "Growth"].map((stage, index) => (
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
            <PanelHeader eyebrow="Priority Tasks" title="Action queue" icon={<ListChecks size={17} />} />
            <div className="stack">
              {workspace.tasks
                .filter((task) => task.status === "Action Required")
                .slice(0, 5)
                .map((task) => (
                  <TaskRow key={task.id} task={task} project={projectById.get(task.projectId)!} compact />
                ))}
            </div>
          </div>

          <div className="panel" id="risks">
            <PanelHeader eyebrow="Risk Center" title="Needs attention" icon={<AlertTriangle size={17} />} />
            <div className="stack">
              {workspace.risks.map((risk) => (
                <RiskRow key={risk.id} risk={risk} project={projectById.get(risk.projectId)!} />
              ))}
            </div>
          </div>

          <div className="panel">
            <PanelHeader eyebrow="Waiting" title="Open loops" icon={<MessageSquareText size={17} />} />
            <div className="stack">
              {briefing.waiting.map(({ task, project }) => (
                <TaskRow key={task.id} task={task} project={project!} compact />
              ))}
              {briefing.waiting.length === 0 ? <EmptyLine text="No waiting items" /> : null}
            </div>
          </div>
        </section>

        <section className="grid twoColumns">
          <div className="panel" id="calendar">
            <PanelHeader eyebrow="Market Reminders" title="Next 60 days" icon={<Globe2 size={17} />} />
            <div className="marketList">
              {workspace.marketEvents.map((event) => (
                <div className="marketItem" key={event.id}>
                  <div>
                    <strong>{event.name}</strong>
                    <span>{countryById.get(event.countryId)?.name} · {event.eventType}</span>
                  </div>
                  <div className="marketDue">
                    <strong>{daysUntil(event.eventDate)}d</strong>
                    <span>{event.importance}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel" id="knowledge">
            <PanelHeader eyebrow="Knowledge" title="Fresh operating memory" icon={<Database size={17} />} />
            <div className="knowledgeList">
              {workspace.knowledge.map((item) => (
                <article key={item.id}>
                  <strong>{item.title}</strong>
                  <p>{item.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="panel dataPanel">
          <PanelHeader eyebrow="Project Map" title="Current operating surface" icon={<ArrowUpRight size={17} />} />
          <div className="tableLike">
            {workspace.projects.map((project) => (
              <div className="tableRow" key={project.id}>
                <div>
                  <strong>{project.name}</strong>
                  <span>{customerById.get(project.customerId)?.companyName} · {countryById.get(project.countryId)?.name}</span>
                </div>
                <StatusBadge tone={stageTone(project.healthLevel)}>{project.currentStage}</StatusBadge>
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

function ParsePreview({ result }: { result: ParseResult }) {
  return (
    <div className="parsePreview">
      <div className="parseHeader">
        <div>
          <span>{result.parserMode.replace("_", " ")}</span>
          <strong>{result.structuredEvent.eventType}</strong>
        </div>
        <StatusBadge tone={result.writePolicy.needsUserConfirmation ? "amber" : "green"}>
          {result.writePolicy.needsUserConfirmation ? "Needs confirmation" : "Ready"}
        </StatusBadge>
      </div>

      <div className="parseGrid">
        <EntityBox label="Customer" match={result.entityResolution.customer} />
        <EntityBox label="Project" match={result.entityResolution.project} />
        <EntityBox label="Country" match={result.entityResolution.country} />
        <EntityBox label="Product" match={result.entityResolution.product} />
      </div>

      <div className="parseDetails">
        <div>
          <p className="eyebrow">Next action</p>
          {result.recommendedActions.map((action) => (
            <article key={`${action.taskName}-${action.dueLabel}`} className="actionCard">
              <strong>{action.taskName}</strong>
              <span>{action.reason}</span>
              <small>{action.priority} · {action.dueLabel}</small>
            </article>
          ))}
        </div>
        <div>
          <p className="eyebrow">Missing information</p>
          <div className="tagWrap">
            {result.structuredEvent.missingInfo.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          {result.structuredEvent.riskSignals.length ? (
            <>
              <p className="eyebrow riskEyebrow">Risk signals</p>
              <div className="tagWrap danger">
                {result.structuredEvent.riskSignals.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function EntityBox({ label, match }: { label: string; match: ParseResult["entityResolution"]["customer"] }) {
  return (
    <div className="entityBox">
      <span>{label}</span>
      <strong>{match.displayName ?? "Unconfirmed"}</strong>
      <small>{Math.round(match.confidence * 100)}% · {match.resolutionNote}</small>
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
        <span>{project.name}</span>
        {!compact ? <small>{task.reason}</small> : null}
      </div>
      <time>{formatShortDate(task.dueDate)}</time>
    </article>
  );
}

function RiskRow({ risk, project }: { risk: RiskEvent; project: Project }) {
  return (
    <article className="riskRow">
      <StatusBadge tone={risk.level === "High" || risk.level === "Critical" ? "red" : "amber"}>{risk.level}</StatusBadge>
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

