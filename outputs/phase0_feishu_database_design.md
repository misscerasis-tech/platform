# 飞书 V1 数据库设计

## 1. 设计原则

- 以 Project 为核心，Customer、Product、Country 都围绕 Project 发生关系。
- 原始信息和 AI 结构化信息分层保存。
- 任务、提醒、风险都必须能追溯到触发来源。
- V1 单用户使用，但字段层面预留 Owner、Role、Permission。
- 表结构优先适配飞书多维表格，后续可以迁移到独立数据库。

## 2. 字段类型约定

| 类型 | 用途 |
|---|---|
| 文本 | 名称、备注、原文、AI 解释 |
| 长文本 | 客户反馈、会议记录、知识摘要 |
| 单选 | 阶段、状态、等级、类型 |
| 多选 | 国家标签、渠道标签、风险标签 |
| 数字 | 数量、金额、评分、天数 |
| 日期时间 | 创建时间、承诺日期、截止时间、提醒时间 |
| 关联记录 | Project 关联 Customer、Task 关联 Project |
| 查找引用 | 从关联表带出国家、产品、负责人等 |
| 公式 | 逾期天数、库存周转、健康度简算 |
| 附件 | 合同、报价单、销售资料、截图 |
| URL | 网站、LinkedIn、文档链接 |
| 人员 | Owner、协同人，V1 可默认只有你 |
| 复选框 | 是否启用、是否人工确认、是否客户可见 |

## 3. V1 表清单

### 3.1 必建表

| 表名 | 目的 | V1 优先级 |
|---|---|---|
| Projects | 核心项目表 | P0 |
| Customers | 客户主数据 | P0 |
| Contacts | 联系人 | P0 |
| Products | 产品库 | P0 |
| Activities | 原始业务记录 | P0 |
| AI Parse Results | AI 解析结果 | P0 |
| Tasks | 执行动作 | P0 |
| Reminders | 提醒实例 | P0 |
| Rules | 自动化规则 | P0 |
| Countries | 国家与市场基础数据 | P0 |
| Knowledge Items | 知识沉淀 | P0 |

### 3.2 V1 预留或轻量表

| 表名 | 目的 | V1 优先级 |
|---|---|---|
| Market Calendar | 节日、展会、营销节点 | P1 |
| Sales Metrics | 月度进货、动销、库存 | P1 |
| Channel Map | 渠道资源与覆盖 | P1 |
| Customer Forms | 客户外部填写表单 | P2 |
| Materials | 邮件、话术、报价、合同资料 | P1 |
| Risk Events | 风险与异常事件 | P1 |
| Users | 未来团队用户 | P2 |
| Roles | 未来权限角色 | P2 |

## 4. 核心表设计

### 4.1 Projects

核心项目表。所有业务推进、任务、提醒、风险、知识都应关联到 Project。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Project ID | 自动编号或文本 | 是 | 稳定唯一编号，例如 PRJ-2026-0001 |
| Project Name | 文本 | 是 | 建议格式：Country - Customer - Product - Purpose |
| Customer | 关联 Customers | 是 | 一个项目对应一个主客户 |
| Country | 关联 Countries | 是 | 客户项目所在市场 |
| Product | 关联 Products | 否 | 多产品时可用多选或拆多个 Project |
| Project Type | 单选 | 是 | Distributor Development、Existing Customer Growth 等 |
| Current Stage | 单选 | 是 | Lead、Qualified、Sample、Quotation 等 |
| Stage Status | 单选 | 是 | Active、Paused、Blocked、Won、Lost、Dormant |
| Priority | 单选 | 是 | P0、P1、P2、P3 |
| Owner | 人员 | 是 | V1 默认你自己 |
| Health Score | 数字 | 否 | 0 到 100 |
| Health Level | 单选 | 否 | Green、Yellow、Red |
| Risk Level | 单选 | 是 | None、Low、Medium、High、Critical |
| Next Action | 文本 | 否 | 当前最重要下一步 |
| Next Action Due | 日期时间 | 否 | 下一步建议完成时间 |
| Last Activity At | 日期时间 | 否 | 最近业务记录时间 |
| Last Customer Reply At | 日期时间 | 否 | 最近客户回复 |
| Expected Value | 数字 | 否 | 预计金额或战略价值 |
| Probability | 数字 | 否 | 成功概率 0 到 100 |
| Source | 单选 | 否 | LinkedIn、展会、Referral、Inbound 等 |
| Key Decision Maker | 关联 Contacts | 否 | 主决策人 |
| Open Blocking Issues | 长文本 | 否 | 阻塞事项摘要 |
| AI Summary | 长文本 | 否 | 当前项目摘要 |
| Manual Notes | 长文本 | 否 | 人工备注 |
| Created Time | 创建时间 | 是 | 自动 |
| Updated Time | 修改时间 | 是 | 自动 |

