# Phase 1 状态与接入清单

## 1. 当前已完成

- 创建 Next.js 本地工作台。
- 建立核心 TypeScript 数据模型。
- 写入示例国家、客户、产品、项目、任务、风险、市场节点和知识库数据。
- 实现 Today Dashboard：
  - AI Quick Record。
  - Must Do。
  - Week Pulse。
  - Priority Tasks。
  - Risk Center。
  - Waiting。
  - Market Reminders。
  - Knowledge。
  - Project Map。
- 实现 `/api/parse` 自然语言解析接口。
- 实现本地规则解析器：
  - Sample Request。
  - Contract Review。
  - Payment Commitment。
  - Inventory Update。
  - Sales Data。
  - Marketing Plan。
  - Low Sales Issue。
  - Customer Reply。
- 实现 OpenAI 解析适配层：
  - 有 `OPENAI_API_KEY` 且 `USE_OPENAI_PARSER` 不为 `false` 时启用。
  - OpenAI 失败时自动回退本地规则。
- 实现飞书表结构适配草案。
- 添加自动测试，覆盖 5 个核心输入场景。

## 2. 当前验证结果

已通过：

- `npm run test`
- `npm run typecheck`
- `npm run build`
- 本地首页 HTTP 访问
- 本地解析 API 请求

本地服务：

```text
http://localhost:3000
```

## 3. 当前默认数据

国家：

- Saudi Arabia。
- Brazil。
- Mexico。
- Israel。
- Russia。
- United Arab Emirates。

示例项目：

- Russia Distributor - Product A - Distributor Development。
- Israel Partner - Product A - Hebrew Test。
- Saudi Channel Group - Product B - Sample Evaluation。
- Brazil Partner - Product A - Pop-up Campaign。
- Mexico Retail Partner - Product A - Low Sales Recovery。
- UAE Premium Retail - Product C - Retail Channel。

## 4. 真实飞书接入需要的信息

请不要把密钥发在聊天里。后续放进本地 `.env` 即可。

需要：

| 配置 | 用途 |
|---|---|
| `FEISHU_APP_ID` | 飞书自建应用 |
| `FEISHU_APP_SECRET` | 获取飞书访问令牌 |
| `FEISHU_BITABLE_APP_TOKEN` | 目标多维表格 |
| `FEISHU_BOT_WEBHOOK_URL` | 发送提醒和 Briefing |
| `OPENAI_API_KEY` | 启用真实 AI 解析 |
| `OPENAI_MODEL` | 默认 `gpt-5.6` |

还需要确认：

- 使用飞书国内版还是 Lark 海外版。
- 是创建新多维表格，还是连接已有多维表格。
- 机器人提醒发送到私聊还是群。
- 每日 Briefing 时间。
- 是否允许系统自动创建任务。
- 是否允许系统自动修改项目阶段。

## 5. 下一轮建议

Phase 1B：

1. 把解析结果从“预览”变成“确认后写入本地 store”。
2. 增加 Activity、Task、Reminder 本地持久化。
3. 增加 Pending Confirmation 队列。
4. 接入飞书 API 客户端。
5. 创建飞书多维表格 schema 初始化脚本。
6. 发送每日 Briefing 到飞书机器人。

