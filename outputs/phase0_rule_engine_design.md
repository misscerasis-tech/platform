# 自动化规则引擎设计

## 1. 设计目标

规则引擎的目标不是替代 AI，而是让 AI 的建议可控、可复现、可追踪。

AI 负责理解自然语言和业务语境，规则引擎负责：

- 判断是否触发任务。
- 计算提醒时间。
- 去重。
- 升级优先级。
- 生成风险事件。
- 保留触发来源。
- 支持人工覆盖。

## 2. 规则引擎总流程

```mermaid
flowchart TD
    A["Structured Event"] --> B["实体校验"]
    B --> C["阶段与事件匹配"]
    C --> D["条件判断"]
    D --> E["时间计算"]
    E --> F["任务与提醒去重"]
    F --> G["生成 Task / Reminder / Risk"]
    G --> H["写入飞书多维表格"]
    H --> I["进入 Briefing / Dashboard"]
```

## 3. 输入对象：Structured Event

AI 解析后的事件进入规则引擎，最小结构如下：

```json
{
  "event_id": "evt_20260716_0001",
  "source_activity_id": "ACT-2026-0001",
  "event_time": "2026-07-16T10:30:00+08:00",
  "customer_id": "CUS-0001",
  "project_id": "PRJ-0001",
  "country_id": "MKT-SA",
  "product_id": "PRD-0001",
  "stage": "Sample Requested",
  "event_type": "Sample Request",
  "customer_commitment": "客户希望先看样机",
  "commitment_date": null,
  "risk_signals": [],
  "missing_info": ["收件地址", "测试负责人", "目标测试时间"],
  "confidence": 0.88
}
```

## 4. 规则对象设计

```json
{
  "rule_id": "RUL-SAMPLE-001",
  "name": "样机发出后 7 天确认签收",
  "enabled": true,
  "scope": "Project",
  "match": {
    "stage": ["Sample Sent"],
    "event_type": ["Sample Sent"]
  },
  "conditions": [
    {
      "field": "shipping_tracking_number",
      "operator": "exists"
    }
  ],
  "time_calculation": {
    "base": "event_time",
    "offset": 7,
    "unit": "calendar_day",
    "timezone": "project.country.timezone"
  },
  "outputs": [
    {
      "type": "task",
      "task_name": "确认客户是否签收样机",
      "status": "Scheduled",
      "priority": "P1",
      "deadline_type": "Recommended Follow-up",
      "reminder_level": "Important"
    }
  ],
  "idempotency": {
    "key": "project_id + event_type + rule_id"
  },
  "manual_override": true
}
```

## 5. 时间计算模型

每个任务和提醒建议同时保存五类时间信息：

| 字段 | 含义 |
|---|---|
| `event_time` | 动作或反馈发生时间 |
| `suggested_time` | 建议执行时间 |
| `due_date` | 应完成时间 |
| `deadline_type` | Hard Deadline 或 Recommended Follow-up |
| `timezone` | 使用客户市场时区或用户时区 |

### 5.1 时间计算类型

| 类型 | 例子 | 处理方式 |
|---|---|---|
| 固定自然时间 | 每月 1 日收集上月动销 | Scheduler 每日扫描 |
| 相对自然日 | 样机发出后 7 天确认签收 | `event_time + 7 calendar days` |
| 相对工作日 | 报价发出后 5 个工作日跟进 | 按国家工作日和节假日计算 |
| 节点倒推 | 节日前 45 天准备营销 | `event_date - 45 calendar days` |
| 条件触发 | 连续两个月销量下降 | 每月数据入库后计算 |
| 重复提醒 | 每周一检查重点客户 | Recurrence rule |

### 5.2 工作日与节假日

不要在代码中写死国家周末。V1 建议在 Countries 表中维护：

- Working Days。
- Weekend Days。
- Default Timezone。
- Public Holiday Source。

Market Calendar 表维护：

- 固定日期节日。
- 每年变化节日。
- 展会。
- 电商促销节点。
- 体育赛事。
- 临时重大事件。

时间计算时遵循：

1. 如果规则要求 calendar day，直接按自然日计算。
2. 如果规则要求 business day，读取项目国家的 Working Days 和节假日。
3. 如果目标日期落在非工作日，则根据规则配置选择提前、顺延或仍然提醒。
4. Hard Deadline 不自动顺延，只在提醒文案中说明风险。
5. Recommended Follow-up 可以顺延到下一个工作日。

## 6. 任务状态与提醒等级

### 6.1 Task Status

| 状态 | 含义 |
|---|---|
| Action Required | 等我执行 |
| Waiting Customer | 等客户 |
| Waiting Internal | 等内部 |
| Scheduled | 未来任务 |
| Blocked | 阻塞 |
| Completed | 完成 |
| Cancelled | 取消 |

### 6.2 Reminder Level

| 等级 | 场景 |
|---|---|
| Normal | 普通跟进 |
| Important | 影响推进节奏 |
| Risk Alert | 已出现风险或接近硬截止 |

### 6.3 Priority

| 优先级 | 判断逻辑 |
|---|---|
| P0 | 今天必须处理，或不处理会损失机会 |
| P1 | 本周必须推进 |
| P2 | 建议推进 |
| P3 | 记录和观察 |

