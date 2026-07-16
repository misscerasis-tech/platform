# AI 输入解析流程

## 1. 目标

AI 快速输入是 V1 最高优先级功能。用户只输入一句自然语言，系统自动完成：

- 保存原始反馈。
- 匹配客户、国家、产品、项目。
- 判断业务阶段。
- 分类事件类型。
- 识别客户承诺、阻塞原因、风险信号。
- 生成下一步任务。
- 计算提醒时间。
- 标记缺失信息。
- 需要时让用户做最少量确认。

## 2. 输入来源

V1 支持：

- 飞书机器人手动输入。
- Web Dashboard 快速输入。
- 从 WhatsApp、微信、Email、LinkedIn 复制文本后粘贴。
- 会议纪要手动粘贴。

未来扩展：

- 浏览器插件选中文字。
- 邮件插件。
- 飞书消息转发 Bot。
- 客户外部表单自动入库。

## 3. 解析流程

```mermaid
flowchart TD
    A["用户输入原文"] --> B["创建 Activity 原始记录"]
    B --> C["AI 抽取结构化字段"]
    C --> D["实体候选匹配"]
    D --> E["置信度判断"]
    E -->|高置信度| F["生成可执行预览"]
    E -->|中低置信度| G["要求用户确认最少字段"]
    F --> H["规则引擎生成任务和提醒"]
    G --> H
    H --> I["写入 Project / Task / Reminder / Knowledge"]
    I --> J["返回下一步动作"]
```

## 4. 标准解析字段

| 字段 | 说明 |
|---|---|
| customer | 客户 |
| country | 国家或市场 |
| contact | 联系人 |
| product | 产品 |
| project | 项目 |
| feedback_time | 反馈发生时间 |
| raw_quote | 客户原话 |
| current_stage | 当前或建议阶段 |
| event_type | 事件类型 |
| intent | 客户意向 |
| customer_commitment | 客户承诺动作 |
| commitment_date | 客户承诺日期 |
| blocked_reason | 阻塞原因 |
| next_action | 我方下一步 |
| owner | 任务负责人 |
| risk_signals | 风险 |
| follow_up_date | 推荐跟进日期 |
| missing_info | 缺失信息 |
| confidence | 总体置信度 |

## 5. 输出 JSON Schema

```json
{
  "raw_activity": {
    "raw_text": "Russia customer confirmed they are ready to pay 50% deposit, but want to confirm Wi-Fi bands first.",
    "source_channel": "Manual",
    "activity_time": "2026-07-16T10:00:00+08:00",
    "language": "en"
  },
  "entity_resolution": {
    "customer": {
      "matched_id": "CUS-0008",
      "display_name": "Russia Distributor",
      "confidence": 0.91,
      "alternatives": []
    },
    "project": {
      "matched_id": "PRJ-0015",
      "display_name": "Russia Distributor - Product A - Distributor Development",
      "confidence": 0.86,
      "alternatives": []
    },
    "product": {
      "matched_id": null,
      "display_name": null,
      "confidence": 0.44,
      "alternatives": ["Product A", "Product B"]
    }
  },
  "structured_event": {
    "event_type": "Payment Preparation",
    "suggested_stage": "Payment",
    "customer_intent": "Ready to pay 50% deposit after technical confirmation",
    "customer_commitment": "Pay 50% deposit",
    "blocked_reason": "Need Wi-Fi bands confirmation",
    "commitment_date": null,
    "risk_signals": ["Payment blocked by technical question"],
    "missing_info": ["Exact product model", "Required Wi-Fi band list"]
  },
  "recommended_actions": [
    {
      "task_name": "Confirm Wi-Fi bands for Russia Distributor",
      "status": "Action Required",
      "priority": "P0",
      "due_in": "1 business day",
      "reason": "Payment is blocked by a technical confirmation."
    },
    {
      "task_name": "Check whether 50% deposit is paid",
      "status": "Scheduled",
      "priority": "P1",
      "due_in": "3 business days after Wi-Fi confirmation is sent",
      "reason": "Customer committed to deposit after confirmation."
    }
  ],
  "write_policy": {
    "can_auto_create_activity": true,
    "can_auto_create_tasks": true,
    "can_update_project_stage": false,
    "needs_user_confirmation": true,
    "confirmation_questions": [
      "Which product is this about?"
    ]
  }
}
```

## 6. 置信度策略

| 置信度 | 系统行为 |
|---|---|
| 0.85 以上 | 可自动写入 Activity、Task、Reminder，但阶段更新仍建议预览 |
| 0.60 到 0.85 | 写入 Activity，任务进入预览，需要用户确认关键字段 |
| 0.60 以下 | 只保存到 Inbox，不自动创建任务或修改项目 |

关键字段即使高置信度，也建议在 V1 保持可预览：

- Project。
- Current Stage。
- Risk Level。
- Due Date。
- 是否创建客户可见事项。

## 7. 实体匹配逻辑

