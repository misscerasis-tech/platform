import type { Country, EventType, ParseResult, ProjectStage, RecommendedAction, WorkspaceData } from "./types";
import { addBusinessDays, addCalendarDays } from "./date-utils";

interface RulePlan {
  eventType: EventType;
  suggestedStage: ProjectStage;
  customerIntent: string;
  customerCommitment: string | null;
  blockedReason: string | null;
  riskSignals: string[];
  missingInfo: string[];
  actions: Array<Omit<RecommendedAction, "dueDate" | "dueLabel"> & { offset: number; unit: "business" | "calendar"; dueLabel: string }>;
}

export function classifyText(rawText: string): RulePlan {
  const text = rawText.toLowerCase();

  if (hasAny(text, ["样机", "sample", "demo unit", "prototype"])) {
    return {
      eventType: "Sample Request",
      suggestedStage: "Sample Requested",
      customerIntent: "客户希望先通过样机评估产品。",
      customerCommitment: null,
      blockedReason: "样机信息尚未补齐。",
      riskSignals: [],
      missingInfo: ["样机型号", "收件地址", "测试负责人", "预计测试时间"],
      actions: [
        {
          taskName: "确认样机信息和测试计划",
          status: "Action Required",
          priority: "P1",
          offset: 1,
          unit: "business",
          dueLabel: "1 个工作日",
          reason: "样机申请不能只记录兴趣，需要马上确认收件信息、测试目的和负责人。",
          afterDone: "样机发出后，自动创建 7 个自然日后的签收确认任务。"
        }
      ]
    };
  }

  if (hasAny(text, ["合同", "contract", "legal review", "内部审核", "review contract"])) {
    return {
      eventType: "Contract Review",
      suggestedStage: "Contract Review",
      customerIntent: "客户正在内部审核合同。",
      customerCommitment: "完成内部合同审核",
      blockedReason: null,
      riskSignals: [],
      missingInfo: ["预计审核完成时间", "法务负责人", "尚未解决的合同问题"],
      actions: [
        {
          taskName: "跟进合同审核进度",
          status: "Scheduled",
          priority: "P1",
          offset: 7,
          unit: "calendar",
          dueLabel: "7 个自然日",
          reason: "合同审核容易停滞，需要提前设定明确跟进点。",
          afterDone: "如果 14 天仍无进展，自动提升为合同停滞风险。"
        }
      ]
    };
  }

  if (hasAny(text, ["付款", "deposit", "pay", "payment", "到账", "50%"])) {
    return {
      eventType: "Payment Commitment",
      suggestedStage: "Payment",
      customerIntent: "客户接近付款，但仍有一个确认项阻塞。",
      customerCommitment: hasAny(text, ["50%", "deposit"]) ? "支付 50% 定金" : "安排付款",
      blockedReason: hasAny(text, ["wi-fi", "wifi", "bands", "频段"]) ? "需要确认 Wi-Fi 频段" : null,
      riskSignals: ["付款被确认事项阻塞"],
      missingInfo: hasAny(text, ["wi-fi", "wifi", "bands", "频段"]) ? ["准确产品型号", "客户需要确认的 Wi-Fi 频段"] : ["预计付款时间"],
      actions: [
        {
          taskName: hasAny(text, ["wi-fi", "wifi", "bands", "频段"]) ? "确认 Wi-Fi 频段" : "确认付款安排",
          status: "Action Required",
          priority: "P0",
          offset: 1,
          unit: "business",
          dueLabel: "1 个工作日",
          reason: "客户付款意向已经很强，应优先移除阻塞点。",
          afterDone: "回复客户后，自动创建 3 个工作日后的到账检查任务。"
        }
      ]
    };
  }

  if (hasAny(text, ["广告", "ad spend", "ads", "kol"]) && hasAny(text, ["没有明显", "no obvious", "not improve", "销量"])) {
    return {
      eventType: "Low Sales Issue",
      suggestedStage: "Low Sales Recovery",
      customerIntent: "客户反馈营销投入没有带来明显销量改善。",
      customerCommitment: null,
      blockedReason: "当前投放效果不清晰。",
      riskSignals: ["营销投入低效", "低动销"],
      missingInfo: ["广告渠道", "预算", "素材", "点击数据", "转化数据", "终端售价", "当前库存"],
      actions: [
        {
          taskName: "收集广告效果与动销改善数据",
          status: "Action Required",
          priority: "P0",
          offset: 2,
          unit: "business",
          dueLabel: "2 个工作日",
          reason: "调整价格或渠道动作前，需要先拿到投放与转化证据。",
          afterDone: "形成改善计划，并在下月继续监控动销变化。"
        }
      ]
    };
  }

  if (hasAny(text, ["库存", "inventory", "stock"]) || hasAny(text, ["卖了", "sold", "sell-through", "sales"])) {
    return {
      eventType: hasAny(text, ["库存", "inventory", "stock"]) ? "Inventory Update" : "Sales Data",
      suggestedStage: "Monthly Operation",
      customerIntent: "客户反馈了动销或库存表现。",
      customerCommitment: null,
      blockedReason: null,
      riskSignals: hasAny(text, ["只卖", "only sold", "no obvious", "没有明显"]) ? ["低动销", "库存风险"] : [],
      missingInfo: ["上月销量", "月均销量", "当前营销动作", "补货计划"],
      actions: [
        {
          taskName: "分析动销与库存风险",
          status: "Action Required",
          priority: "P1",
          offset: 2,
          unit: "business",
          dueLabel: "2 个工作日",
          reason: "动销和库存数据需要转化为改善动作或补货判断。",
          afterDone: "如果库存预计超过 3 个月无法售完，自动创建库存风险任务。"
        }
      ]
    };
  }

  if (hasAny(text, ["快闪", "pop-up", "popup", "营销", "campaign", "活动"])) {
    return {
      eventType: "Marketing Plan",
      suggestedStage: "Launch Preparation",
      customerIntent: "客户计划开展市场活动。",
      customerCommitment: "准备营销活动",
      blockedReason: null,
      riskSignals: [],
      missingInfo: ["活动时间", "地点", "主推 SKU", "目标销量", "预算", "物料需求"],
      actions: [
        {
          taskName: "收集营销活动计划细节",
          status: "Action Required",
          priority: "P1",
          offset: 1,
          unit: "business",
          dueLabel: "1 个工作日",
          reason: "活动计划需要落实到时间、地点、SKU、预算和物料，才能进入备货与执行。",
          afterDone: "活动结束后，自动创建 7 个自然日后的复盘任务。"
        }
      ]
    };
  }

  return {
    eventType: "Customer Reply",
    suggestedStage: "Replied",
    customerIntent: "客户提供了一条业务更新。",
    customerCommitment: null,
    blockedReason: null,
    riskSignals: [],
    missingInfo: ["客户期望", "下一次决策时间"],
    actions: [
      {
        taskName: "确认客户更新背后的下一步",
        status: "Action Required",
        priority: "P2",
        offset: 2,
        unit: "business",
        dueLabel: "2 个工作日",
        reason: "客户更新需要转化为明确行动，否则容易变成无效记录。",
        afterDone: "如果下一步明确，再更新项目阶段。"
      }
    ]
  };
}

