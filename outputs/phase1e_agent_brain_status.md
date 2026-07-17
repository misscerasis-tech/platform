# Phase 1E Status — Agent Brain

版本目标：`v0.6-phase1e-agent-brain`

## 本轮开始前是否需要用户操作

不需要。  
本轮已在本地补齐 `.env` 的非敏感默认值：

```env
DATABASE_URL="file:./dev.db"
AI_ENABLED=false
AI_DRY_RUN=true
OPENAI_MODEL=gpt-5.6
USE_OPENAI_PARSER=false
```

需要用户后续提供的只有外部账号和密钥：`OPENAI_API_KEY`、飞书 App ID / Secret、多维表格 Token、机器人 Webhook。

## 这次为什么一直报错

1. 终端曾在 `/Users/liangyi` 运行 `npm run dev`，不是项目目录，所以 npm 找不到 `package.json`。
2. Phase 1E 开发中途新增了 Prisma 表，但 Prisma Client 尚未重新生成，导致 `agentRun / recommendation / jobQueue` 等类型不存在。
3. `DATABASE_URL` 没有本地配置，数据库迁移无法执行。
4. Agent Tool 参数类型最初没有按工具名收窄，TypeScript 编译失败。

以上已修复，并已通过构建、测试和本地启动验证。

## 实际完成内容

- 新增 Agent Brain 数据层：
  - `AgentRun`
  - `Recommendation`
  - `JobQueue`
  - `PlaybookRecord`
  - `MarketIntelligenceItem`
  - `ResearchArchive`
  - `RuleProposal`
  - `BriefingRecord`
- 新增统一 AI Provider：
  - OpenAI Responses API Provider
  - Mock Provider
  - Structured Output
  - Tool Calling 计划接口
  - Web Search Adapter 接口
  - Retrieval 接口
  - Streaming 接口
  - token、费用、延迟记录
- 新增 Agent Orchestrator：
  - `bd_orchestrator`
  - `pipeline_coach`
  - `order_operations`
  - `customer_growth`
  - `market_intelligence`
  - `capture_agent`
- 新增数据库持久化 Scheduler / Job Queue：
  - hourly order check
  - daily orchestrator / briefing
  - weekly pipeline review
  - weekly market intelligence
  - monthly customer growth
  - daily review
  - business event 即时触发
  - snooze / recommendation follow-up
  - retry 与 idempotency key
- 新增 AI 主动建议区域：
  - 系统发现
  - 为什么重要
  - 建议动作
  - 最晚时间
  - 不处理风险
  - 判断依据
  - 接受建议 / 创建任务 / 延后 / 忽略
- 新增 Recommendation 执行闭环：
  - Scheduler 自动运行
  - 创建 Recommendation
  - 用户接受建议
  - 创建 Task
  - 写 Audit Log
  - 创建下一次检查 Job
- 新增可版本控制 Playbook：
  - Lead Qualification
  - Distributor Development
  - Sample Evaluation
  - Quotation Follow-up
  - Certification
  - Contract Review
  - Payment
  - Shipment
  - Product Launch
  - Monthly Sell-through
  - Low Sales Recovery
  - Inventory Risk
  - Marketing Campaign
  - Renewal
  - Pause / Termination
- 新增 Campaign Preparation Template：
  - T-90 / T-75 / T-60 / T-50 / T-45 / T-30 / T-14 / T-3 / T+7 / T+14
- 新增 Chrome / Edge MV3 浏览器信息捕获插件 MVP。
- 修复中文/英文联系人关系抽取：
  - `David 是 ABC 客户的老板`
  - `David 说 ABC 客户下周想约会议`
  - `邹总 是巴西petbot代理-安然的老板`
  - 避免把“约会”误识别为“约 + 联系人”。
- 更新 README、`.env.example` 和本地启动方式。

## GPT 是否真实接入

代码已接入 OpenAI Responses API，但本地默认未启用真实 GPT。

当前默认：

```env
AI_ENABLED=false
AI_DRY_RUN=true
```

无 API Key 时，系统使用 Mock Provider 和确定性业务规则，测试和本地功能不会被阻塞。

启用真实 GPT：

```env
OPENAI_API_KEY="..."
OPENAI_MODEL="gpt-5.6"
AI_ENABLED=true
AI_DRY_RUN=false
```

## Agent Scheduler 如何启动

单次执行：

```bash
npm run agent:tick
```

持续循环：

```bash
npm run agent:loop
```

Dashboard 也提供“立即主动检查”按钮，会调用：

