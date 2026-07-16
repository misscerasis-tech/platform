# Phase 0 总体架构建议

## 1. 产品定位

这个系统的 V1 不应该做成传统 CRM。传统 CRM 重点是记录客户状态，本系统的重点是把海外 BD 的日常判断变成可执行的操作系统。

核心问题不是“客户是谁”，而是：

- 我现在应该做什么。
- 为什么现在要做。
- 最晚什么时候做。
- 如果不做会有什么风险。
- 做完以后自动触发什么。
- 哪些市场、客户、产品或项目正在异常。

## 2. V1 技术架构建议

V1 建议采用“飞书多维表格 + 飞书机器人 + OpenAI API + 轻量服务层 + 简单 Dashboard”的架构。

```mermaid
flowchart LR
    A["自然语言输入"] --> B["飞书机器人或 Web 快速输入"]
    B --> C["AI 解析服务"]
    C --> D["实体匹配与置信度判断"]
    D --> E["规则引擎"]
    E --> F["飞书多维表格"]
    F --> G["任务与提醒"]
    F --> H["今日 AI Briefing"]
    F --> I["Dashboard"]
    E --> J["风险与异常中心"]
    K["手动维护市场经验"] --> F
    L["外部节日与事件数据"] --> E
```

### 2.1 组件职责

| 组件 | V1 职责 | 说明 |
|---|---|---|
| 飞书多维表格 | 主数据库 | 存 Project、Customer、Task、Activity、Rule、Knowledge 等 |
| 飞书机器人 | 输入与提醒入口 | 支持自然语言记录、每日 Briefing、任务提醒 |
| OpenAI API | 解析与判断 | 抽取实体、判断阶段、生成任务、写 Briefing 草稿 |
| 规则引擎 | 可控自动化 | 把“样机发出后 7 天确认签收”等变成稳定规则 |
| Scheduler | 时间触发器 | 每日、每周、每月、相对日期、重复提醒 |
| Dashboard | 运营工作台 | 今日任务、风险、等待事项、市场节点、Pipeline 概览 |
| 知识层 | 经验沉淀 | 保留原始记录，同时生成客户、国家、产品经验总结 |

### 2.2 为什么 V1 先用飞书

- 多维表格可以快速搭出关系型业务库，适合验证真实使用频率。
- 飞书机器人适合作为每日提醒、自然语言输入和内部协同入口。
- 表格可视化与权限能力足够支撑单用户到小团队的过渡。
- 后续可以逐步迁移到独立数据库和 Web App，不影响前期业务规则沉淀。

### 2.3 外部依据

设计时参考了飞书开放平台的多维表格与机器人能力。飞书开放平台提供多维表格 Base API，以及字段、记录创建、更新、查询等接口；自定义机器人也支持通过 Webhook 推送消息。正式开发前仍需要以你当前飞书租户的权限和版本为准。

参考链接：

- Feishu Bitable API overview: https://open.feishu.cn/document/server-docs/docs/bitable-v1/bitable-overview
- Field edit development guide: https://open.feishu.cn/document/server-docs/docs/bitable-v1/app-table-field/guide
- Create records API: https://open.feishu.cn/document/server-docs/docs/bitable-v1/app-table-record/create?lang=zh-CN
- Bot overview: https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/bot-v3/bot-overview

## 3. 核心业务对象

V1 的核心对象是 Project，而不是 Customer。

原因：

- 同一客户可以在不同国家有不同项目。
- 同一客户可以同时推进多个产品线。
- 样机、报价、认证、合同、付款可以并行推进。
- 老客户经营、营销活动、渠道拓展都可以被抽象为项目。

建议对象层级：

```mermaid
flowchart TD
    Market["Country / Market"] --> Customer
    Customer --> Contact
    Customer --> Project
    Product --> Project
    Project --> Activity["Activity / Raw Note"]
    Project --> Task
    Project --> Reminder
    Project --> Risk
    Project --> Knowledge
    Market --> MarketCalendar["Market Calendar"]
    Market --> ChannelMap["Channel Map"]
```

## 4. V1 产品模块边界

### Phase 1 必须实现

- Project 数据库。
- Customer、Contact、Product 基础库。
- Task 系统。
- Activity 原始记录库。
- AI 自然语言输入。
- 自动任务生成。
- Reminder。
- 今日 AI Briefing。
- Knowledge 自动沉淀。

### Phase 1 可以先轻量实现

