# 首页 Dashboard 原型

## 1. 设计目标

首页不是数据看板，而是每日工作台。打开系统的第一眼，应回答：

- 今天必须做什么。
- 哪些客户在等我。
- 哪些客户我在等他们。
- 哪些项目已经有风险。
- 哪些市场节点需要提前准备。
- 有哪些信息缺口会阻碍推进。

## 2. 首页信息架构

```mermaid
flowchart TD
    A["顶部：全局搜索 + AI 快速记录"] --> B["今日 AI Briefing"]
    B --> C["Must Do"]
    B --> D["Waiting"]
    B --> E["Risks"]
    B --> F["Market Reminders"]
    C --> G["任务列表"]
    D --> H["等待客户 / 等内部"]
    E --> I["风险中心"]
    F --> J["销售日历"]
    K["右侧上下文"] --> L["优先客户"]
    K --> M["本周 Pipeline 变化"]
    K --> N["缺失信息"]
```

## 3. 桌面端布局草图

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Overseas BD OS            Search customer / country / project     Today      │
├──────────────────────────────────────────────────────────────────────────────┤
│ AI Quick Record                                                              │
│ [ Paste customer update or type one sentence...                         ]   │
│                                                        [Parse] [Save Note]   │
├───────────────────────────────────────────────┬──────────────────────────────┤
│ Today AI Briefing                              │ Week Pulse                   │
│                                               │                              │
│ Must Do                                       │ Active Projects      42      │
│ 1. Russia Distributor                         │ High Risk             5      │
│    Confirm Wi-Fi bands                        │ Due Today             8      │
│    Reason: deposit is blocked                 │ Waiting Customer     14      │
│    Due: today                                 │                              │
│                                               │ Pipeline Change              │
│ 2. Israel Partner                             │ Lead        +3               │
│    Check Hebrew test status                   │ Sample      +2               │
│                                               │ Contract    -1               │
├───────────────────────────────────────────────┼──────────────────────────────┤
│ Priority Tasks                                │ Risk Center                  │
│ [P0] Confirm Wi-Fi bands      Russia          │ Mexico: sales did not grow    │
│ [P1] Follow contract review   Saudi           │ Brazil: certification stalled │
│ [P1] Ask sales forecast       Brazil          │ UAE: no reply for 21 days     │
│                                               │                              │
├───────────────────────────────────────────────┼──────────────────────────────┤
│ Waiting                                       │ Market Reminders             │
│ Waiting Customer                              │ Saudi: holiday prep in 45d    │
│ - Brazil: marketing plan                      │ Brazil: pop-up planning       │
│ - Mexico: sell-through data                   │ Mexico: retail campaign       │
│                                               │                              │
│ Waiting Internal                              │ Data Gaps                     │
│ - Confirm certification requirement           │ 7 projects missing contacts   │
│ - Check payment status                        │ 5 customers missing inventory │
└───────────────────────────────────────────────┴──────────────────────────────┘
```

## 4. 移动端布局

移动端不展示完整表格，采用卡片堆叠：

1. AI Quick Record。
2. Must Do。
3. Risks。
4. Waiting。
5. Market Reminders。
6. Search。

每张卡最多展示 3 条，点击进入完整列表。

## 5. 首页组件说明

### 5.1 AI Quick Record

位置：页面第一屏顶部。

目的：降低录入成本。

交互：

- 输入一句自然语言。
- 点击 Parse。
- 系统弹出结构化预览。
- 高置信度字段自动填充。
- 低置信度字段要求选择或补充。
- 用户确认后写入 Activity、Task、Reminder。

状态：

- Empty：提示输入客户反馈。
- Parsing：显示解析中。
- Needs Confirmation：展示候选客户、项目、产品。
- Ready to Apply：展示将创建的任务和提醒。
- Saved：展示已写入内容和下一步。

### 5.2 Today AI Briefing

内容结构：

- Must Do：今天必须执行。
- Recommended：建议推进。
- Risks：异常和风险。
- Market Reminder：节日、展会、营销节点。
- Missing Info：缺失信息。

每条 Briefing 的标准格式：

```text
Project: Russia Distributor - Product A
Action: Confirm Wi-Fi bands.
Reason: Customer is ready to pay 50% deposit but is blocked by technical confirmation.
Due: Today 18:00.
After Done: Send confirmation to customer and check payment in 3 business days.
```

### 5.3 Priority Tasks

排序逻辑：

1. P0 今天到期。
2. Risk Alert。
3. 逾期。
4. P1 本周到期。
5. 高价值客户。

每行字段：

- Priority。
- Task Name。
- Project。
- Country。
- Due。
- Status。
- Source。

### 5.4 Risk Center

风险类型：

- Stalled Project。
- No Reply。
- Inventory Risk。
- Sell-through Drop。
- Price Risk。
- Marketing Not Prepared。
- Channel Conflict。
- Missing Decision Maker。

展示方式：

- 红色：Critical 或 High。
- 黄色：Medium。
- 灰色：Low。

每条风险必须显示：

- 风险是什么。
- 为什么触发。
- 建议动作。
- 最晚处理时间。

### 5.5 Waiting

分为三类：

- Waiting Customer。
- Waiting Internal。
- Scheduled。

目的：避免“我以为这件事还在推进，其实没人动”。

每条展示：

- 当前等谁。
- 已等待多久。
- 原承诺时间。
- 是否需要升级。

### 5.6 Market Reminders

展示未来 60 天内与项目相关的市场节点：

- 国家节日。
- 电商促销。
- 展会。
- 体育赛事。
- 产品上市节点。
- 客户活动。

每条展示：

- 国家。
- 事件。
- 剩余天数。
- 是否已有客户计划。
- 建议动作。

## 6. 关键页面导航

V1 导航建议：

- Today。
- Projects。
- Customers。
- Tasks。
- Market Calendar。
- Knowledge。
- Risks。

V1 不建议把首页做成复杂 CRM 左侧几十个模块。先保持 7 个核心入口。

## 7. 客户详情页原型

```text
Customer: Brazil Partner
Country: Brazil
Tier: A
Health: Yellow