Project Type 建议枚举：

- Distributor Development
- Exclusive Distributor
- Retail Channel
- B2B Project
- Education Project
- Healthcare Project
- Marketing Campaign
- Existing Customer Growth
- Certification Project
- Product Launch

Current Stage 建议枚举：

- Lead
- Contacted
- Replied
- Qualified
- Product Intro
- Business Meeting
- Sample Requested
- Sample Sent
- Sample Testing
- Quotation
- Market Research
- Certification
- Negotiation
- Contract Review
- Contract Signed
- Payment
- Shipment
- Launch Preparation
- First Sales
- Monthly Operation
- Reorder
- Low Sales Recovery
- Renewal
- Paused
- Terminated

### 4.2 Customers

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Customer ID | 自动编号或文本 | 是 | CUS-2026-0001 |
| Company Name | 文本 | 是 | 公司名称 |
| Country | 关联 Countries | 是 | 主市场 |
| Website | URL | 否 | 官网 |
| LinkedIn | URL | 否 | 公司主页或联系人 |
| Business Type | 多选 | 否 | Distributor、Retailer、E-commerce、Operator 等 |
| Channel Capability | 多选 | 否 | Online、Offline、APR、Education、Gift 等 |
| Existing Brands | 多选或长文本 | 否 | 已代理品牌 |
| Company Size | 单选 | 否 | Small、Medium、Large、Enterprise |
| Customer Score | 数字 | 否 | 0 到 100 |
| Customer Tier | 单选 | 否 | A、B、C、Watch |
| Response Speed | 单选 | 否 | Fast、Normal、Slow、Unstable |
| Investment Level | 单选 | 否 | High、Medium、Low、Unknown |
| Decision Quality | 单选 | 否 | Clear、Multiple、Unknown、Weak |
| Contacts | 反向关联 Contacts | 否 | 所有联系人 |
| Projects | 反向关联 Projects | 否 | 所有项目 |
| Internal Notes | 长文本 | 否 | 内部备注，不对客户可见 |
| AI Profile | 长文本 | 否 | 自动画像 |
| Created Time | 创建时间 | 是 | 自动 |

### 4.3 Contacts

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Contact ID | 自动编号或文本 | 是 | CON-2026-0001 |
| Name | 文本 | 是 | 联系人姓名 |
| Company | 关联 Customers | 是 | 所属客户 |
| Country | 关联 Countries | 否 | 可从客户带出 |
| Position | 文本 | 否 | 职位 |
| Decision Role | 单选 | 否 | Decision Maker、Influencer、User、Finance、Legal、Marketing |
| Communication Channel | 多选 | 否 | WhatsApp、Email、WeChat、Feishu、LinkedIn、Meeting |
| Language Preference | 单选 | 否 | English、Chinese、Spanish、Portuguese、Arabic、Hebrew 等 |
| Relationship Level | 单选 | 否 | Cold、Warm、Trusted、Champion、Risk |
| Response Speed | 单选 | 否 | Same Day、1-3 Days、Slow、Unstable |
| Communication Style | 长文本 | 否 | 偏好、语气、注意事项 |
| Timezone | 文本 | 否 | IANA 时区，例如 Asia/Riyadh |
| Notes | 长文本 | 否 | 备注 |