```http
POST /api/scheduler/tick
```

## Agent 工具和权限

已定义工具：

- `searchCustomers`
- `getCustomerContext`
- `getOpenWorkflows`
- `getPendingOrders`
- `getStalledProjects`
- `getUpcomingMarketEvents`
- `createRecommendation`
- `createCheckpoint`
- `createTask`
- `rescheduleTask`
- `draftCustomerMessage`
- `requestMarketResearch`

权限等级：

- `auto`：可自动创建候选实体、提醒、Checkpoint、订单草稿、Recommendation、市场节点。
- `confirm`：调整任务时间、生成对外消息草稿等需要确认。
- `manual_only`：发送外部消息、正式改价、改合同、删除正式客户、取消订单等禁止自动执行。

所有工具调用经过 schema 校验、权限判断、audit log 和 idempotency 处理。

## 市场情报的数据来源

当前已完成：

- 内置市场节点表 `MarketEvent`
- Campaign 倒排模板
- Mock Web Search Adapter
- Research Archive 保存低价值或待研究信息

尚未完成真实互联网抓取。后续 Phase 1F 可接入真实 Web Search / News / 展会来源。

## 浏览器插件是否已真实完成

已完成可加载的 Chrome / Edge MV3 插件 MVP。  
不是只有 Capture API 预留。

插件目录：

```text
extensions/bd-capture-extension
```

包含：

- `manifest.json`
- `content-script.js`
- `service-worker.js`
- `popup.html`
- `popup.js`
- `options.html`
- `options.js`
- 右键菜单
- 快捷键 `Alt+Shift+B`
- API client
- 安装说明

构建验证：

```bash
npm run plugin:build
```

输出目录：

```text
dist/bd-capture-extension
```

## 插件如何安装

1. 启动 BD OS：`npm run dev`
2. 打开 Chrome / Edge 扩展管理页面。
3. 开启开发者模式。
4. 选择“加载已解压的扩展程序”。
5. 选择：

```text
/Users/liangyi/Documents/Codex/2026-07-16/overseas-bd-ai-operating-system-v1/extensions/bd-capture-extension
```

默认 API 地址是：

```text
http://localhost:3000
```

可在插件 Options 页面修改。

## 飞书还缺什么配置

本阶段保留 adapter 结构，不把飞书作为主数据库。

需要用户提供：

- `FEISHU_APP_ID`
- `FEISHU_APP_SECRET`
- `FEISHU_BITABLE_APP_TOKEN`
- `FEISHU_BOT_WEBHOOK_URL`

后续飞书定位：

- Bot 输入
- AI Briefing
- 到期提醒
- 推荐卡片
- 已完成 / 未完成 / 延后
- Bitable 镜像视图

## 数据库启动方式

本地默认 SQLite：

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

本地地址：

```text
http://localhost:3000
```

生产建议迁移 PostgreSQL，并将连接串放入 `.env`。

## 本轮验证

已通过：

- `npm run db:migrate`
- `npm run db:seed`
- `npm run typecheck`
- `npm run test`
- `npm run lint`
- `npm run build`
- `npm run plugin:build`
- `npm run agent:eval`
- `npm run agent:tick`
- API smoke test:
  - `GET /`
  - `POST /api/scheduler/tick`
  - `POST /api/capture`
- 主动闭环 smoke：
  - Scheduler 创建 Recommendation
  - 接受 Recommendation
  - 创建 Task
  - 写入 Audit Log
  - 创建 follow-up Job

## 当前已知限制

- 真实 OpenAI 调用默认关闭，需要 API Key 后启用。
- 市场情报目前是内部节点 + mock research，不是实时互联网资讯。
- Job Queue 使用数据库轻量方案，生产可迁移 Redis + BullMQ。
- 插件支持 Web 页面选中文本，不支持微信桌面端。
- 飞书 adapter 仍为结构预留和 mock，不会在无密钥时连生产飞书。
- 老历史数据不会被 AI 自动无审计改写；低置信度仍通过候选实体和待确认队列处理。

## 下一阶段建议

Phase 1F：

- 接入真实 OpenAI Responses API 与 Web Search。
- 插件增加登录令牌、批注来源和更多页面上下文。
- 飞书 Bot 卡片确认闭环。
- Recommendation 去重策略进一步细化，减少同类订单建议数量。
- 增加 Rule Proposal 的确认 UI，将学习到的用户习惯写入 Playbook。
- 增加客户表单 MVP：月度动销、库存、预测、营销计划。