export function materializeActions(plan: RulePlan, activityTime: string, country?: Country): RecommendedAction[] {
  return plan.actions.map((action) => ({
    taskName: action.taskName,
    status: action.status,
    priority: action.priority,
    dueDate:
      action.unit === "business"
        ? addBusinessDays(activityTime, action.offset, country)
        : addCalendarDays(activityTime, action.offset),
    dueLabel: action.dueLabel,
    reason: action.reason,
    afterDone: action.afterDone
  }));
}

export function deriveWritePolicy(result: Omit<ParseResult, "writePolicy">): ParseResult["writePolicy"] {
  const lowConfidence = [
    result.entityResolution.customer.confidence,
    result.entityResolution.project.confidence,
    result.entityResolution.product.confidence
  ].some((score) => score < 0.6);

  const confirmationQuestions: string[] = [];
  if (result.entityResolution.customer.confidence < 0.6) confirmationQuestions.push("确认客户");
  if (result.entityResolution.project.confidence < 0.6) confirmationQuestions.push("确认项目");
  if (result.entityResolution.product.confidence < 0.6) confirmationQuestions.push("确认产品");

  return {
    canAutoCreateActivity: true,
    canAutoCreateTasks: !lowConfidence,
    canUpdateProjectStage: false,
    needsUserConfirmation: lowConfidence || result.structuredEvent.riskSignals.length > 0,
    confirmationQuestions
  };
}

export function generateBriefing(workspace: WorkspaceData) {
  const projectById = new Map(workspace.projects.map((project) => [project.id, project]));

  const mustDo = workspace.tasks
    .filter((task) => task.priority === "P0" && task.status === "Action Required")
    .map((task) => ({ task, project: projectById.get(task.projectId) }))
    .filter((item) => item.project);

  const recommended = workspace.tasks
    .filter((task) => task.priority === "P1" && task.status === "Action Required")
    .map((task) => ({ task, project: projectById.get(task.projectId) }))
    .filter((item) => item.project);

  const waiting = workspace.tasks
    .filter((task) => task.status === "Waiting Customer" || task.status === "Waiting Internal")
    .map((task) => ({ task, project: projectById.get(task.projectId) }))
    .filter((item) => item.project);

  return { mustDo, recommended, waiting, risks: workspace.risks, marketEvents: workspace.marketEvents };
}

function hasAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
