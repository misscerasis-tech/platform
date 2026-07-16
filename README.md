# Overseas BD AI Operating System V1

当前状态：Phase 0，需求架构确认、数据模型、原型页面。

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

## 版本策略

- `v0.1-phase0`: 架构、数据模型、规则引擎、原型确认版。
- `v0.2-phase1-base`: 飞书多维表格基础库、任务系统、AI 输入入口。
- `v0.3-phase1-briefing`: 今日 AI Briefing、提醒、知识沉淀。
- `v0.4-phase2-growth`: Pipeline、风险分析、客户表单、客户评分。
- `v1.0`: 可每日稳定使用的 Overseas BD AI Operating System。

## Phase 1 进入条件

进入编码前需要确认：

- 是否采用飞书多维表格作为 V1 主数据库。
- 是否同意以 Project 作为核心业务对象。
- 是否同意当前阶段、任务状态、风险等级、提醒等级的枚举。
- 是否先做单用户版本，并保留未来团队权限字段。
- 是否接受先用飞书机器人加手动输入，后续再接入 Email、浏览器插件、WhatsApp 等信息源。

