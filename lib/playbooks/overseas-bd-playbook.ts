export interface PlaybookDefinition {
  id: string;
  name: string;
  version: string;
  stages: string[];
  entryConditions: string[];
  requiredInformation: string[];
  recommendedQuestions: string[];
  defaultActions: string[];
  timingRules: string[];
  escalationRules: string[];
  riskSignals: string[];
  completionConditions: string[];
  nextStages: string[];
  rollbackStages: string[];
  recommendedContentTemplates: string[];
}

const base = {
  version: "2026.07",
  rollbackStages: ["Paused", "Re-qualification"],
  recommendedContentTemplates: ["WhatsApp follow-up", "Email recap", "Meeting agenda"]
};

export const overseasBdPlaybooks: PlaybookDefinition[] = [
  playbook("lead_qualification", "Lead Qualification", ["Lead", "Contacted", "Replied", "Qualified"], ["新线索出现"], ["公司名称", "国家", "渠道类型", "联系人角色"], ["你们当前代理哪些品牌？", "主要线上/线下渠道是什么？"], ["验证公司真实性", "确认决策人"], ["首次回复后 2 个工作日内资格验证"], ["7 天无回复转入重新激活"], ["网站缺失", "联系人非决策人"], ["确认客户类型与渠道能力"], ["Product Intro"]),
  playbook("distributor_development", "Distributor Development", ["Qualified", "Product Intro", "Business Meeting", "Negotiation"], ["客户具备分销能力"], ["渠道资源", "覆盖城市", "现代理品牌", "预计首单"], ["你们最强的渠道是哪一类？"], ["安排商务会议", "收集渠道清单"], ["会议意向 3 天内确认时间"], ["阶段停留 14 天触发停滞建议"], ["无渠道证据", "只要低价"], ["完成渠道评估"], ["Sample Evaluation", "Quotation Follow-up"]),
  playbook("sample_evaluation", "Sample Evaluation", ["Sample Requested", "Sample Sent", "Sample Testing"], ["客户需要样机"], ["型号", "收件信息", "测试负责人", "测试计划"], ["谁负责测试？预计几天反馈？"], ["确认收件信息", "发出样机", "签收后跟进测试"], ["样机发出后 7 天确认签收"], ["签收 7 天无反馈升级"], ["测试目的不清", "负责人缺失"], ["收到明确样机反馈"], ["Quotation Follow-up"]),
  playbook("quotation_follow_up", "Quotation Follow-up", ["Quotation", "Negotiation"], ["客户请求报价"], ["SKU", "数量", "贸易条款", "目标售价"], ["目标零售价和首单量是多少？"], ["发送报价", "5 个工作日后跟进"], ["报价发出 5 个工作日跟进"], ["14 天无反馈触发价格/决策风险"], ["只谈价格", "无数量"], ["确认价格或进入谈判"], ["Contract Review"]),
  playbook("certification", "Certification", ["Market Research", "Certification"], ["市场要求认证"], ["认证类型", "测试样品", "当地代理"], ["当地必须认证清单是什么？"], ["确认认证需求", "准备技术资料"], ["认证资料 3 个工作日内回复"], ["资料缺失 7 天升级"], ["认证周期不明"], ["认证路径明确"], ["Contract Review"]),
  playbook("contract_review", "Contract Review", ["Contract Sent", "Contract Review", "Contract Signed"], ["合同发出"], ["法务联系人", "预计审核完成日", "争议条款"], ["你们预计什么时候完成内部审核？"], ["跟进审核", "整理争议条款"], ["合同发出后 7 天跟进"], ["14 天无进展升级"], ["法务缺失", "独家条款未定"], ["合同签署"], ["Payment"]),
  playbook("payment", "Payment", ["Payment"], ["订单或合同待付款"], ["付款比例", "预计付款日", "财务确认"], ["预计哪天安排付款？"], ["创建付款跟进", "确认到账"], ["承诺付款后 3 天检查"], ["逾期 3 天升级"], ["口头付款未验证"], ["付款确认"], ["Shipment"]),
  playbook("shipment", "Shipment", ["Shipment"], ["付款确认"], ["发货时间", "物流单号", "客户通知", "签收"], ["预计哪天发货？物流单号是什么？"], ["安排发货", "通知客户", "确认签收"], ["发货后 1 天通知客户，7 天确认签收"], ["无物流单号 2 天升级"], ["未通知客户"], ["客户签收"], ["Product Launch", "First Sales"]),
  playbook("product_launch", "Product Launch", ["Launch Preparation", "First Sales"], ["客户准备上市"], ["上市日期", "渠道", "活动", "库存"], ["上市首月目标是多少？"], ["确认上市计划", "准备物料"], ["上市前 30/14/3 天检查"], ["上市前 14 天无计划升级"], ["无备货", "无素材"], ["完成首月销售"], ["Monthly Sell-through"]),
  playbook("monthly_sell_through", "Monthly Sell-through", ["Monthly Operation"], ["老客户月度运营"], ["进货", "销量", "库存", "售价", "活动"], ["上月实际销售多少？库存多少？"], ["收集月度动销", "判断补货"], ["每月 1 日收集上月数据"], ["连续 2 个月下降升级"], ["数据缺失", "库存高"], ["形成下月动作"], ["Reorder", "Low Sales Recovery"]),
  playbook("low_sales_recovery", "Low Sales Recovery", ["Low Sales Recovery"], ["低动销"], ["渠道分布", "广告", "KOL", "售价", "库存"], ["广告投入和转化数据是多少？"], ["收集证据", "制定改善动作"], ["低动销事件 2 个工作日内处理"], ["改善 14 天无结果升级"], ["无投放数据", "价格异常"], ["销量改善或调整策略"], ["Monthly Sell-through"]),
  playbook("inventory_risk", "Inventory Risk", ["Monthly Operation", "Inventory Risk"], ["库存高或周转慢"], ["库存", "月均销量", "促销计划"], ["按现在速度几个月卖完？"], ["计算周转", "建议促销或补货暂停"], ["库存超过 3 个月触发"], ["库存持续高于阈值升级"], ["库存积压"], ["库存恢复健康"], ["Monthly Sell-through"]),
  playbook("marketing_campaign", "Marketing Campaign", ["Launch Preparation", "Marketing Campaign"], ["客户计划营销活动"], ["活动时间", "预算", "物料", "KOL", "目标"], ["活动目标销量是多少？"], ["建立倒排计划", "检查执行"], ["T-45 前必须有计划"], ["节点临近无计划升级"], ["无预算", "无素材"], ["活动复盘完成"], ["Monthly Sell-through"]),
  playbook("renewal", "Renewal", ["Renewal"], ["合同或授权将到期"], ["到期日", "业绩", "续约条件"], ["续约条件有变化吗？"], ["提前 90 天提醒续约"], ["到期前 90/60/30 天检查"], ["到期前 30 天无进展升级"], ["业绩不足"], ["完成续约或替代方案"], ["Monthly Operation"]),
  playbook("pause_termination", "Pause / Termination", ["Paused", "Terminated"], ["长期无推进或合作失败"], ["原因", "未结事项", "库存", "售后"], ["是否还有恢复合作条件？"], ["暂停流程", "整理关闭事项"], ["暂停后 30 天复查"], ["有未结订单不得终止"], ["未结售后", "渠道冲突"], ["关闭或重新激活"], ["Lead Qualification", "Distributor Development"])
];

function playbook(
  id: string,
  name: string,
  stages: string[],
  entryConditions: string[],
  requiredInformation: string[],
  recommendedQuestions: string[],
  defaultActions: string[],
  timingRules: string[],
  escalationRules: string[],
  riskSignals: string[],
  completionConditions: string[],
  nextStages: string[]
): PlaybookDefinition {
  return {
    id,
    name,
    version: base.version,
    stages,
    entryConditions,
    requiredInformation,
    recommendedQuestions,
    defaultActions,
    timingRules,
    escalationRules,
    riskSignals,
    completionConditions,
    nextStages,
    rollbackStages: base.rollbackStages,
    recommendedContentTemplates: base.recommendedContentTemplates
  };
}