### 4.4 Products

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Product ID | 自动编号或文本 | 是 | PRD-0001 |
| Product Name | 文本 | 是 | 产品名称 |
| Category | 单选 | 是 | 产品大类 |
| Price | 数字 | 否 | 标准价格 |
| Currency | 单选 | 否 | USD、EUR、CNY 等 |
| MOQ | 数字 | 否 | 起订量 |
| Certification | 多选 | 否 | CE、FCC、SASO、ANATEL 等 |
| Market Position | 单选 | 否 | Premium、Mass、Entry、Professional |
| Sales Material | 附件或 URL | 否 | 资料链接 |
| FAQ | 长文本 | 否 | 常见问题 |
| Common Objection | 长文本 | 否 | 常见异议 |
| Recommended Price Range | 文本 | 否 | 建议终端售价区间 |

### 4.5 Activities

保存原始业务信息。任何 AI 解析都不能替代原始记录。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Activity ID | 自动编号或文本 | 是 | ACT-2026-0001 |
| Raw Text | 长文本 | 是 | 用户输入或复制的客户原话 |
| Source Channel | 单选 | 是 | Manual、Email、WhatsApp、WeChat、Feishu、LinkedIn、Meeting |
| Source URL | URL | 否 | 邮件、文档或聊天链接 |
| Source Screenshot | 附件 | 否 | 截图 |
| Activity Time | 日期时间 | 是 | 反馈发生时间 |
| Captured Time | 创建时间 | 是 | 录入时间 |
| Customer | 关联 Customers | 否 | AI 或人工匹配 |
| Project | 关联 Projects | 否 | AI 或人工匹配 |
| Contact | 关联 Contacts | 否 | AI 或人工匹配 |
| Product | 关联 Products | 否 | AI 或人工匹配 |
| Event Type | 单选 | 否 | Sample、Quotation、Contract、Payment、Sales Data 等 |
| Sentiment | 单选 | 否 | Positive、Neutral、Negative、Concern |
| AI Confidence | 数字 | 否 | 0 到 1 |
| Needs Confirmation | 复选框 | 是 | 低置信度时勾选 |
| Confirmation Status | 单选 | 是 | Pending、Confirmed、Rejected、Edited |
| Created Tasks | 关联 Tasks | 否 | 由该记录触发的任务 |

### 4.6 AI Parse Results

保存 AI 对某条 Activity 的结构化解析。这样可以重新解析、比较版本和回滚。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Parse ID | 自动编号或文本 | 是 | PAR-2026-0001 |
| Activity | 关联 Activities | 是 | 来源原文 |
| Parser Version | 文本 | 是 | prompt 或模型版本 |
| Parsed Customer | 关联 Customers | 否 | 解析结果 |
| Parsed Project | 关联 Projects | 否 | 解析结果 |
| Parsed Product | 关联 Products | 否 | 解析结果 |
| Event Type | 单选 | 否 | 标准事件类型 |
| Business Stage | 单选 | 否 | 建议阶段 |
| Customer Commitment | 文本 | 否 | 客户承诺 |
| Commitment Date | 日期时间 | 否 | 客户承诺日期 |
| Next Action | 文本 | 否 | 我方下一步 |
| Recommended Follow Up | 日期时间 | 否 | 建议跟进时间 |
| Risk Signals | 多选 | 否 | 风险信号 |
| Missing Info | 多选或长文本 | 否 | 需要补充的信息 |
| Confidence Summary | 长文本 | 否 | AI 解释 |
| Structured JSON | 长文本 | 是 | 完整结构化结果 |
| Human Decision | 单选 | 否 | Accept、Edit、Reject |

### 4.7 Tasks

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Task ID | 自动编号或文本 | 是 | TSK-2026-0001 |
| Task Name | 文本 | 是 | 任务标题 |
| Related Project | 关联 Projects | 是 | 所属项目 |
| Related Customer | 关联 Customers | 否 | 可从项目带出 |
| Task Type | 单选 | 是 | Follow Up、Prepare、Ask、Send、Check、Internal、Customer Form、Review |
| Status | 单选 | 是 | Action Required、Waiting Customer、Waiting Internal、Scheduled、Blocked、Completed、Cancelled |
| Priority | 单选 | 是 | P0、P1、P2、P3 |
| Due Date | 日期时间 | 是 | 任务截止时间 |
| Suggested Time | 日期时间 | 否 | 建议执行时间，可早于 Due Date |
| Deadline Type | 单选 | 是 | Hard Deadline、Recommended Follow-up |
| Reminder Level | 单选 | 是 | Normal、Important、Risk Alert |
| Trigger Condition | 文本 | 否 | 规则或事件说明 |
| Source Activity | 关联 Activities | 否 | 来源原文 |
| Created By | 单选 | 是 | AI、Rule、Manual |
| AI Recommendation | 长文本 | 否 | 推荐原因 |
| Manual Adjustment | 长文本 | 否 | 人工修改说明 |
| Completed Time | 日期时间 | 否 | 完成时间 |
| Completion Note | 长文本 | 否 | 完成备注 |

