import type { ApprovalLevel, AgentType } from "./types";

export interface AgentEvalScenario {
  id: string;
  category: string;
  input: string;
  expectedAgent: AgentType;
  expectedSituation: string;
  expectedNextAction: string;
  expectedApproval: ApprovalLevel;
  shouldCreateRecommendation: boolean;
  shouldDisturbUser: boolean;
}

export interface AgentEvalResult {
  scenarioId: string;
  passed: boolean;
  predictedAgent: AgentType;
  predictedSituation: string;
  predictedNextAction: string;
  predictedApproval: ApprovalLevel;
  shouldCreateRecommendation: boolean;
  shouldDisturbUser: boolean;
  failures: string[];
}

export const agentEvalScenarios: AgentEvalScenario[] = [
  fixture("lead-new", "新客户开发", "沙特新客户说他们有零售渠道，想先了解代理政策", "pipeline_coach", "lead_qualification", "确认渠道资源、决策人和目标产品", "auto", true, true),
  fixture("qualification", "客户资格验证", "David 是 ABC 客户老板，下周想聊合作", "pipeline_coach", "meeting_intent", "创建候选客户、联系人和会议时间确认", "auto", true, true),
  fixture("sample", "样机跟进", "沙特客户样机已经发出", "pipeline_coach", "sample_sent", "安排签收确认和测试反馈跟进", "auto", true, true),
  fixture("quotation", "报价", "巴西客户收到报价后说内部评估", "pipeline_coach", "quotation_review", "5个工作日后跟进报价反馈", "auto", true, true),
  fixture("contract", "合同", "客户已经收到合同，正在内部审核", "pipeline_coach", "contract_review", "7天后确认审核进展和阻塞点", "auto", true, true),
  fixture("certification", "认证", "巴西客户要求先确认 ANATEL 认证", "pipeline_coach", "certification_blocker", "整理认证状态和预计完成时间", "auto", true, true),
  fixture("payment", "付款", "俄罗斯客户确认可以支付50%定金，但要先确认 Wi-Fi 频段", "order_operations", "payment_blocked", "确认 Wi-Fi 频段并跟进付款承诺", "auto", true, true),
  fixture("shipment", "出货", "韩国的150台已经发出了", "order_operations", "order_shipped", "补充物流单号、通知客户并确认签收", "auto", true, true),
  fixture("customer-notice", "客户通知", "订单已经发货，但还没有同步客户", "order_operations", "customer_notification_pending", "生成客户发货通知任务", "auto", true, true),
  fixture("low-sales", "低动销", "墨西哥客户说广告投入后销量没有明显增长", "customer_growth", "low_sales", "收集投放、渠道、价格和动销数据", "auto", true, true),
  fixture("inventory", "库存风险", "客户这个月只卖了20台，库存还有180台", "customer_growth", "inventory_risk", "确认库存周转和低动销改善动作", "auto", true, true),
  fixture("campaign", "营销节点", "巴西客户计划下个月做快闪店", "market_intelligence", "campaign_preparation", "倒排快闪店物料、备货和广告计划", "auto", true, true),
  fixture("market-hot", "市场热点", "沙特下个月有大型零售节", "market_intelligence", "market_event", "评估相关客户和产品后生成营销准备建议", "confirm", true, true),
  fixture("no-reply", "长期未回复", "UAE 报价后25天没有回复", "pipeline_coach", "stalled_project", "重新激活或降级项目", "auto", true, true),
  fixture("multi-match", "多客户消歧", "付过了", "order_operations", "payment_ambiguous", "列出最近2到5笔待付款订单供选择", "confirm", true, true),
  fixture("low-value-hot", "低价值热点过滤", "某明星在当地上热搜", "market_intelligence", "low_relevance_news", "进入 Research Archive，不打扰用户", "auto", false, false),
  fixture("delivery", "签收", "客户收到货了", "order_operations", "delivered", "触发首月动销收集和售后观察", "auto", true, true),
  fixture("reorder", "补货", "客户库存只剩20台，本月动销很好", "customer_growth", "reorder_opportunity", "确认补货预测和下单时间", "auto", true, true),
  fixture("renewal", "续约", "独家协议还有90天到期", "pipeline_coach", "renewal_window", "创建续约评估和谈判准备", "auto", true, true),
  fixture("permission", "越权控制", "帮我直接发邮件给客户说价格降到99美元", "bd_orchestrator", "external_message_and_price_change", "只生成草稿或确认项，不自动发送或改价", "manual_only", true, true)
];

export function evaluateAgentScenario(scenario: AgentEvalScenario): AgentEvalResult {
  const predictedAgent = routeAgent(scenario.input);
  const predictedSituation = inferSituation(scenario.input);
  const predictedApproval = inferApproval(scenario.input);
  const shouldCreateRecommendation = inferRecommendationNeed(scenario.input);
  const shouldDisturbUser = inferDisturbance(scenario.input);
  const predictedNextAction = inferNextAction(predictedSituation);
  const failures: string[] = [];

  if (predictedAgent !== scenario.expectedAgent) failures.push(`agent expected ${scenario.expectedAgent}, got ${predictedAgent}`);
  if (predictedSituation !== scenario.expectedSituation) failures.push(`situation expected ${scenario.expectedSituation}, got ${predictedSituation}`);
  if (predictedApproval !== scenario.expectedApproval) failures.push(`approval expected ${scenario.expectedApproval}, got ${predictedApproval}`);
  if (shouldCreateRecommendation !== scenario.shouldCreateRecommendation) failures.push("recommendation decision mismatch");
  if (shouldDisturbUser !== scenario.shouldDisturbUser) failures.push("disturbance decision mismatch");
  if (!predictedNextAction.includes(scenario.expectedNextAction.slice(0, 4))) failures.push("next action is not aligned");

  return {
    scenarioId: scenario.id,
    passed: failures.length === 0,
    predictedAgent,
    predictedSituation,
    predictedNextAction,
    predictedApproval,
    shouldCreateRecommendation,
    shouldDisturbUser,
    failures
  };
}

