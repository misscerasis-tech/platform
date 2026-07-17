import type { EventType, ProjectStage, RiskLevel, TaskStatus } from "./types";

export const eventTypeLabel: Record<EventType, string> = {
  "Lead Created": "新线索创建",
  "Customer Reply": "客户回复",
  "Qualification Info": "资格验证信息",
  "Product Interest": "产品兴趣",
  "Sample Request": "样机申请",
  "Sample Sent": "样机已发出",
  "Sample Received": "样机已签收",
  "Sample Feedback": "样机反馈",
  "Quotation Requested": "客户索要报价",
  "Quotation Sent": "报价已发出",
  "Price Objection": "价格异议",
  "Certification Question": "认证问题",
  "Contract Sent": "合同已发出",
  "Contract Review": "合同审核",
  "Contract Signed": "合同已签署",
  "Payment Commitment": "付款承诺",
  "Payment Received": "付款已到账",
  Shipment: "出货",
  "Launch Plan": "上市计划",
  "Marketing Plan": "营销计划",
  "Sales Data": "动销数据",
  "Inventory Update": "库存更新",
  "Low Sales Issue": "低动销问题",
  "After-sales Issue": "售后问题",
  "Competitor Info": "竞品信息",
  "Channel Conflict": "渠道冲突",
  "No Reply": "未回复",
  "Meeting Note": "会议记录"
};

export const stageLabel: Record<ProjectStage, string> = {
  Lead: "线索",
  Contacted: "已联系",
  Replied: "已回复",
  Qualified: "已验证",
  "Product Intro": "产品介绍",
  "Business Meeting": "商务会议",
  "Sample Requested": "样机申请",
  "Sample Sent": "样机已发出",
  "Sample Testing": "样机测试",
  Quotation: "报价",
  "Market Research": "市场调研",
  Certification: "认证",
  Negotiation: "商务谈判",
  "Contract Review": "合同审核",
  "Contract Signed": "合同签署",
  Payment: "付款",
  Shipment: "出货",
  "Launch Preparation": "上市准备",
  "First Sales": "首次销售",
  "Monthly Operation": "月度运营",
  Reorder: "补货",
  "Low Sales Recovery": "低动销改善",
  Renewal: "续约",
  Paused: "暂停",
  Terminated: "终止"
};

export const taskStatusLabel: Record<TaskStatus, string> = {
  "Action Required": "待我执行",
  "Waiting Customer": "等待客户",
  "Waiting Internal": "等待内部",
  Scheduled: "已排期",
  Blocked: "阻塞",
  Completed: "已完成",
  Cancelled: "已取消"
};

export const riskLevelLabel: Record<RiskLevel, string> = {
  None: "无",
  Low: "低",
  Medium: "中",
  High: "高",
  Critical: "严重"
};

export const parserModeLabel = {
  local_rules: "本地规则",
  openai: "AI 语义解析",
  local_fallback: "本地回退"
} as const;

export const eventImportanceLabel = {
  High: "高",
  Medium: "中",
  Low: "低"
} as const;

export const marketEventTypeLabel = {
  Holiday: "节日",
  "E-commerce": "电商",
  "Trade Show": "展会",
  Sports: "体育赛事",
  Campaign: "营销活动",
  Policy: "政策",
  "Manual Note": "手动备注"
} as const;

export function formatDueLabel(label: string) {
  return label
    .replace("1 business day", "1 个工作日")
    .replace("2 business days", "2 个工作日")
    .replace("3 business days", "3 个工作日")
    .replace("5 business days", "5 个工作日")
    .replace("7 calendar days", "7 个自然日");
}

