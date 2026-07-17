# Overseas BD AI Operating System V1

当前状态：Phase 1D，Context-Aware BD Workflow Engine 已接入数据库、业务事件、候选实体、会议/订单工作流、持久化 Checkpoint 和中文 Dashboard。

## Phase 0 交付文件

- [Phase 0 总体架构建议](outputs/phase0_architecture.md)
- [飞书 V1 数据库设计](outputs/phase0_feishu_database_design.md)
- [自动化规则引擎设计](outputs/phase0_rule_engine_design.md)
- [首页 Dashboard 原型](outputs/phase0_dashboard_prototype.md)
- [AI 输入解析流程](outputs/phase0_ai_input_flow.md)
- [需要确认的信息清单](outputs/phase0_confirmation_checklist.md)

## Phase 1 当前交付

- 数据库驱动的中文 Today Dashboard。
- AI Quick Record 输入框，统一进入 Business Event API。
- Business Event 数据层：保留原文、来源、时间、解析结果、处理日志和关联对象。
- 候选实体机制：客户、联系人、项目兼容 `confirmed / provisional / needs_review / merged / archived` 状态。
- 会议工作流：未知客户/联系人也能创建会议事项、确认时间任务和 Checkpoint。
- 订单工作流：下单、付款、发货、客户通知、签收确认形成闭环。
- 持久化 Checkpoint 中心：刷新后不丢失。
- 客户管理：联系人关系、活跃工作流、会议、订单、待付款、待发货和最近业务事件。
- Activity Timeline：展示原始输入、AI/规则日志和自动动作。
- API：
  - `POST /api/business-events`
  - `POST /api/capture`
  - `POST /api/checkpoints/respond`
  - `POST /api/tasks/action`
  - `POST /api/orders/mark-paid`
  - Legacy: `POST /api/parse`
- Prisma 数据库、迁移脚本、seed、audit log。
- 示例国家、客户、联系人、产品、项目、订单、任务、风险、市场节点和知识项。
- OpenAI 解析适配层：有密钥时可启用，没密钥时自动使用本地规则。
- 飞书 Bot / Card / Bitable adapter 结构预留。
- 浏览器捕获 API 和 capture adapter 结构预留。
- 自动测试覆盖 22 个核心工作流场景。
- [Phase 1 状态与接入清单](outputs/phase1_status.md)
- [Phase 1B 中文界面与本地写入](outputs/phase1b_status.md)
- [Phase 1C 体验修复与客户管理](outputs/phase1c_status.md)
- [Phase 1D Context Workflow 状态](outputs/phase1d_status.md)

## 本地运行

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

默认地址：

```text
http://localhost:3000
```

验证：

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

本地默认数据库：

```bash
DATABASE_URL="file:./dev.db"
```

生产建议使用 PostgreSQL，连接串请放在 `.env`，不要写入代码。

## 版本策略

- `v0.1-phase0`: 架构、数据模型、规则引擎、原型确认版。
- `v0.2-phase1-base`: 本地 Dashboard、任务系统、AI 输入入口、规则引擎。
- `v0.3-phase1b-cn-local-write`: 中文界面、本地 Activity/Task 写入、待确认队列。
- `v0.4-phase1c-customer-task-loop`: 待确认队列、任务编辑删除、客户管理、订单付款计入统计。
- `v0.5-phase1d-context-workflow`: Business Event、候选实体、上下文检索、会议/订单工作流、数据库闭环。
- `v0.6-phase1e-checkpoint-order-detail`: 建议下一阶段，增强 Checkpoint UI、订单详情和提醒交互。
- `v1.0`: 可每日稳定使用的 Overseas BD AI Operating System。

## Phase 1 进入条件

真实接入飞书前需要确认：

- 飞书或 Lark 环境。
- 自建应用 App ID 和 App Secret。
- 多维表格 App Token。
- 机器人 Webhook URL。
- OpenAI API Key。
- 首批真实客户、项目、产品数据。

敏感配置不要写进 Git。项目已提供 `.env.example` 作为本地配置模板。