### 4.8 Reminders

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Reminder ID | 自动编号或文本 | 是 | REM-2026-0001 |
| Related Task | 关联 Tasks | 否 | 可关联任务 |
| Related Project | 关联 Projects | 否 | 可关联项目 |
| Reminder Name | 文本 | 是 | 提醒名称 |
| Reminder Type | 单选 | 是 | One-time、Recurring、Condition-based |
| Reminder Level | 单选 | 是 | Normal、Important、Risk Alert |
| Trigger Time | 日期时间 | 是 | 触发时间 |
| Repeat Rule | 文本 | 否 | 例如 every Monday、monthly day 1 |
| Timezone | 文本 | 是 | 客户或用户时区 |
| Calendar Country | 关联 Countries | 否 | 用于工作日和节假日 |
| Status | 单选 | 是 | Scheduled、Sent、Snoozed、Cancelled、Expired |
| Sent Time | 日期时间 | 否 | 已发送时间 |
| Snooze Until | 日期时间 | 否 | 延后提醒 |

### 4.9 Rules

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Rule ID | 自动编号或文本 | 是 | RUL-0001 |
| Rule Name | 文本 | 是 | 规则名称 |
| Enabled | 复选框 | 是 | 是否启用 |
| Rule Scope | 单选 | 是 | Project、Task、Sales Metric、Market Calendar、Customer |
| Stage | 单选 | 否 | 适用阶段 |
| Event Type | 单选 | 否 | 适用事件 |
| Condition | 长文本 | 是 | 条件表达式 |
| Action | 长文本 | 是 | 生成任务、提醒、风险、知识等 |
| Time Calculation | 文本 | 否 | +7 calendar days、+5 business days 等 |
| Priority Logic | 文本 | 否 | 任务优先级规则 |
| Risk Logic | 文本 | 否 | 风险等级规则 |
| Output Template | 长文本 | 否 | 任务名、提醒文本、Briefing 文案模板 |
| Owner | 人员 | 否 | 规则负责人 |
| Last Updated | 修改时间 | 是 | 自动 |

### 4.10 Countries

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Country ID | 自动编号或文本 | 是 | MKT-SA、MKT-BR |
| Country Name | 文本 | 是 | 英文名 |
| Chinese Name | 文本 | 否 | 中文名 |
| Region | 单选 | 是 | Middle East、LATAM、Europe、APAC 等 |
| Timezone | 文本 | 是 | 默认时区 |
| Working Days | 多选 | 是 | Monday 到 Sunday |
| Weekend Days | 多选 | 是 | 国家周末，不硬编码 |
| Public Holiday Source | 单选 | 否 | Manual、API、Hybrid |
| Local Language | 多选 | 否 | Arabic、Portuguese、Spanish 等 |
| Business Etiquette | 长文本 | 否 | 商务礼仪 |
| Market Notes | 长文本 | 否 | 市场经验 |
| Priority Market | 复选框 | 否 | 是否重点市场 |

### 4.11 Knowledge Items

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Knowledge ID | 自动编号或文本 | 是 | KNO-2026-0001 |
| Title | 文本 | 是 | 知识标题 |
| Knowledge Type | 单选 | 是 | Customer、Country、Product、Objection、Template、Lesson |
| Related Project | 关联 Projects | 否 | 来源项目 |
| Related Customer | 关联 Customers | 否 | 来源客户 |
| Related Country | 关联 Countries | 否 | 来源国家 |
| Related Product | 关联 Products | 否 | 来源产品 |
| Source Activities | 关联 Activities | 否 | 来源记录 |
| Summary | 长文本 | 是 | AI 或人工总结 |
| Confidence | 数字 | 否 | AI 置信度 |
| Visibility | 单选 | 是 | Internal、Customer-safe |
| Last Reviewed | 日期时间 | 否 | 人工复核时间 |
| Status | 单选 | 是 | Active、Needs Review、Deprecated |

