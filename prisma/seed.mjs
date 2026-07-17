import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const toJson = (value) => JSON.stringify(value);
const date = (value) => new Date(value);

const countries = [
  ["MKT-SA", "Saudi Arabia", "沙特", ["saudi", "ksa", "沙特", "沙特阿拉伯", "riyadh"], "Middle East", "Asia/Riyadh", [0, 1, 2, 3, 4], [5, 6], true],
  ["MKT-BR", "Brazil", "巴西", ["brazil", "brasil", "巴西", "sao paulo", "rio"], "LATAM", "America/Sao_Paulo", [1, 2, 3, 4, 5], [0, 6], true],
  ["MKT-MX", "Mexico", "墨西哥", ["mexico", "mx", "墨西哥", "cdmx"], "LATAM", "America/Mexico_City", [1, 2, 3, 4, 5], [0, 6], true],
  ["MKT-IL", "Israel", "以色列", ["israel", "以色列", "tel aviv", "hebrew"], "Middle East", "Asia/Jerusalem", [0, 1, 2, 3, 4], [5, 6], true],
  ["MKT-RU", "Russia", "俄罗斯", ["russia", "russian", "俄罗斯", "moscow"], "Europe", "Europe/Moscow", [1, 2, 3, 4, 5], [0, 6], true],
  ["MKT-AE", "United Arab Emirates", "阿联酋", ["uae", "dubai", "abu dhabi", "阿联酋", "迪拜"], "Middle East", "Asia/Dubai", [1, 2, 3, 4, 5], [0, 6], false],
  ["MKT-KR", "South Korea", "韩国", ["korea", "south korea", "韩国", "kr", "seoul"], "APAC", "Asia/Seoul", [1, 2, 3, 4, 5], [0, 6], true]
];

const products = [
  ["PRD-A", "Product A", "Consumer Electronics", ["product a", "main product", "主推产品", "a款"], ["CE", "FCC", "SASO"], "USD 129-149"],
  ["PRD-B", "Product B", "Consumer Electronics", ["product b", "b款", "new model"], ["CE", "FCC", "ANATEL"], "USD 89-109"],
  ["PRD-C", "Product C", "Accessories", ["product c", "accessory", "配件"], ["CE"], "USD 39-49"]
];

const customers = [
  ["CUS-RU-01", "Russia Distributor", "MKT-RU", "A", ["Distributor", "Retail"], ["Offline Retail", "E-commerce"], "Normal", "Medium", ["Russia Distributor", "俄罗斯客户"]],
  ["CUS-IL-01", "Israel Partner", "MKT-IL", "B", ["Distributor", "B2B"], ["Education", "Retail"], "Fast", "Medium", ["Israel Partner", "以色列客户"]],
  ["CUS-SA-01", "Saudi Channel Group", "MKT-SA", "A", ["Distributor", "Retail"], ["Operator", "Retail", "E-commerce"], "Slow", "High", ["Saudi Channel Group", "沙特客户"]],
  ["CUS-BR-01", "Brazil Partner", "MKT-BR", "A", ["Distributor", "Retail"], ["Pop-up", "E-commerce", "Offline Retail"], "Normal", "High", ["Brazil Partner", "巴西客户"]],
  ["CUS-MX-01", "Mexico Retail Partner", "MKT-MX", "B", ["Retailer", "E-commerce"], ["E-commerce", "Offline Retail"], "Unstable", "Low", ["Mexico Retail Partner", "墨西哥客户"]],
  ["CUS-AE-01", "UAE Premium Retail", "MKT-AE", "B", ["Retailer"], ["APR", "Offline Retail"], "Slow", "Unknown", ["UAE Premium Retail"]]
];

const contacts = [
  ["CON-RU-01", "Ivan", "CUS-RU-01", "General Manager", "Decision Maker", "MKT-RU"],
  ["CON-BR-01", "Maria", "CUS-BR-01", "Marketing Lead", "Influencer", "MKT-BR"],
  ["CON-MX-01", "Carlos", "CUS-MX-01", "Sales Director", "Decision Maker", "MKT-MX"],
  ["CON-SA-01", "Ahmed", "CUS-SA-01", "BD Director", "Decision Maker", "MKT-SA"]
];