Overview
- Business type: Distributor + Retail
- Main channels: Online, Offline Retail, Pop-up
- Existing brands: ...
- Decision makers: ...

Projects
- Product A Distributor Development    Stage: Contract Review
- Product B Growth                     Stage: Monthly Operation

Timeline
- 2026-07-16 Customer plans pop-up next month
- 2026-07-12 Contract received
- 2026-07-01 Requested certification documents

Tasks
- Confirm pop-up plan details
- Follow contract review
- Ask sales forecast

Knowledge
- Brazil market needs early certification confirmation.
- Customer prefers detailed campaign calendar before committing.
```

## 8. 国家市场页原型

```text
Market: Saudi Arabia

Top Projects
- Saudi Distributor - Product A
- Riyadh Retail Channel - Product B

Upcoming Events
- Holiday campaign preparation window
- E-commerce campaign
- Trade show

Market Notes
- Business etiquette
- Common objections
- Certification notes
- Small talk topics

Channel Map
- Major distributors
- Retailers
- E-commerce platforms
- Uncovered channels

Risks
- 2 projects missing marketing plan
- 1 project stalled in sample testing
```

## 9. 视觉方向

### 方向 A：极简浅色 SaaS

特点：

- 白底、浅灰分区、细边框。
- 信息密度高，类似 Stripe Dashboard 的清晰层级。
- 适合长期办公，不疲劳。
- 风险用克制的红、橙，不大面积铺色。

适合 V1，建议默认采用。

### 方向 B：深色高端科技

特点：

- 深色背景、低饱和蓝灰、荧光强调色。
- 适合展示 AI 与全球市场地图。
- 视觉高级，但长时间处理表格和文字会更累。

适合未来管理驾驶舱，不建议 V1 默认。

### 方向 C：Linear / 现代数据平台风格

特点：

- 左侧简洁导航。
- 主内容区高密度列表。
- 状态、标签、风险用非常清晰的色彩编码。
- 动效克制，操作路径短。

适合本系统。可以和方向 A 合并：浅色为主，组件逻辑参考 Linear。

## 10. V1 推荐视觉决策

建议采用：

- 基础风格：方向 A 极简浅色 SaaS。
- 信息架构：方向 C Linear 式高密度任务流。
- 品牌感：国际化、专业、克制。
- 页面结构：左侧窄导航 + 顶部 AI 输入 + 双栏工作台。

不建议：

- 大面积营销式 Hero。
- 传统 CRM 的复杂菜单。
- 过多卡片堆叠。
- 需要大量滚动才能看到今日任务。
- 仅用表格承载所有信息。