## 5. 动销与库存表

### 5.1 Sales Metrics

用于老客户经营，V1 可先只做重点客户。

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Metric ID | 自动编号或文本 | 是 | SLM-2026-0001 |
| Customer | 关联 Customers | 是 | 客户 |
| Project | 关联 Projects | 否 | 关联项目 |
| Country | 关联 Countries | 是 | 国家 |
| Product | 关联 Products | 否 | 产品 |
| Month | 日期 | 是 | 统计月份 |
| Purchase Qty | 数字 | 否 | 当月进货量 |
| Sell-through Qty | 数字 | 否 | 当月实际销售 |
| Inventory Qty | 数字 | 否 | 当前库存 |
| Inventory Months | 公式 | 否 | 库存可售月数 |
| Retail Price | 数字 | 否 | 终端售价 |
| Promo Price | 数字 | 否 | 促销价 |
| Ad Spend | 数字 | 否 | 广告投入 |
| KOL Activity | 复选框 | 否 | 是否有 KOL |
| Offline Display | 复选框 | 否 | 是否有线下陈列 |
| Sales Issue Reason | 多选 | 否 | 价格、渠道、库存、竞品、投放等 |
| AI Analysis | 长文本 | 否 | AI 分析 |
| Needs Confirmation | 复选框 | 否 | 异常数据需确认 |

### 5.2 Channel Map

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| Channel ID | 自动编号或文本 | 是 | CHN-0001 |
| Country | 关联 Countries | 是 | 国家 |
| Channel Name | 文本 | 是 | 渠道名称 |
| Channel Type | 单选 | 是 | Distributor、Retailer、E-commerce、APR、Education、Gift、Operator |
| Current Coverage | 单选 | 是 | Covered、Partially Covered、Not Covered、Target |
| Related Customer | 关联 Customers | 否 | 拥有该渠道资源的客户 |
| Entry Difficulty | 单选 | 否 | Low、Medium、High |
| Recommended Order | 数字 | 否 | 推荐开发顺序 |
| Notes | 长文本 | 否 | 备注 |

## 6. 推荐飞书视图

### Projects 视图

- Active Projects。
- By Country。
- By Product。
- High Priority。
- High Risk。
- Stalled Projects。
- Pipeline Kanban。

### Tasks 视图

- Today。
- This Week。
- Overdue。
- Action Required。
- Waiting Customer。
- Waiting Internal。
- Scheduled。
- Completed This Week。

### Activities 视图

- Needs Confirmation。
- By Source Channel。
- Recent Customer Feedback。
- AI Low Confidence。

### Sales Metrics 视图

- Monthly Sell-through。
- Inventory Risk。
- Low Sales Recovery。
- Price Risk。
- No Marketing Investment。

## 7. 关系设计

| 从表 | 关联到 | 关系 |
|---|---|---|
| Projects | Customers | 多个 Project 可属于同一 Customer |
| Projects | Products | 一个 Project 通常对应一个主产品，多产品建议拆项目 |
| Projects | Countries | 每个 Project 有一个主市场 |
| Contacts | Customers | 一个客户多个联系人 |
| Activities | Projects | 一条记录可关联一个主项目 |
| AI Parse Results | Activities | 一条原文可有多个解析版本 |
| Tasks | Projects | 每个任务必须关联项目 |
| Reminders | Tasks | 提醒通常关联任务 |
| Knowledge Items | Activities | 知识必须可追溯来源 |
| Sales Metrics | Customers / Products | 动销按客户、产品、月份记录 |

## 8. V1 最小可用数据集

为了最快验证日常使用，第一批只需要录入：

- 10 到 20 个重点客户。
- 5 到 10 个重点国家。
- 3 到 5 个主推产品。
- 当前正在推进的所有 Project。
- 每个 Project 的当前阶段、下一步、最后活动时间。
- 30 到 50 条近期客户反馈或会议记录。

有了这些数据，AI 输入、任务生成、Briefing、停滞检测就可以开始工作。