const inventory = [
  ["INV-RU-A", "CUS-RU-01", "PRD-A", 86, "2026-07-14T10:00:00+08:00"],
  ["INV-IL-A", "CUS-IL-01", "PRD-A", 42, "2026-07-12T16:00:00+08:00"],
  ["INV-SA-B", "CUS-SA-01", "PRD-B", 0, "2026-07-15T12:00:00+08:00"],
  ["INV-BR-A", "CUS-BR-01", "PRD-A", 120, "2026-07-13T11:00:00+08:00"],
  ["INV-MX-A", "CUS-MX-01", "PRD-A", 180, "2026-07-11T15:00:00+08:00"],
  ["INV-AE-C", "CUS-AE-01", "PRD-C", 36, "2026-07-04T09:00:00+08:00"]
];

const orders = [
  ["ORD-RU-2026-001", "CUS-RU-01", "PRD-A", "2026-04-16T10:00:00+08:00", 400, 130, "USD", 52000, "Offline Retail", "payment_confirmed", "ready_to_ship", "2026-04-18T10:00:00+08:00"],
  ["ORD-RU-2026-002", "CUS-RU-01", "PRD-A", "2026-07-10T10:00:00+08:00", 600, 130, "USD", 78000, "E-commerce", "awaiting_payment", "details_pending", null],
  ["ORD-BR-2026-001", "CUS-BR-01", "PRD-A", "2026-02-12T10:00:00+08:00", 520, 132, "USD", 68640, "Offline Retail", "payment_confirmed", "shipped", "2026-02-18T10:00:00+08:00"],
  ["ORD-BR-2026-002", "CUS-BR-01", "PRD-A", "2026-06-20T10:00:00+08:00", 300, 132, "USD", 39600, "Pop-up", "payment_confirmed", "ready_to_ship", "2026-06-23T10:00:00+08:00"],
  ["ORD-MX-2026-001", "CUS-MX-01", "PRD-A", "2026-01-15T10:00:00+08:00", 240, 129, "USD", 30960, "E-commerce", "payment_confirmed", "shipped", "2026-01-20T10:00:00+08:00"],
  ["ORD-MX-2026-002", "CUS-MX-01", "PRD-A", "2026-07-12T10:00:00+08:00", 180, 129, "USD", 23220, "Offline Retail", "awaiting_payment", "details_pending", null],
  ["ORD-SA-2026-001", "CUS-SA-01", "PRD-B", "2026-05-02T10:00:00+08:00", 300, 95, "USD", 28500, "Operator", "payment_confirmed", "ready_to_ship", "2026-05-05T10:00:00+08:00"],
  ["ORD-IL-2026-001", "CUS-IL-01", "PRD-A", "2026-03-12T10:00:00+08:00", 160, 132, "USD", 21120, "Education", "payment_confirmed", "shipped", "2026-03-15T10:00:00+08:00"]
];

