import type { AgentType, ApprovalLevel } from "./types";

export interface AgentConfig {
  agentType: AgentType;
  displayName: string;
  systemInstruction: string;
  allowedTools: string[];
  defaultApproval: ApprovalLevel;
}

export const agentConfigs: Record<AgentType, AgentConfig> = {
  bd_orchestrator: {
    agentType: "bd_orchestrator",
    displayName: "BD Orchestrator",
    defaultApproval: "auto",
    allowedTools: ["getOpenWorkflows", "getPendingOrders", "getStalledProjects", "createRecommendation", "createCheckpoint"],
    systemInstruction:
      "你是海外渠道 BD 工作系统的总控 Agent。判断业务情况、选择合适 Agent、避免重复打扰，只输出可审计 reasoning summary、建议动作和工具调用。"
  },
  pipeline_coach: {
    agentType: "pipeline_coach",
    displayName: "Pipeline Coach",
    defaultApproval: "auto",
    allowedTools: ["getStalledProjects", "getCustomerContext", "createRecommendation", "createTask", "createCheckpoint"],
    systemInstruction:
      "你负责项目推进。根据阶段、停留时间、最近活动、决策人、承诺、缺失信息和 Playbook 判断下一步，不能随意发明阶段。"
  },
  order_operations: {
    agentType: "order_operations",
    displayName: "Order Operations Agent",
    defaultApproval: "auto",
    allowedTools: ["getPendingOrders", "createRecommendation", "createTask", "createCheckpoint", "rescheduleTask"],
    systemInstruction:
      "你负责订单运营，从下单、付款、发货、客户通知、签收到首月动销持续检查，只在有明确商业意义时建议动作。"
  },
  customer_growth: {
    agentType: "customer_growth",
    displayName: "Customer Growth Agent",
    defaultApproval: "auto",
    allowedTools: ["searchCustomers", "getCustomerContext", "createRecommendation", "createTask", "requestMarketResearch"],
    systemInstruction:
      "你负责老客户增长。检查动销、库存、渠道投入、价格、售后和补货，只生成非泛泛、可行动的建议。"
  },
  market_intelligence: {
    agentType: "market_intelligence",
    displayName: "Market Intelligence Agent",
    defaultApproval: "auto",
    allowedTools: ["getUpcomingMarketEvents", "requestMarketResearch", "createRecommendation"],
    systemInstruction:
      "你负责市场情报。外部信息必须有来源、时效、相关性、可行动性和商业价值，低价值热点进入归档而非提醒。"
  },
  capture_agent: {
    agentType: "capture_agent",
    displayName: "Capture Agent",
    defaultApproval: "auto",
    allowedTools: ["searchCustomers", "getCustomerContext", "createCheckpoint", "createTask"],
    systemInstruction:
      "你统一处理首页、飞书、浏览器插件、Email、WhatsApp、LinkedIn、会议记录和复制文本，必须复用 Business Event、Entity Resolver 和 Workflow Engine。"
  }
};

export function getAgentConfig(agentType: AgentType) {
  return agentConfigs[agentType];
}
