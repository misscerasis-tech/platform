import type { WorkspaceData } from "./types";

const today = new Date("2026-07-16T09:00:00+08:00");
const iso = (offsetDays: number, hour = 9) => {
  const next = new Date(today);
  next.setDate(today.getDate() + offsetDays);
  next.setHours(hour, 0, 0, 0);
  return next.toISOString();
};

export const seedWorkspace: WorkspaceData = {
  countries: [
    {
      id: "MKT-SA",
      name: "Saudi Arabia",
      chineseName: "沙特",
      aliases: ["saudi", "ksa", "沙特", "沙特阿拉伯", "riyadh"],
      region: "Middle East",
      timezone: "Asia/Riyadh",
      workingDays: [0, 1, 2, 3, 4],
      weekendDays: [5, 6],
      priorityMarket: true
    },
    {
      id: "MKT-BR",
      name: "Brazil",
      chineseName: "巴西",
      aliases: ["brazil", "brasil", "巴西", "sao paulo", "rio"],
      region: "LATAM",
      timezone: "America/Sao_Paulo",
      workingDays: [1, 2, 3, 4, 5],
      weekendDays: [0, 6],
      priorityMarket: true
    },
    {
      id: "MKT-MX",
      name: "Mexico",
      chineseName: "墨西哥",
      aliases: ["mexico", "mx", "墨西哥", "cdmx"],
      region: "LATAM",
      timezone: "America/Mexico_City",
      workingDays: [1, 2, 3, 4, 5],
      weekendDays: [0, 6],
      priorityMarket: true
    },
    {
      id: "MKT-IL",
      name: "Israel",
      chineseName: "以色列",
      aliases: ["israel", "以色列", "tel aviv", "hebrew"],
      region: "Middle East",
      timezone: "Asia/Jerusalem",
      workingDays: [0, 1, 2, 3, 4],
      weekendDays: [5, 6],
      priorityMarket: true
    },
    {
      id: "MKT-RU",
      name: "Russia",
      chineseName: "俄罗斯",
      aliases: ["russia", "russian", "俄罗斯", "moscow"],
      region: "Europe",
      timezone: "Europe/Moscow",
      workingDays: [1, 2, 3, 4, 5],
      weekendDays: [0, 6],
      priorityMarket: true
    },
    {
      id: "MKT-AE",
      name: "United Arab Emirates",
      chineseName: "阿联酋",
      aliases: ["uae", "dubai", "abu dhabi", "阿联酋", "迪拜"],
      region: "Middle East",
      timezone: "Asia/Dubai",
      workingDays: [1, 2, 3, 4, 5],
      weekendDays: [0, 6],
      priorityMarket: false
    }
  ],
  products: [
    {
      id: "PRD-A",
      name: "Product A",
      category: "Consumer Electronics",
      aliases: ["product a", "main product", "主推产品", "a款"],
      certification: ["CE", "FCC", "SASO"],
      recommendedPriceRange: "USD 129-149"
    },
    {
      id: "PRD-B",
      name: "Product B",
      category: "Consumer Electronics",
      aliases: ["product b", "b款", "new model"],
      certification: ["CE", "FCC", "ANATEL"],
      recommendedPriceRange: "USD 89-109"
    },
    {
      id: "PRD-C",
      name: "Product C",
      category: "Accessories",
      aliases: ["product c", "accessory", "配件"],
      certification: ["CE"],
      recommendedPriceRange: "USD 39-49"
    }
  ],
  customers: [
    {
      id: "CUS-RU-01",
      companyName: "Russia Distributor",
      countryId: "MKT-RU",
      tier: "A",
      businessType: ["Distributor", "Retail"],
      channelCapability: ["Offline Retail", "E-commerce"],
      responseSpeed: "Normal",
      investmentLevel: "Medium"
    },
    {
      id: "CUS-IL-01",
      companyName: "Israel Partner",
      countryId: "MKT-IL",
      tier: "B",
      businessType: ["Distributor", "B2B"],
      channelCapability: ["Education", "Retail"],
      responseSpeed: "Fast",
      investmentLevel: "Medium"
    },
    {
      id: "CUS-SA-01",
      companyName: "Saudi Channel Group",
      countryId: "MKT-SA",
      tier: "A",
      businessType: ["Distributor", "Retail"],
      channelCapability: ["Operator", "Retail", "E-commerce"],
      responseSpeed: "Slow",
      investmentLevel: "High"
    },
    {
      id: "CUS-BR-01",
      companyName: "Brazil Partner",
      countryId: "MKT-BR",
      tier: "A",
      businessType: ["Distributor", "Retail"],
      channelCapability: ["Pop-up", "E-commerce", "Offline Retail"],
      responseSpeed: "Normal",
      investmentLevel: "High"
    },
    {
      id: "CUS-MX-01",
      companyName: "Mexico Retail Partner",
      countryId: "MKT-MX",
      tier: "B",
      businessType: ["Retailer", "E-commerce"],
      channelCapability: ["E-commerce", "Offline Retail"],
      responseSpeed: "Unstable",
      investmentLevel: "Low"
    },
    {
      id: "CUS-AE-01",
      companyName: "UAE Premium Retail",
      countryId: "MKT-AE",
      tier: "B",
      businessType: ["Retailer"],
      channelCapability: ["APR", "Offline Retail"],
      responseSpeed: "Slow",
      investmentLevel: "Unknown"
    }
  ],
  contacts: [],
  inventory: [
    { id: "INV-RU-A", customerId: "CUS-RU-01", productId: "PRD-A", quantity: 86, updatedAt: iso(-2, 10) },
    { id: "INV-IL-A", customerId: "CUS-IL-01", productId: "PRD-A", quantity: 42, updatedAt: iso(-4, 16) },
    { id: "INV-SA-B", customerId: "CUS-SA-01", productId: "PRD-B", quantity: 0, updatedAt: iso(-1, 12) },
    { id: "INV-BR-A", customerId: "CUS-BR-01", productId: "PRD-A", quantity: 120, updatedAt: iso(-3, 11) },
    { id: "INV-MX-A", customerId: "CUS-MX-01", productId: "PRD-A", quantity: 180, updatedAt: iso(-5, 15) },
    { id: "INV-AE-C", customerId: "CUS-AE-01", productId: "PRD-C", quantity: 36, updatedAt: iso(-12, 9) }
  ],
  orders: [
    {
      id: "ORD-RU-2026-001",
      customerId: "CUS-RU-01",
      productId: "PRD-A",
      orderDate: "2026-04-16T10:00:00+08:00",
      paidAt: "2026-04-18T10:00:00+08:00",
      status: "Paid",
      quantity: 400,
      amount: 52000,
      currency: "USD",
      channel: "Offline Retail"
    },
    {
      id: "ORD-RU-2026-002",
      customerId: "CUS-RU-01",
      productId: "PRD-A",
      orderDate: "2026-07-10T10:00:00+08:00",
      paidAt: null,
      status: "Confirmed",
      quantity: 600,
      amount: 78000,
      currency: "USD",
      channel: "E-commerce"
    },
    {
      id: "ORD-BR-2026-001",
      customerId: "CUS-BR-01",
      productId: "PRD-A",
      orderDate: "2026-02-12T10:00:00+08:00",
      paidAt: "2026-02-18T10:00:00+08:00",
      status: "Shipped",
      quantity: 520,
      amount: 68640,
      currency: "USD",
      channel: "Offline Retail"
    },
    {
      id: "ORD-BR-2026-002",
      customerId: "CUS-BR-01",
      productId: "PRD-A",
      orderDate: "2026-06-20T10:00:00+08:00",
      paidAt: "2026-06-23T10:00:00+08:00",
      status: "Paid",
      quantity: 300,
      amount: 39600,
      currency: "USD",
      channel: "Pop-up"
    },
    {
      id: "ORD-MX-2026-001",
      customerId: "CUS-MX-01",
      productId: "PRD-A",
      orderDate: "2026-01-15T10:00:00+08:00",
      paidAt: "2026-01-20T10:00:00+08:00",
      status: "Shipped",
      quantity: 240,
      amount: 30960,
      currency: "USD",
      channel: "E-commerce"
    },
    {
      id: "ORD-MX-2026-002",
      customerId: "CUS-MX-01",
      productId: "PRD-A",
      orderDate: "2026-07-12T10:00:00+08:00",
      paidAt: null,
      status: "Confirmed",
      quantity: 180,
      amount: 23220,
      currency: "USD",
      channel: "Offline Retail"
    },
    {
      id: "ORD-SA-2026-001",
      customerId: "CUS-SA-01",
      productId: "PRD-B",
      orderDate: "2026-05-02T10:00:00+08:00",
      paidAt: "2026-05-05T10:00:00+08:00",
      status: "Paid",
      quantity: 300,
      amount: 28500,
      currency: "USD",
      channel: "Operator"
    },
    {
      id: "ORD-IL-2026-001",
      customerId: "CUS-IL-01",
      productId: "PRD-A",
      orderDate: "2026-03-12T10:00:00+08:00",
      paidAt: "2026-03-15T10:00:00+08:00",
      status: "Shipped",
      quantity: 160,
      amount: 21120,
      currency: "USD",
      channel: "Education"
    }
  ],
  projects: [
    {
      id: "PRJ-RU-A-001",
      name: "Russia Distributor - Product A - Distributor Development",
      customerId: "CUS-RU-01",
      countryId: "MKT-RU",
      productId: "PRD-A",
      type: "Distributor Development",
      currentStage: "Payment",
      stageStatus: "Active",
      priority: "P0",
      healthScore: 72,
      healthLevel: "Yellow",
      riskLevel: "Medium",
      nextAction: "确认 Wi-Fi 频段，解除定金付款阻塞",
      nextActionDue: iso(0, 18),
      lastActivityAt: iso(-1, 16),
      expectedValue: 180000
    },
    {
      id: "PRJ-IL-A-002",
      name: "Israel Partner - Product A - Hebrew Test",
      customerId: "CUS-IL-01",
      countryId: "MKT-IL",
      productId: "PRD-A",
      type: "Certification Project",
      currentStage: "Sample Testing",
      stageStatus: "Active",
      priority: "P1",
      healthScore: 78,
      healthLevel: "Green",
      riskLevel: "Low",
      nextAction: "确认希伯来语测试进度",
      nextActionDue: iso(1),
      lastActivityAt: iso(-3, 12),
      expectedValue: 90000
    },
    {
      id: "PRJ-SA-B-003",
      name: "Saudi Channel Group - Product B - Sample Evaluation",
      customerId: "CUS-SA-01",
      countryId: "MKT-SA",
      productId: "PRD-B",
      type: "Exclusive Distributor",
      currentStage: "Sample Requested",
      stageStatus: "Active",
      priority: "P1",
      healthScore: 66,
      healthLevel: "Yellow",
      riskLevel: "Medium",
      nextAction: "确认样机收件人与测试计划",
      nextActionDue: iso(1),
      lastActivityAt: iso(-2, 10),
      expectedValue: 260000
    },
    {
      id: "PRJ-BR-A-004",
      name: "Brazil Partner - Product A - Pop-up Campaign",
      customerId: "CUS-BR-01",
      countryId: "MKT-BR",
      productId: "PRD-A",
      type: "Marketing Campaign",
      currentStage: "Launch Preparation",
      stageStatus: "Active",
      priority: "P1",
      healthScore: 74,
      healthLevel: "Yellow",
      riskLevel: "Medium",
      nextAction: "收集快闪店计划细节",
      nextActionDue: iso(2),
      lastActivityAt: iso(-1, 11),
      expectedValue: 120000
    },
    {
      id: "PRJ-MX-A-005",
      name: "Mexico Retail Partner - Product A - Low Sales Recovery",
      customerId: "CUS-MX-01",
      countryId: "MKT-MX",
      productId: "PRD-A",
      type: "Existing Customer Growth",
      currentStage: "Low Sales Recovery",
      stageStatus: "Blocked",
      priority: "P0",
      healthScore: 38,
      healthLevel: "Red",
      riskLevel: "High",
      nextAction: "复盘广告投入与动销差距",
      nextActionDue: iso(0, 17),
      lastActivityAt: iso(-8, 15),
      expectedValue: 75000
    },
    {
      id: "PRJ-AE-C-006",
      name: "UAE Premium Retail - Product C - Retail Channel",
      customerId: "CUS-AE-01",
      countryId: "MKT-AE",
      productId: "PRD-C",
      type: "Retail Channel",
      currentStage: "Quotation",
      stageStatus: "Active",
      priority: "P2",
      healthScore: 49,
      healthLevel: "Red",
      riskLevel: "High",
      nextAction: "重新激活报价沟通",
      nextActionDue: iso(1),
      lastActivityAt: iso(-25, 9),
      expectedValue: 45000
    }
  ],
  activities: [],
  businessEvents: [],
  workflows: [],
  meetings: [],
  checkpoints: [],
  recommendations: [],
  agentRuns: [],
  tasks: [
    {
      id: "TSK-001",
      name: "确认 Russia Distributor 的 Wi-Fi 频段",
      projectId: "PRJ-RU-A-001",
      type: "Check",
      status: "Action Required",
      priority: "P0",
      dueDate: iso(0, 18),
      deadlineType: "Hard Deadline",
      reminderLevel: "Risk Alert",
      reason: "客户定金付款被技术确认事项阻塞。"
    },
    {
      id: "TSK-002",
      name: "确认以色列客户希伯来语测试进度",
      projectId: "PRJ-IL-A-002",
      type: "Follow Up",
      status: "Action Required",
      priority: "P1",
      dueDate: iso(1),
      deadlineType: "Recommended Follow-up",
      reminderLevel: "Important",
      reason: "样机测试反馈预计本周返回。"
    },
    {
      id: "TSK-003",
      name: "向 Brazil Partner 确认快闪店计划细节",
      projectId: "PRJ-BR-A-004",
      type: "Ask",
      status: "Action Required",
      priority: "P1",
      dueDate: iso(2),
      deadlineType: "Recommended Follow-up",
      reminderLevel: "Important",
      reason: "活动执行需要明确时间、地点、SKU 和物料安排。"
    },
    {
      id: "TSK-004",
      name: "收集墨西哥动销与广告投放数据",
      projectId: "PRJ-MX-A-005",
      type: "Review",
      status: "Action Required",
      priority: "P0",
      dueDate: iso(0, 17),
      deadlineType: "Hard Deadline",
      reminderLevel: "Risk Alert",
      reason: "广告投入没有明显转化为销量提升。"
    },
    {
      id: "TSK-005",
      name: "等待沙特客户补充样机收件信息",
      projectId: "PRJ-SA-B-003",
      type: "Follow Up",
      status: "Waiting Customer",
      priority: "P1",
      dueDate: iso(1),
      deadlineType: "Recommended Follow-up",
      reminderLevel: "Important",
      reason: "样机寄送缺少收件人和地址信息。"
    }
  ],
  risks: [
    {
      id: "RSK-001",
      projectId: "PRJ-MX-A-005",
      type: "Marketing Ineffective",
      level: "High",
      reason: "客户反馈广告投入后销量没有明显增长。",
      recommendedAction: "收集投放数据，并重建低动销改善方案。",
      dueDate: iso(0, 17)
    },
    {
      id: "RSK-002",
      projectId: "PRJ-AE-C-006",
      type: "No Reply",
      level: "High",
      reason: "报价阶段已有 25 天没有有效推进。",
      recommendedAction: "发送重新激活消息，或判断是否暂停该项目。",
      dueDate: iso(1)
    },
    {
      id: "RSK-003",
      projectId: "PRJ-SA-B-003",
      type: "Stalled Project",
      level: "Medium",
      reason: "客户已提出样机需求，但寄送信息尚未完整。",
      recommendedAction: "补问收件人、地址和测试负责人。",
      dueDate: iso(1)
    }
  ],
  marketEvents: [
    {
      id: "MCE-001",
      countryId: "MKT-SA",
      name: "沙特零售节日营销准备窗口",
      eventType: "Holiday",
      eventDate: iso(45),
      prepStartDate: iso(0),
      importance: "High",
      suggestedAction: "确认营销计划、主推 SKU、物料截止时间和组合销售政策。"
    },
    {
      id: "MCE-002",
      countryId: "MKT-BR",
      name: "巴西快闪店筹备窗口",
      eventType: "Campaign",
      eventDate: iso(30),
      prepStartDate: iso(2),
      importance: "High",
      suggestedAction: "锁定城市、零售合作方、人员安排和演示物料。"
    },
    {
      id: "MCE-003",
      countryId: "MKT-MX",
      name: "墨西哥电商投放复盘节点",
      eventType: "E-commerce",
      eventDate: iso(14),
      prepStartDate: iso(1),
      importance: "Medium",
      suggestedAction: "对比广告投入、点击、转化和实际动销。"
    }
  ],
  knowledge: [
    {
      id: "KNO-001",
      title: "墨西哥低动销改善需要先拿到投放证据",
      type: "Lesson",
      summary: "墨西哥动销偏弱时，先要求客户提供渠道、预算、素材、流量和转化数据，再讨论价格或渠道调整。",
      relatedProjectId: "PRJ-MX-A-005",
      relatedCountryId: "MKT-MX",
      status: "Active"
    },
    {
      id: "KNO-002",
      title: "巴西客户更依赖具体活动日历推进",
      type: "Customer",
      summary: "当上市时间、主推 SKU、物料和门店执行被整理成一张计划表时，Brazil Partner 推进速度更快。",
      relatedProjectId: "PRJ-BR-A-004",
      relatedCountryId: "MKT-BR",
      status: "Active"
    },
    {
      id: "KNO-003",
      title: "沙特样机项目需要提前确认测试负责人",
      type: "Country",
      summary: "沙特客户提出样机需求后，应先确认收件信息和测试负责人，再批准寄送。",
      relatedProjectId: "PRJ-SA-B-003",
      relatedCountryId: "MKT-SA",
      status: "Active"
    }
  ],
  systemStatus: {
    database: "disconnected",
    databaseMode: "unknown",
    openAI: "mock",
    scheduler: "stopped",
    jobQueue: "idle",
    marketResearch: "mock",
    feishu: "not_configured",
    browserExtension: "available",
    lastAgentRun: null,
    lastBriefingRun: null,
    lastResearchRun: null,
    lastSyncTime: null
  }
};