## 7. V1 标准规则库

### 7.1 新客户开发

| 业务事件 | 触发规则 | 输出 |
|---|---|---|
| 新线索创建 | Project Stage = Lead | 任务：补充客户基本信息，Due +2 工作日 |
| 客户首次回复 | Event Type = Customer Reply | 任务：资格验证问题，Due +1 工作日 |
| 客户有兴趣但信息不足 | Missing Info 非空 | 任务：补问最少必要信息，Due +1 工作日 |
| 样机申请 | Event Type = Sample Request | 任务：确认收件信息和测试目的，Due +1 工作日 |
| 样机发出 | Event Type = Sample Sent | 任务：7 自然日后确认签收 |
| 样机签收 | Event Type = Sample Received | 任务：3 工作日后询问测试情况 |
| 报价发出 | Event Type = Quotation Sent | 任务：5 工作日后跟进报价反馈 |
| 合同发出 | Event Type = Contract Sent | 任务：7 自然日后确认审核进展 |
| 客户承诺付款 | Event Type = Payment Commitment | 任务：3 工作日后检查是否到账 |
| 首次进货完成 | Event Type = First Order | 任务：30 自然日后收集首月动销 |

### 7.2 老客户经营

| 条件 | 触发规则 | 输出 |
|---|---|---|
| 每月 1 日 | 所有 Active Existing Customer | 收集上月销售、库存、预测 |
| 连续两个月销量下降 | Sell-through 环比连续下降 | Risk：动销异常，任务：分析原因 |
| 库存可售月数大于 3 | Inventory Months > 3 | Risk：库存积压，任务：制定消化计划 |
| 90 天无补货 | Last Purchase > 90 days | Risk：补货风险，任务：确认补货计划 |
| 有广告投入但销量无改善 | Ad Spend > 0 且销量无提升 | 任务：复盘投放效果 |
| 无广告、KOL、陈列、促销 | Marketing Activity 全为空 | Risk：渠道投入不足 |
| 售价低于建议区间 | Retail Price < Product Min Price | Risk：价格体系风险 |

### 7.3 市场与营销节点

| 条件 | 触发规则 | 输出 |
|---|---|---|
| 距重大节日 45 天 | Market Calendar Event | 任务：确认客户营销计划 |
| 距重大节日 30 天 | Plan 未提交 | Risk：营销准备不足 |
| 展会前 60 天 | Event Type = Trade Show | 任务：确认是否拜访或邀约客户 |
| 促销活动结束后 7 天 | Campaign Ended | 任务：收集销售数据和复盘 |

### 7.4 停滞与未回复

| 条件 | 阶段默认阈值 | 输出 |
|---|---|---|
| Lead 无回应 | 7 天 | P2 跟进 |
| Qualified 无推进 | 14 天 | P1 重新激活 |
| Sample Testing 无反馈 | 10 天 | P1 测试反馈跟进 |
| Quotation 停滞 | 10 工作日 | Risk：价格或决策问题 |
| Contract Review 停滞 | 14 天 | P1 确认法务或签批进度 |
| Payment 停滞 | 7 天 | Risk：付款风险 |
| Monthly Operation 无数据 | 月初 5 工作日后 | Risk：数据缺失 |

## 8. 风险评分逻辑

V1 不需要复杂模型，先用可解释分数。

| 维度 | 权重建议 | 示例 |
|---|---:|---|
| 阶段停留时间 | 25 | 超出阶段阈值 |
| 客户承诺兑现 | 20 | 承诺付款、提交计划未完成 |
| 客户响应速度 | 15 | 多次未回复 |
| 商业价值 | 15 | 高价值项目风险权重更高 |
| 市场节点距离 | 10 | 节日前未准备 |
| 动销和库存 | 15 | 销量下降、库存积压 |

Risk Level 建议：

- 0 到 29：None / Low。
- 30 到 59：Medium。
- 60 到 79：High。
- 80 到 100：Critical。

## 9. 去重与幂等

同一个事件不应重复生成相同任务。V1 建议每条规则生成任务时保存：

- `source_activity_id`
- `project_id`
- `rule_id`
- `event_type`
- `target_due_date`

用这些字段生成 idempotency key。如果已存在未完成任务，则更新任务说明或追加 Activity，不重复创建。

## 10. 人工覆盖

所有 AI 与规则生成结果都允许人工覆盖：

- 改 Due Date。
- 改 Priority。
- 改 Task Status。
- 改 Current Stage。
- 忽略某条规则。
- 禁用某个客户或项目上的某条规则。

覆盖记录必须保存：

- 修改前。
- 修改后。
- 修改人。
- 修改时间。
- 修改原因。

## 11. Briefing 生成规则

每日 Briefing 按以下顺序排序：

1. P0 且今天到期。
2. Risk Alert。
3. 逾期任务。
4. Waiting Customer 超时。
5. 高价值项目本周应推进。
6. 重大市场节点倒计时。
7. 数据缺失。

Briefing 每条只回答四件事：

- 做什么。
- 为什么。
- 最晚什么时候。
- 做完触发什么。