const projects = [
  ["PRJ-RU-A-001", "Russia Distributor - Product A - Distributor Development", "CUS-RU-01", "MKT-RU", "PRD-A", "Distributor Development", "Payment", "Active", "P0", 72, "Yellow", "Medium", "确认 Wi-Fi 频段并推动定金付款", "2026-07-16T18:00:00+08:00", "2026-07-16T09:00:00+08:00", 78000],
  ["PRJ-IL-A-002", "Israel Partner - Product A - Hebrew Launch", "CUS-IL-01", "MKT-IL", "PRD-A", "Product Launch", "Sample Testing", "Active", "P1", 78, "Green", "Low", "跟进希伯来语测试反馈", "2026-07-17T17:00:00+08:00", "2026-07-15T10:00:00+08:00", 38000],
  ["PRJ-SA-B-003", "Saudi Channel Group - Product B - Distributor Development", "CUS-SA-01", "MKT-SA", "PRD-B", "Distributor Development", "Sample Requested", "Blocked", "P1", 55, "Yellow", "Medium", "补齐样机收件信息", "2026-07-18T09:00:00+08:00", "2026-07-16T10:00:00+08:00", 64000],
  ["PRJ-BR-A-004", "Brazil Partner - Product A - Pop-up Campaign", "CUS-BR-01", "MKT-BR", "PRD-A", "Marketing Campaign", "Launch Preparation", "Active", "P1", 80, "Green", "Low", "确认快闪店时间表与物料", "2026-07-20T09:00:00+08:00", "2026-07-16T11:00:00+08:00", 52000],
  ["PRJ-MX-A-005", "Mexico Retail Partner - Product A - Low Sales Recovery", "CUS-MX-01", "MKT-MX", "PRD-A", "Existing Customer Growth", "Low Sales Recovery", "Blocked", "P0", 39, "Red", "High", "收集动销与广告投放数据", "2026-07-16T17:00:00+08:00", "2026-07-16T10:00:00+08:00", 23220],
  ["PRJ-AE-C-006", "UAE Premium Retail - Product C - Retail Channel", "CUS-AE-01", "MKT-AE", "PRD-C", "Retail Channel", "Quotation", "Dormant", "P2", 44, "Red", "High", "重新激活报价沟通", "2026-07-18T09:00:00+08:00", "2026-06-22T09:00:00+08:00", 12000]
];

const tasks = [
  ["TSK-001", "确认 Russia Distributor 的 Wi-Fi 频段", "PRJ-RU-A-001", "CUS-RU-01", null, null, "follow_up", "Action Required", "P0", "2026-07-16T18:00:00+08:00", "Risk Alert", "客户定金付款被技术确认事项阻塞。"],
  ["TSK-002", "跟进 Israel Partner 的希伯来语测试", "PRJ-IL-A-002", "CUS-IL-01", null, null, "follow_up", "Action Required", "P1", "2026-07-17T17:00:00+08:00", "Important", "客户预计本周完成测试反馈。"],
  ["TSK-003", "确认巴西快闪店计划", "PRJ-BR-A-004", "CUS-BR-01", null, null, "meeting_prepare", "Action Required", "P1", "2026-07-20T09:00:00+08:00", "Important", "活动执行需要明确时间、地点、SKU 和物料安排。"],
  ["TSK-004", "收集墨西哥动销与广告投放数据", "PRJ-MX-A-005", "CUS-MX-01", null, null, "low_sales_review", "Action Required", "P0", "2026-07-16T17:00:00+08:00", "Risk Alert", "广告投入没有明显转化为销量提升。"],
  ["TSK-005", "等待沙特客户补充样机收件信息", "PRJ-SA-B-003", "CUS-SA-01", null, null, "sample_follow_up", "Waiting Customer", "P1", "2026-07-18T09:00:00+08:00", "Important", "样机寄送缺少收件人和地址信息。"]
];

const risks = [
  ["RSK-001", "PRJ-MX-A-005", "Marketing Ineffective", "High", "客户反馈广告投入后销量没有明显增长。", "收集投放数据，并重建低动销改善方案。", "2026-07-16T17:00:00+08:00"],
  ["RSK-002", "PRJ-AE-C-006", "No Reply", "High", "报价阶段已有 25 天没有有效推进。", "发送重新激活消息，或判断是否暂停该项目。", "2026-07-18T09:00:00+08:00"],
  ["RSK-003", "PRJ-SA-B-003", "Stalled Project", "Medium", "客户已提出样机需求，但寄送信息尚未完整。", "补问收件人、地址和测试负责人。", "2026-07-18T09:00:00+08:00"]
];