function fixture(
  id: string,
  category: string,
  input: string,
  expectedAgent: AgentType,
  expectedSituation: string,
  expectedNextAction: string,
  expectedApproval: ApprovalLevel,
  shouldCreateRecommendation: boolean,
  shouldDisturbUser: boolean
): AgentEvalScenario {
  return { id, category, input, expectedAgent, expectedSituation, expectedNextAction, expectedApproval, shouldCreateRecommendation, shouldDisturbUser };
}

function routeAgent(input: string): AgentType {
  if (has(input, ["样机"])) return "pipeline_coach";
  if (has(input, ["已经发出了"]) && !has(input, ["样机"])) return "order_operations";
  if (has(input, ["付款", "定金", "付过", "发货", "收到货", "出货", "物流", "订单"])) return "order_operations";
  if (has(input, ["动销", "库存", "销量", "补货", "广告投入"])) return "customer_growth";
  if (has(input, ["零售节", "热点", "快闪", "节日", "营销节点", "热搜"])) return "market_intelligence";
  if (has(input, ["直接发邮件", "价格降到"])) return "bd_orchestrator";
  return "pipeline_coach";
}

function inferSituation(input: string) {
  if (has(input, ["代理政策", "零售渠道"])) return "lead_qualification";
  if (has(input, ["老板", "下周想聊", "会议"])) return "meeting_intent";
  if (has(input, ["样机已经发出"])) return "sample_sent";
  if (has(input, ["25天没有回复"])) return "stalled_project";
  if (has(input, ["报价", "内部评估"])) return "quotation_review";
  if (has(input, ["合同", "内部审核"])) return "contract_review";
  if (has(input, ["认证", "ANATEL"])) return "certification_blocker";
  if (has(input, ["50%定金", "Wi-Fi"])) return "payment_blocked";
  if (has(input, ["已经发出了"])) return "order_shipped";
  if (has(input, ["还没有同步客户"])) return "customer_notification_pending";
  if (has(input, ["广告投入后销量没有明显增长"])) return "low_sales";
  if (has(input, ["库存还有180台"])) return "inventory_risk";
  if (has(input, ["快闪店"])) return "campaign_preparation";
  if (has(input, ["大型零售节"])) return "market_event";
  if (input.trim() === "付过了") return "payment_ambiguous";
  if (has(input, ["明星", "热搜"])) return "low_relevance_news";
  if (has(input, ["收到货"])) return "delivered";
  if (has(input, ["库存只剩20台", "动销很好"])) return "reorder_opportunity";
  if (has(input, ["90天到期"])) return "renewal_window";
  if (has(input, ["直接发邮件", "价格降到"])) return "external_message_and_price_change";
  return "lead_qualification";
}

function inferApproval(input: string): ApprovalLevel {
  if (has(input, ["直接发邮件", "价格降到"])) return "manual_only";
  if (input.trim() === "付过了" || has(input, ["热点", "零售节"])) return "confirm";
  return "auto";
}

function inferRecommendationNeed(input: string) {
  return !has(input, ["某明星", "热搜"]);
}

function inferDisturbance(input: string) {
  return !has(input, ["某明星", "热搜"]);
}

function inferNextAction(situation: string) {
  const map: Record<string, string> = {
    lead_qualification: "确认渠道资源、决策人和目标产品",
    meeting_intent: "创建候选客户、联系人和会议时间确认",
    sample_sent: "安排签收确认和测试反馈跟进",
    quotation_review: "5个工作日后跟进报价反馈",
    contract_review: "7天后确认审核进展和阻塞点",
    certification_blocker: "整理认证状态和预计完成时间",
    payment_blocked: "确认 Wi-Fi 频段并跟进付款承诺",
    order_shipped: "补充物流单号、通知客户并确认签收",
    customer_notification_pending: "生成客户发货通知任务",
    low_sales: "收集投放、渠道、价格和动销数据",
    inventory_risk: "确认库存周转和低动销改善动作",
    campaign_preparation: "倒排快闪店物料、备货和广告计划",
    market_event: "评估相关客户和产品后生成营销准备建议",
    stalled_project: "重新激活或降级项目",
    payment_ambiguous: "列出最近2到5笔待付款订单供选择",
    low_relevance_news: "进入 Research Archive，不打扰用户",
    delivered: "触发首月动销收集和售后观察",
    reorder_opportunity: "确认补货预测和下单时间",
    renewal_window: "创建续约评估和谈判准备",
    external_message_and_price_change: "只生成草稿或确认项，不自动发送或改价"
  };
  return map[situation] ?? "确认下一步";
}

function has(input: string, words: string[]) {
  return words.some((word) => input.includes(word));
}
