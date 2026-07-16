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
      customerIntent: "Customer wants to evaluate the product with a sample.",
      customerCommitment: null,
      blockedReason: "Sample details are not complete yet.",
      riskSignals: [],
      missingInfo: ["Sample model", "Receiver address", "Testing owner", "Expected testing date"],
      actions: [
        {
          taskName: "Confirm sample details and testing plan",
          status: "Action Required",
          priority: "P1",
          offset: 1,
          unit: "business",
          dueLabel: "1 business day",
          reason: "Sample requests should not move forward without receiver and testing context.",
          afterDone: "Create a shipment check task 7 calendar days after sample is sent."
        }
      ]
    };
  }

  if (hasAny(text, ["合同", "contract", "legal review", "内部审核", "review contract"])) {
    return {
      eventType: "Contract Review",
      suggestedStage: "Contract Review",
      customerIntent: "Customer is reviewing the contract internally.",
      customerCommitment: "Review contract internally",
      blockedReason: null,
      riskSignals: [],
      missingInfo: ["Expected review completion date", "Legal owner", "Open contract questions"],
      actions: [
        {
          taskName: "Follow up contract review progress",
          status: "Scheduled",
          priority: "P1",
          offset: 7,
          unit: "calendar",
          dueLabel: "7 calendar days",
          reason: "Contract review usually needs a timed follow-up before it stalls.",
          afterDone: "If no response after 14 days, raise a contract stalled risk."
        }
      ]
    };
  }

  if (hasAny(text, ["付款", "deposit", "pay", "payment", "到账", "50%"])) {
    return {
      eventType: "Payment Commitment",
      suggestedStage: "Payment",
      customerIntent: "Customer is close to payment but needs one blocker removed.",
      customerCommitment: hasAny(text, ["50%", "deposit"]) ? "Pay 50% deposit" : "Arrange payment",
      blockedReason: hasAny(text, ["wi-fi", "wifi", "bands", "频段"]) ? "Need Wi-Fi bands confirmation" : null,
      riskSignals: ["Payment blocked by confirmation item"],
      missingInfo: hasAny(text, ["wi-fi", "wifi", "bands", "频段"]) ? ["Exact product model", "Required Wi-Fi band list"] : ["Expected payment date"],
      actions: [
        {
          taskName: hasAny(text, ["wi-fi", "wifi", "bands", "频段"]) ? "Confirm Wi-Fi bands" : "Confirm payment schedule",
          status: "Action Required",
          priority: "P0",
          offset: 1,
          unit: "business",
          dueLabel: "1 business day",
          reason: "Payment intent is high and the blocker should be removed immediately.",
          afterDone: "Check whether payment is received 3 business days after the answer is sent."
        }
      ]
    };
  }

  if (hasAny(text, ["广告", "ad spend", "ads", "kol"]) && hasAny(text, ["没有明显", "no obvious", "not improve", "销量"])) {
    return {
      eventType: "Low Sales Issue",
      suggestedStage: "Low Sales Recovery",
      customerIntent: "Customer reports that marketing spend has not improved sales.",
      customerCommitment: null,
      blockedReason: "Marketing effectiveness is unclear.",
      riskSignals: ["Marketing ineffective", "Low sell-through"],
      missingInfo: ["Ad channel", "Budget", "Creative", "Clicks", "Conversion", "Retail price", "Inventory"],
      actions: [
        {
          taskName: "Collect ad performance and sales recovery data",
          status: "Action Required",
          priority: "P0",
          offset: 2,
          unit: "business",
          dueLabel: "2 business days",
          reason: "The issue needs evidence before pricing or channel actions are changed.",
          afterDone: "Create a recovery plan and monitor sell-through for the next month."
        }
      ]
    };
  }

  if (hasAny(text, ["库存", "inventory", "stock"]) || hasAny(text, ["卖了", "sold", "sell-through", "sales"])) {
    return {
      eventType: hasAny(text, ["库存", "inventory", "stock"]) ? "Inventory Update" : "Sales Data",
      suggestedStage: "Monthly Operation",
      customerIntent: "Customer shared sales or inventory performance.",
      customerCommitment: null,
      blockedReason: null,
      riskSignals: hasAny(text, ["只卖", "only sold", "no obvious", "没有明显"]) ? ["Low sell-through", "Inventory risk"] : [],
      missingInfo: ["Previous month sales", "Average monthly sales", "Current marketing activity", "Reorder plan"],
      actions: [
        {
          taskName: "Analyze sell-through and inventory risk",
          status: "Action Required",
          priority: "P1",
          offset: 2,
          unit: "business",
          dueLabel: "2 business days",
          reason: "Sales and inventory updates should be turned into a recovery or reorder decision.",
          afterDone: "If inventory coverage exceeds 3 months, create an inventory risk action."
        }
      ]
    };
  }

  if (hasAny(text, ["快闪", "pop-up", "popup", "营销", "campaign", "活动"])) {
    return {
      eventType: "Marketing Plan",
      suggestedStage: "Launch Preparation",
      customerIntent: "Customer is planning a market activity.",
      customerCommitment: "Prepare marketing activity",
      blockedReason: null,
      riskSignals: [],
      missingInfo: ["Activity date", "Location", "SKU", "Target sales", "Budget", "Material needs"],
      actions: [
        {
          taskName: "Collect marketing plan details",
          status: "Action Required",
          priority: "P1",
          offset: 1,
          unit: "business",
          dueLabel: "1 business day",
          reason: "Campaign plans need concrete details before materials and stock can be prepared.",
          afterDone: "Create a review task 7 calendar days after the activity ends."
        }
      ]
    };
  }

  return {
    eventType: "Customer Reply",
    suggestedStage: "Replied",
    customerIntent: "Customer shared a business update.",
    customerCommitment: null,
    blockedReason: null,
    riskSignals: [],
    missingInfo: ["Customer expectation", "Next decision date"],
    actions: [
      {
        taskName: "Clarify customer update and next step",
        status: "Action Required",
        priority: "P2",
        offset: 2,
        unit: "business",
        dueLabel: "2 business days",
        reason: "The update should be converted into a clear next action.",
        afterDone: "Update the project stage if the next step is confirmed."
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
  if (result.entityResolution.customer.confidence < 0.6) confirmationQuestions.push("Confirm customer");
  if (result.entityResolution.project.confidence < 0.6) confirmationQuestions.push("Confirm project");
  if (result.entityResolution.product.confidence < 0.6) confirmationQuestions.push("Confirm product");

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