const marketEvents = [
  ["MCE-001", "MKT-SA", "沙特零售节日营销准备窗口", "Holiday", "2026-08-30T09:00:00+08:00", "2026-07-16T09:00:00+08:00", "High", "确认营销计划、主推 SKU、物料截止时间和组合销售政策。"],
  ["MCE-002", "MKT-BR", "巴西快闪店筹备窗口", "Campaign", "2026-08-15T09:00:00+08:00", "2026-07-18T09:00:00+08:00", "High", "锁定城市、零售合作方、人员安排和演示物料。"],
  ["MCE-003", "MKT-MX", "墨西哥电商投放复盘节点", "E-commerce", "2026-07-30T09:00:00+08:00", "2026-07-17T09:00:00+08:00", "Medium", "对比广告投入、点击、转化和实际动销。"]
];

const knowledge = [
  ["KNO-001", "墨西哥低动销改善需要先拿到投放证据", "Lesson", "墨西哥动销偏弱时，先要求客户提供渠道、预算、素材、流量和转化数据，再讨论价格或渠道调整。", "PRJ-MX-A-005", "MKT-MX", "Active"],
  ["KNO-002", "巴西客户更依赖具体活动日历推进", "Customer", "当上市时间、主推 SKU、物料和门店执行被整理成一张计划表时，Brazil Partner 推进速度更快。", "PRJ-BR-A-004", "MKT-BR", "Active"],
  ["KNO-003", "沙特样机项目需要提前确认测试负责人", "Country", "沙特客户提出样机需求后，应先确认收件信息和测试负责人，再批准寄送。", "PRJ-SA-B-003", "MKT-SA", "Active"]
];

