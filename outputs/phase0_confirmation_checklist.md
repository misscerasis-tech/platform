# 需要确认的信息清单

这份清单用于进入 Phase 1 前拍板。你不需要一次性回答所有内容，建议先确认“关键 10 项”。

## 1. 关键 10 项

| 序号 | 需要确认 | 默认建议 |
|---:|---|---|
| 1 | V1 是否采用飞书多维表格作为主数据库 | 是 |
| 2 | 是否采用 Project 作为核心业务对象 | 是 |
| 3 | V1 是否只做单用户，但预留团队字段 | 是 |
| 4 | 首批上线国家 | 沙特、巴西、墨西哥、以色列、俄罗斯，可按你实际替换 |
| 5 | 首批产品线 | 你提供 3 到 5 个主推产品即可 |
| 6 | 默认提醒渠道 | 飞书机器人 |
| 7 | 每日 Briefing 时间 | 工作日上午 9:00，中国时间 |
| 8 | Project 阶段枚举是否接受当前版本 | 建议先接受，使用中再迭代 |
| 9 | Dashboard 视觉方向 | 浅色 SaaS + Linear 式高密度 |
| 10 | AI 是否允许自动创建任务 | 允许，但 Project/Stage 低置信度时需确认 |

## 2. 业务配置确认

### 2.1 国家和市场

请确认第一批重点市场：

- Saudi Arabia。
- Brazil。
- Mexico。
- Israel。
- Russia。
- 其他。

每个国家需要确认：

- 默认时区。
- 工作日。
- 周末。
- 首批重点节日或销售节点。
- 是否属于 Priority Market。

### 2.2 产品

每个产品需要提供：

- 产品名称。
- 类别。
- 标准价格或价格区间。
- MOQ。
- 认证要求。
- 常见异议。
- 销售资料链接。

### 2.3 客户和项目

建议你先提供或整理：

- 10 到 20 个重点客户。
- 每个客户所属国家。
- 当前正在推进的项目。
- 当前阶段。
- 最近一次客户反馈。
- 下一步动作。

## 3. 阶段和 SOP 确认

当前建议阶段：

- Lead。
- Contacted。
- Replied。
- Qualified。
- Product Intro。
- Business Meeting。
- Sample Requested。
- Sample Sent。
- Sample Testing。
- Quotation。
- Market Research。
- Certification。
- Negotiation。
- Contract Review。
- Contract Signed。
- Payment。
- Shipment。
- Launch Preparation。
- First Sales。
- Monthly Operation。
- Reorder。
- Low Sales Recovery。
- Renewal。
- Paused。
- Terminated。

需要你确认：

- 是否太多。
- 是否需要合并。
- 是否要区分新客户 Pipeline 和老客户运营 Pipeline。
- 是否需要为不同产品线设置不同阶段。

默认建议：

- V1 先保留完整阶段。
- Dashboard 上只展示精简 Pipeline：Lead、Qualified、Sample、Quotation、Negotiation、Contract、Launch、Growth。
- Project 详情页保留完整 Current Stage。

## 4. 提醒规则确认

默认建议：

| 事件 | 提醒 |
|---|---|
| 样机发出 | 7 自然日后确认签收 |
| 样机签收 | 3 工作日后询问测试情况 |
| 报价发出 | 5 工作日后跟进 |
| 合同发出 | 7 自然日后确认审核 |
| 客户承诺付款 | 3 工作日后检查到账 |
| 首次进货 | 30 自然日后收集首月动销 |
| 每月 1 日 | 收集上月销售和库存 |
| 节日前 45 天 | 确认营销计划 |

需要你确认：

- 是否所有国家统一。
- 是否重点客户周期更短。
- 是否高价值项目自动提升优先级。
- 是否逾期后每天提醒，还是每 2 到 3 天提醒。

## 5. AI 权限确认

建议 V1 权限：

| 动作 | AI 是否可自动执行 |
|---|---|
| 保存原始 Activity | 是 |
| 保存 AI Parse Result | 是 |
| 创建 Task | 是，低置信度需确认 |
| 创建 Reminder | 是，跟随 Task |
| 修改 Project Stage | 默认需要确认 |
| 修改 Risk Level | 可建议，High 以上需确认 |
| 生成 Knowledge | 可创建 Needs Review |
| 向客户发送消息 | 否，V1 只生成草稿 |

## 6. 飞书准备事项

进入 Phase 1 前，需要：

- 确认可使用的飞书工作区。
- 确认是否有权限创建多维表格和自建应用。
- 确认机器人发送提醒的群或私聊。
- 确认是否允许使用飞书开放平台 API。
- 确认是否需要国内飞书还是海外 Lark 环境。

## 7. 数据导入准备

最小启动数据：

| 数据 | 数量建议 | 形式 |
|---|---:|---|
| 客户 | 10 到 20 个 | 表格或手动录入 |
| 项目 | 当前全部活跃项目 | 表格或手动录入 |
| 产品 | 3 到 5 个 | 表格 |
| 国家 | 5 到 10 个 | 系统预置后你确认 |
| 历史记录 | 30 到 50 条 | 粘贴聊天、邮件、会议纪要 |

## 8. 视觉确认

建议选择：

- 浅色 SaaS。
- 高信息密度。
- Linear 风格任务流。
- Stripe Dashboard 式数据层级。

需要确认：

- 是否接受浅色作为默认。
- 是否需要深色模式。
- 是否 Dashboard 先做飞书内视图，还是同时做简单 Web 页面。

## 9. Phase 1 推荐下一步

确认后，Phase 1 应按这个顺序做：

1. 初始化 Git 仓库和版本。
2. 创建飞书多维表格 schema。
3. 建立核心表和视图。
4. 写入测试数据。
5. 实现 AI 输入解析最小闭环。
6. 实现 Task 和 Reminder 写入。
7. 实现每日 AI Briefing。
8. 写 README 和使用手册。

