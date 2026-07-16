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
      nextAction: "Confirm Wi-Fi bands so deposit can move",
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
      nextAction: "Check Hebrew test status",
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
      nextAction: "Confirm sample receiver and testing plan",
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
      nextAction: "Collect pop-up plan details",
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
      nextAction: "Review ad spend and sell-through gap",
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
      nextAction: "Restart quotation discussion",
      nextActionDue: iso(1),
      lastActivityAt: iso(-25, 9),
      expectedValue: 45000
    }
  ],
  tasks: [
    {
      id: "TSK-001",
      name: "Confirm Wi-Fi bands for Russia Distributor",
      projectId: "PRJ-RU-A-001",
      type: "Check",
      status: "Action Required",
      priority: "P0",
      dueDate: iso(0, 18),
      deadlineType: "Hard Deadline",
      reminderLevel: "Risk Alert",
      reason: "Deposit is blocked by technical confirmation."
    },
    {
      id: "TSK-002",
      name: "Check Hebrew test status",
      projectId: "PRJ-IL-A-002",
      type: "Follow Up",
      status: "Action Required",
      priority: "P1",
      dueDate: iso(1),
      deadlineType: "Recommended Follow-up",
      reminderLevel: "Important",
      reason: "Sample testing feedback is expected this week."
    },
    {
      id: "TSK-003",
      name: "Ask Brazil Partner for pop-up plan details",
      projectId: "PRJ-BR-A-004",
      type: "Ask",
      status: "Action Required",
      priority: "P1",
      dueDate: iso(2),
      deadlineType: "Recommended Follow-up",
      reminderLevel: "Important",
      reason: "Campaign execution needs date, location, SKU and material plan."
    },
    {
      id: "TSK-004",
      name: "Collect Mexico sell-through and ad metrics",
      projectId: "PRJ-MX-A-005",
      type: "Review",
      status: "Action Required",
      priority: "P0",
      dueDate: iso(0, 17),
      deadlineType: "Hard Deadline",
      reminderLevel: "Risk Alert",
      reason: "Ad spend did not translate into sales lift."
    },
    {
      id: "TSK-005",
      name: "Wait for Saudi receiver details",
      projectId: "PRJ-SA-B-003",
      type: "Follow Up",
      status: "Waiting Customer",
      priority: "P1",
      dueDate: iso(1),
      deadlineType: "Recommended Follow-up",
      reminderLevel: "Important",
      reason: "Sample sending is blocked by missing receiver details."
    }
  ],
  risks: [
    {
      id: "RSK-001",
      projectId: "PRJ-MX-A-005",
      type: "Marketing Ineffective",
      level: "High",
      reason: "Customer reported no obvious sales growth after ad investment.",
      recommendedAction: "Collect campaign data and rebuild the recovery plan.",
      dueDate: iso(0, 17)
    },
    {
      id: "RSK-002",
      projectId: "PRJ-AE-C-006",
      type: "No Reply",
      level: "High",
      reason: "No meaningful activity for 25 days in quotation stage.",
      recommendedAction: "Send a reactivation message or decide whether to pause.",
      dueDate: iso(1)
    },
    {
      id: "RSK-003",
      projectId: "PRJ-SA-B-003",
      type: "Stalled Project",
      level: "Medium",
      reason: "Sample request exists but shipment details are not complete.",
      recommendedAction: "Ask for receiver, address and testing owner.",
      dueDate: iso(1)
    }
  ],
  marketEvents: [
    {
      id: "MCE-001",
      countryId: "MKT-SA",
      name: "Saudi retail holiday campaign window",
      eventType: "Holiday",
      eventDate: iso(45),
      prepStartDate: iso(0),
      importance: "High",
      suggestedAction: "Confirm campaign plan, hero SKU, material deadline and bundle policy."
    },
    {
      id: "MCE-002",
      countryId: "MKT-BR",
      name: "Brazil pop-up planning window",
      eventType: "Campaign",
      eventDate: iso(30),
      prepStartDate: iso(2),
      importance: "High",
      suggestedAction: "Lock city, retail partner, staffing and demo material."
    },
    {
      id: "MCE-003",
      countryId: "MKT-MX",
      name: "Mexico e-commerce review checkpoint",
      eventType: "E-commerce",
      eventDate: iso(14),
      prepStartDate: iso(1),
      importance: "Medium",
      suggestedAction: "Compare ad spend, click data, conversion and sell-through."
    }
  ],
  knowledge: [
    {
      id: "KNO-001",
      title: "Mexico sales recovery needs campaign evidence",
      type: "Lesson",
      summary: "When Mexico sell-through is weak, ask for channel, budget, creatives, traffic and conversion before changing pricing.",
      relatedProjectId: "PRJ-MX-A-005",
      relatedCountryId: "MKT-MX",
      status: "Active"
    },
    {
      id: "KNO-002",
      title: "Brazil partner prefers concrete campaign calendars",
      type: "Customer",
      summary: "Brazil Partner moves faster when launch timing, SKU focus, materials and store execution are listed in one plan.",
      relatedProjectId: "PRJ-BR-A-004",
      relatedCountryId: "MKT-BR",
      status: "Active"
    },
    {
      id: "KNO-003",
      title: "Saudi sample projects need testing owner early",
      type: "Country",
      summary: "For Saudi sample requests, collect receiver details and testing owner before approving shipment.",
      relatedProjectId: "PRJ-SA-B-003",
      relatedCountryId: "MKT-SA",
      status: "Active"
    }
  ]
};

