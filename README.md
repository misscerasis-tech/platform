# Overseas BD AI Operating System V1

当前状态：Phase 1C，本地客户管理、任务可编辑、待确认队列优化、订单付款统计闭环。

本阶段不进入正式编码，目标是先确认以下四件事：

- 飞书 V1 数据库设计
- 自动化规则引擎设计
- 首页 Dashboard 原型
- AI 快速输入解析流程

## Phase 0 交付文件

- [Phase 0 总体架构建议](outputs/phase0_architecture.md)
- [飞书 V1 数据库设计](outputs/phase0_feishu_database_design.md)
- [自动化规则引擎设计](outputs/phase0_rule_engine_design.md)
- [首页 Dashboard 原型](outputs/phase0_dashboard_prototype.md)
- [AI 输入解析流程](outputs/phase0_ai_input_flow.md)
- [需要确认的信息清单](outputs/phase0_confirmation_checklist.md)

## Phase 1 当前交付

- 本地 Today Dashboard。
- AI Quick Record 输入框。
- 本地规则解析器，支持样机、合同、付款、动销、库存、营销活动、低动销改善等事件。
- 解析 API：`/api/parse`。
- 示例国家、客户、产品、项目、任务、风险和市场节点。
- OpenAI 解析适配层：有密钥时可启用，没密钥时自动使用本地规则。
- 飞书表结构适配草案。
- 自动测试覆盖 5 个核心自然语言场景。
- [Phase 1 状态与接入清单](outputs/phase1_status.md)
- [Phase 1B 中文界面与本地写入](outputs/phase1b_status.md)
- [Phase 1C 体验修复与客户管理](outputs/phase1c_status.md)

## 本地运行

```bash
npm install
npm run dev
```

默认地址：

```text
http://localhost:3000
```

验证：

```bash
npm run test
npm run typecheck
npm run build
```

## 版本策略

- `v0.1-phase0`: 架构、数据模型、规则引擎、原型确认版。
- `v0.2-phase1-base`: 本地 Dashboard、任务系统、AI 输入入口、规则引擎。
- `v0.3-phase1b-cn-local-write`: 中文界面、本地 Activity/Task 写入、待确认队列。
- `v0.4-phase1c-customer-task-loop`: 待确认队列、任务编辑删除、客户管理、订单付款计入统计。
- `v0.3-phase1-briefing`: 今日 AI Briefing、提醒、知识沉淀。
- `v0.4-phase2-growth`: Pipeline、风险分析、客户表单、客户评分。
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