### 7.1 匹配来源

AI 解析时读取：

- Customers 表。
- Contacts 表。
- Projects 表。
- Products 表。
- Countries 表。
- 最近 90 天 Activities。

### 7.2 匹配策略

| 情况 | 处理 |
|---|---|
| 客户名称明确 | 自动匹配客户 |
| 只提国家 | 列出该国家 Active Project 候选 |
| 只提联系人 | 通过 Contact 反查 Customer 和 Project |
| 同客户多产品 | 要求选择产品或项目 |
| 同客户多国家 | 要求选择国家 |
| 新客户 | 创建候选 Customer，等待确认 |

## 8. 事件类型分类

V1 Event Type 建议：

- Lead Created。
- Customer Reply。
- Qualification Info。
- Product Interest。
- Sample Request。
- Sample Sent。
- Sample Received。
- Sample Feedback。
- Quotation Requested。
- Quotation Sent。
- Price Objection。
- Certification Question。
- Contract Sent。
- Contract Review。
- Contract Signed。
- Payment Commitment。
- Payment Received。
- Shipment。
- Launch Plan。
- Marketing Plan。
- Sales Data。
- Inventory Update。
- Low Sales Issue。
- After-sales Issue。
- Competitor Info。
- Channel Conflict。
- No Reply。
- Meeting Note。

## 9. 示例解析

### 9.1 样机需求

输入：

```text
沙特客户表示有兴趣，但需要先看样机。
```

输出：

```text
事件：Sample Request
建议阶段：Sample Requested
下一步：确认样机型号、收件地址、测试负责人、测试目的
提醒：1 个工作日内处理
缺失信息：产品型号、收件地址、测试负责人
风险：暂无
```

### 9.2 合同审核

输入：

```text
客户已经收到合同，正在内部审核。
```

输出：

```text
事件：Contract Review
建议阶段：Contract Review
下一步：7 天后确认审核进展，询问是否有法务问题
提醒：7 个自然日
风险：若超过 14 天无反馈，进入合同停滞风险
```

### 9.3 动销异常

输入：

```text
客户这个月只卖了20台，库存还有180台。
```

输出：

```text
事件：Sales Data / Inventory Update
建议动作：计算库存可售月数，确认近期营销计划
风险：库存风险，动销偏低
需要补充：上月销量、月均销量、进货时间、当前促销投入
提醒：2 个工作日内要求客户补充数据
```

### 9.4 营销计划

输入：

```text
巴西客户计划下个月做快闪店。
```

输出：

```text
事件：Marketing Plan
建议动作：确认快闪店时间、地点、SKU、目标销量、物料需求、预算
提醒：1 个工作日内收集计划详情
后续触发：活动结束后 7 天收集复盘数据
```

### 9.5 投放无效

输入：

```text
墨西哥客户说广告投入后销量没有明显增长。
```

输出：

```text
事件：Low Sales Issue
风险：Marketing Ineffective
建议动作：要求客户提供投放渠道、预算、素材、点击、转化、同期价格和库存
提醒：2 个工作日内收集投放复盘信息
```

## 10. 用户确认体验

AI 不确定时，不要问一长串问题。只问完成写入所需的最少问题。

示例：

```text
我识别到这条记录可能属于以下项目：

1. Saudi Distributor - Product A - Sample
2. Saudi Distributor - Product B - Quotation

请选择项目，或输入新项目名称。
```

如果只缺产品：

```text
这条记录已经匹配到 Saudi Distributor，但产品不确定。
请选择：Product A / Product B / 暂不指定
```

## 11. 写入策略

| 数据 | 自动写入 | 条件 |
|---|---|---|
| Activity 原文 | 是 | 永远保存 |
| AI Parse Result | 是 | 永远保存 |
| Task | 条件写入 | 客户和项目置信度足够 |
| Reminder | 条件写入 | 任务已创建或规则明确 |
| Project Stage | 谨慎写入 | V1 默认需要用户确认 |
| Risk Event | 条件写入 | 规则明确或风险等级高 |
| Knowledge Item | 可写入待复核 | 低风险摘要可自动生成 |

## 12. Prompt 约束

AI 解析器应遵守：

- 不确定就返回 candidates，不要编造。
- 保留原文，不要改写覆盖。
- 不要把建议当成事实。
- 所有日期必须标准化，并保留原始表达。
- 相对时间必须基于 Activity Time 计算。
- 客户、项目、产品必须来自候选集，除非明确标记为 New Candidate。
- 阶段更新只给建议，由规则和用户确认落库。
- 输出必须是可校验 JSON。

## 13. 学习闭环

每次用户编辑 AI 结果，都保存为训练信号：

- 原 AI 结果。
- 用户改了什么。
- 为什么改。
- 最终确认结果。

未来可以用于：

- 提高客户匹配准确率。
- 调整阶段判断。
- 调整跟进周期。
- 形成个人 BD 操作偏好。