async function main() {
  for (const [id, name, chineseName, aliases, region, timezone, workingDays, weekendDays, priorityMarket] of countries) {
    await prisma.country.upsert({
      where: { id },
      update: { name, chineseName, aliases: toJson(aliases), region, timezone, workingDays: toJson(workingDays), weekendDays: toJson(weekendDays), priorityMarket },
      create: { id, name, chineseName, aliases: toJson(aliases), region, timezone, workingDays: toJson(workingDays), weekendDays: toJson(weekendDays), priorityMarket }
    });
  }

  for (const [id, name, category, aliases, certification, recommendedPriceRange] of products) {
    await prisma.product.upsert({
      where: { id },
      update: { name, category, aliases: toJson(aliases), certification: toJson(certification), recommendedPriceRange },
      create: { id, name, category, aliases: toJson(aliases), certification: toJson(certification), recommendedPriceRange }
    });
  }

  for (const [id, companyName, countryId, tier, businessType, channels, responseSpeed, investmentLevel, aliases] of customers) {
    await prisma.customer.upsert({
      where: { id },
      update: { companyName, countryId, tier, businessType: toJson(businessType), channels: toJson(channels), responseSpeed, investmentLevel, entityStatus: "confirmed", confidence: 1, aliases: toJson(aliases), missingFields: toJson([]), confirmedAt: date("2026-07-16T09:00:00+08:00") },
      create: { id, companyName, countryId, tier, businessType: toJson(businessType), channels: toJson(channels), responseSpeed, investmentLevel, entityStatus: "confirmed", confidence: 1, aliases: toJson(aliases), missingFields: toJson([]), confirmedAt: date("2026-07-16T09:00:00+08:00") }
    });
  }

  for (const [id, name, customerId, role, decisionRole, countryId] of contacts) {
    await prisma.contact.upsert({
      where: { id },
      update: { name, customerId, role, decisionRole, countryId, entityStatus: "confirmed", confidence: 1, aliases: toJson([name]), missingFields: toJson([]), confirmedAt: date("2026-07-16T09:00:00+08:00") },
      create: { id, name, customerId, role, decisionRole, countryId, entityStatus: "confirmed", confidence: 1, aliases: toJson([name]), missingFields: toJson([]), confirmedAt: date("2026-07-16T09:00:00+08:00") }
    });
  }

  for (const [id, customerId, productId, quantity, updatedAt] of inventory) {
    await prisma.inventory.upsert({
      where: { id },
      update: { customerId, productId, quantity, updatedAt: date(updatedAt) },
      create: { id, customerId, productId, quantity, updatedAt: date(updatedAt) }
    });
  }

  for (const [id, customerId, productId, orderDate, quantity, unitPrice, currency, totalAmount, channel, paymentStatus, fulfillmentStatus, paymentDate] of orders) {
    await prisma.orderRecord.upsert({
      where: { id },
      update: { customerId, productId, orderDate: date(orderDate), quantity, unitPrice, currency, totalAmount, channel, paymentStatus, fulfillmentStatus, paymentDate: paymentDate ? date(paymentDate) : null, missingFields: toJson([]) },
      create: { id, customerId, productId, orderDate: date(orderDate), quantity, unitPrice, currency, totalAmount, channel, paymentStatus, fulfillmentStatus, paymentDate: paymentDate ? date(paymentDate) : null, missingFields: toJson([]) }
    });
  }

  for (const [id, name, customerId, countryId, productId, projectType, currentStage, stageStatus, priority, healthScore, healthLevel, riskLevel, nextAction, nextActionDue, lastActivityAt, expectedValue] of projects) {
    await prisma.project.upsert({
      where: { id },
      update: { name, customerId, countryId, productId, projectType, currentStage, stageStatus, priority, healthScore, healthLevel, riskLevel, nextAction, nextActionDue: date(nextActionDue), lastActivityAt: date(lastActivityAt), expectedValue, entityStatus: "confirmed", confidence: 1, aliases: toJson([name]), missingFields: toJson([]), confirmedAt: date("2026-07-16T09:00:00+08:00") },
      create: { id, name, customerId, countryId, productId, projectType, currentStage, stageStatus, priority, healthScore, healthLevel, riskLevel, nextAction, nextActionDue: date(nextActionDue), lastActivityAt: date(lastActivityAt), expectedValue, entityStatus: "confirmed", confidence: 1, aliases: toJson([name]), missingFields: toJson([]), confirmedAt: date("2026-07-16T09:00:00+08:00") }
    });
  }

  for (const [id, name, relatedProjectId, relatedCustomerId, relatedOrderId, relatedMeetingId, taskType, status, priority, dueAt, reminderLevel, reminderReason] of tasks) {
    await prisma.task.upsert({
      where: { id },
      update: { name, relatedProjectId, relatedCustomerId, relatedOrderId, relatedMeetingId, taskType, status, priority, dueAt: date(dueAt), suggestedDueAt: date(dueAt), reminderLevel, reminderReason, timezone: "Asia/Shanghai", history: toJson([]) },
      create: { id, name, relatedProjectId, relatedCustomerId, relatedOrderId, relatedMeetingId, taskType, status, priority, dueAt: date(dueAt), suggestedDueAt: date(dueAt), reminderLevel, reminderReason, timezone: "Asia/Shanghai", history: toJson([]) }
    });
  }

  for (const [id, projectId, type, level, reason, recommendedAction, dueDate] of risks) {
    await prisma.riskEvent.upsert({ where: { id }, update: { projectId, type, level, reason, recommendedAction, dueDate: date(dueDate) }, create: { id, projectId, type, level, reason, recommendedAction, dueDate: date(dueDate) } });
  }

  for (const [id, countryId, name, eventType, eventDate, prepStartDate, importance, suggestedAction] of marketEvents) {
    await prisma.marketEvent.upsert({ where: { id }, update: { countryId, name, eventType, eventDate: date(eventDate), prepStartDate: date(prepStartDate), importance, suggestedAction }, create: { id, countryId, name, eventType, eventDate: date(eventDate), prepStartDate: date(prepStartDate), importance, suggestedAction } });
  }

  for (const [id, title, type, summary, relatedProjectId, relatedCountryId, status] of knowledge) {
    await prisma.knowledgeItem.upsert({ where: { id }, update: { title, type, summary, relatedProjectId, relatedCountryId, status }, create: { id, title, type, summary, relatedProjectId, relatedCountryId, status } });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