- Risk Center：先用规则和人工标记，不做复杂预测。
- Sales Calendar：先维护关键市场节点和提醒，不接复杂外部日历。
- Market Intelligence：先做“手动经验 + 固定节日 + 可更新事件”的结构。

### Phase 2 再扩展

- 浏览器插件。
- 邮件插件。
- 客户外部表单。
- Pipeline Kanban。
- 客户评分。
- 动销与库存异常分析。
- 渠道地图。

### Phase 3 独立 Web App

- 独立数据库。
- 角色权限。
- Agent Orchestration。
- 多数据源接入。
- 更完整的 BI 与预测。

## 5. 信息流

```mermaid
sequenceDiagram
    participant U as BD Manager
    participant Bot as 飞书机器人 / 快速输入
    participant AI as AI 解析服务
    participant Rules as 规则引擎
    participant Base as 飞书多维表格
    participant Notify as 提醒与 Briefing

    U->>Bot: 输入自然语言记录
    Bot->>AI: 发送原文、时间、来源
    AI->>Base: 读取候选客户、项目、产品、规则
    AI->>AI: 抽取实体、事件、阶段、风险、缺失信息
    AI->>Rules: 提交结构化事件
    Rules->>Rules: 匹配 SOP 与提醒规则
    Rules->>Base: 写入 Activity、Task、Reminder、Knowledge
    Rules->>Notify: 生成确认卡片或提醒
    Notify->>U: 告诉用户下一步、原因、截止时间
```

## 6. AI 与规则的分工

| 能力 | AI 负责 | 规则引擎负责 |
|---|---|---|
| 理解自然语言 | 是 | 否 |
| 判断事件类型 | 是 | 辅助校验 |
| 匹配客户和项目 | 是，带置信度 | 提供候选集和唯一性约束 |
| 阶段推进建议 | 是 | 根据 SOP 校验是否允许推进 |
| 计算提醒日期 | 辅助解释 | 是，必须可复现 |
| 生成任务 | 生成建议 | 最终创建并去重 |
| 风险判断 | 发现信号 | 计算阈值、升级等级 |
| 人工覆盖 | 提出选项 | 保存覆盖记录 |

原则：AI 可以建议，规则负责落库和可追踪动作。所有重要结论必须保留来源和置信度。

## 7. 开发阶段拆解

### Phase 0：需求架构确认

交付物：

- 数据库设计。
- 规则引擎设计。
- Dashboard 原型。
- AI 输入解析流程。
- 需要确认的信息清单。

### Phase 1A：飞书基础库

目标：

- 建立飞书多维表格。
- 建立核心表、字段、视图。
- 建立测试数据。
- 建立 README 和版本记录。

验收：

- 可以手动创建 Project、Task、Activity。
- 可以按国家、客户、产品、阶段筛选。
- 可以看到今日任务、逾期任务、等待客户、风险项目。

### Phase 1B：AI 快速输入

目标：

- 飞书机器人或 Web 输入框接收自然语言。
- AI 解析并给出结构化结果。
- 不确定时进入待确认队列。
- 确认后写入 Activity、Task、Reminder。

验收：

- 输入一句客户反馈，可以自动识别客户、项目、阶段、事件、下一步、提醒。
- 低置信度结果不会覆盖已有关键字段。

### Phase 1C：每日 Briefing 与提醒

目标：

- 每天生成今日优先级。
- 风险与等待事项自动进入 Briefing。
- 提醒支持自然日、工作日、固定日期和重复规则。

验收：

- 每天早上自动收到今日重点。
- 逾期、未回复、风险项目自动升级。

### Phase 1D：知识沉淀

目标：

- 原始记录保留。
- AI 自动生成客户、国家、项目、产品维度的经验摘要。
- 支持语义搜索的准备结构。

验收：

- 搜索一个国家或客户，可以返回历史记录、关键经验、待办、风险和模板。

## 8. 关键设计原则

- Project 是核心业务对象。
- Activity 保存原文，Structured Event 保存 AI 解析结果。
- 所有 AI 判断都必须有置信度。
- 重要字段低置信度时只给建议，不自动覆盖。
- 任务和提醒必须可追踪来源。
- 规则引擎需要可配置，不写死在 prompt 里。
- 数据结构提前为团队版预留 User、Role、Permission，但 V1 只启用单用户。
- 美观但高密度，首页必须优先回答“今天做什么”。

