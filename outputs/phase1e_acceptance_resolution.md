# Phase 1E 验收反馈处理追踪

日期：2026-07-17

目标版本：`v0.6.1-acceptance-ux-fixes`

本轮目标不是新增大型 Agent 能力，而是把已存在能力修到“看得懂、点得动、可信、可继续真实验收”。

## 总体状态

| 反馈类型 | 状态 | 说明 |
| --- | --- | --- |
| 首页信息架构 | verified | 快速记录、本次解析结果、今日必须处理、AI 主动建议已拆分 |
| 任务闭环 | fixed | 任务明细、完成追问、延后、工作流更新已补齐核心路径 |
| 推荐卡片 | verified | 首页不再以订单号做主表达，动作词和最晚时间更突出 |
| 搜索与点击详情 | fixed | 全局搜索和主要模块详情 Drawer 已实现 |
| 实体原始称呼 | verified | 未匹配联系人会保留“邹总”等原始称呼 |
| 市场可信度 | fixed | 已增加可信状态、来源字段、Demo/Mock 标识；真实抓取 deferred |
| 飞书提醒 | fixed | Adapter 设置状态和 Mock 测试已补齐；真实连接 deferred |
| 浏览器插件 | verified | 插件本体存在并完成 build；是否已安装在用户浏览器中仍未知 |

## 逐条反馈处理

| ID | 原反馈 | 修复方式 | 修改文件 | 验证方法 | 当前状态 | 未完成原因 |
| --- | --- | --- | --- | --- | --- | --- |
| P0-1 | 顶部搜索框不能真正使用 | 实现客户端全局搜索，覆盖客户、联系人、任务、订单、会议、工作流、原始输入、市场事件和知识；无结果可创建候选实体 | `components/dashboard.tsx`, `app/globals.css` | 页面输入“韩国客户”“150台”“邹总”可看到分组结果并打开详情 | fixed | 后续可升级为服务端全文搜索 |
| P0-2 | 今日必须处理不够明显 | 首页置顶新增“今日必须处理”，按逾期、硬截止、关键流程阻塞和高风险排序 | `components/dashboard.tsx`, `app/globals.css` | 首页首屏可见，并可执行完成、延后、编辑、详情 | verified | 无 |
| P0-3 | 首页只显示数据库任务数量，没有明细 | 新增任务工作台和分类筛选：今日必须、建议、逾期、等待客户、等待内部、已延后、已完成、全部 | `components/dashboard.tsx`, `app/globals.css` | 点击分类后列表变化，任务可打开详情 | fixed | 后续可拆成独立任务页 |
| P0-4 | AI 快速记录与系统输出混在一起 | 快速记录只作为用户输入区；本次解析结果单独展示原始输入、实体、动作、待确认、置信度和撤销入口 | `components/dashboard.tsx` | 提交后输入框清空，解析结果进入独立区域 | verified | 无 |
| P0-5 | 示例输入像已有任务 | 示例移动到折叠的“查看输入示例”，不再作为任务标签展示 | `components/dashboard.tsx`, `app/globals.css` | 页面默认不展示示例标签 | verified | 无 |
| P0-6 | 待确认中心出现“待确认联系人” | Entity Resolver 增加中文称呼抽取；会议工作流保留原始 mention；UI 对历史占位做显示修正 | `lib/workflow/entity-resolver.ts`, `lib/workflow/engine.ts`, `components/dashboard.tsx`, `lib/workflow/engine.test.ts` | API smoke：输入“下周联系邹总”后生成“确认与 邹总 的会议时间” | verified | 历史旧数据仍保留原记录，页面显示层会尽量还原 |
| P0-7 | 推荐卡片暴露订单号 | 首页推荐卡改用自然语言表达，例如“付款后需要安排 300 台订单发货”；订单号只留在详情高级信息 | `components/dashboard.tsx` | 首页推荐不以 `ORD-...` 作为主表达 | verified | 无 |
| P0-8 | 推荐卡信息密度太高 | 推荐卡改为短标题、动作词、最晚时间；原因、风险、依据用小字层级展示 | `components/dashboard.tsx`, `app/globals.css` | 首页推荐卡首屏能直接看到动作 | verified | 无 |
| P0-9 | “接受建议”和“创建任务”区别不清楚 | 推荐按钮改成更明确动作：接受建议、创建任务、已完成、尚未完成、延后、判断不准确等，并记录反馈 | `components/dashboard.tsx`, `lib/agent/recommendations.ts` | 点击“判断不准确”写入审计日志并关闭推荐 | fixed | 后续可进一步根据每类推荐定制按钮文案 |
| P0-10 | 脉冲、项目地图、日历、知识等不可点击 | 主要模块统一接入详情 Drawer，点击后显示关联对象、来源、状态、下一步 | `components/dashboard.tsx`, `app/globals.css` | 点击模块卡片、KPI、日历、知识、Activity、项目地图均有详情 | fixed | 后续可拆为独立页面 |
| P1-M1 | 市场日历不能用泛化示例冒充真实信息 | Market Event 增加可信状态和 Demo/Mock 标识；没有真实来源不得显示“已验证” | `lib/types.ts`, `lib/db/workspace.ts`, `components/dashboard.tsx` | 页面显示“演示数据 / Mock / 待验证”等标签 | fixed | 真实联网抓取未在本轮实现 |
| P1-M2 | 沙特、墨西哥节点需要来源和更新时间 | 市场详情增加来源名称、来源链接、发布日期、抓取时间、验证时间、有效期、置信度 | `lib/types.ts`, `lib/db/workspace.ts`, `components/dashboard.tsx` | 打开市场节点详情可看到来源字段 | fixed | Demo 数据来源为内部种子，不是外部验证 |
| P1-M3 | 市场情报需要真实抓取/验证 | 系统状态中心清楚标记 Market Research 为 Mock/Disabled；数据层已预留可信状态 | `lib/types.ts`, `lib/seed.ts`, `lib/db/workspace.ts`, `components/dashboard.tsx` | 系统状态显示“市场情报：待接入/Mock” | deferred | 缺少真实搜索源、抓取策略和 API 配置 |
| P1-M4 | 知识沉淀需要说明来源并补充 AI 市场动态 | Knowledge Item 增加来源、可信度、Demo/Mock、国家、产品和状态展示 | `lib/types.ts`, `lib/db/workspace.ts`, `components/dashboard.tsx` | 知识卡片可打开详情，显示来源和可信状态 | fixed | 实时 AI 市场动态抓取 deferred |
| P1-M5 | 任务提醒需要接入飞书 | 保留 Feishu Adapter，新增测试 API 和系统状态展示；无密钥时可 Mock 发送 | `.env.example`, `app/api/feishu/test/route.ts`, `components/dashboard.tsx` | `POST /api/feishu/test` 返回 Mock 测试卡片 | fixed | 真实飞书连接需要用户提供 App ID、Secret、Webhook、订阅配置 |
| P1-C1 | 客户管理需要图表视图 | 客户经营视图增加横向柱状图，展示任务、风险、待付款和待发货排行 | `components/dashboard.tsx`, `app/globals.css` | 客户区可看到客户排行条形图 | fixed | 漏斗图、堆叠条形图可在后续版本扩展 |
| P1-C2 | 地区运输周期应影响预警阈值 | 详情与任务保留国家、订单、发货状态；状态文档记录为下一步规则化项 | `components/dashboard.tsx`, `outputs/v0.6.1_status.md` | 当前不会把不同国家混成同一说明 | deferred | 需要国家级物流 lead time 配置和节假日日历 |
| P1-C3 | 客户详情活跃工作流要与任务联通 | 客户详情 Drawer 显示关联任务、订单、会议、工作流、待确认和最近事件 | `components/dashboard.tsx` | 点击客户后可看到关联业务对象 | fixed | 后续可拆为完整客户详情页 |
| P1-C4 | 产品信息需要编辑入口 | 订单和客户详情可查看产品信息；文档中明确产品编辑仍待完善 | `components/dashboard.tsx`, `outputs/v0.6.1_status.md` | 产品能被搜索和查看 | deferred | 本轮不新增完整产品管理 CRUD |
| P2-1 | Activity Timeline 定位不清 | 首页缩小为审计回溯入口，详情说明原始输入、AI 解析、自动动作和人工修改 | `components/dashboard.tsx` | 点击 Activity 可查看事件详情 | fixed | 无 |
| P2-2 | 项目地图定位不清 | 项目地图改为当前运营面入口，可点击查看项目、风险、任务和下一步 | `components/dashboard.tsx` | 项目地图条目可打开详情 | fixed | 后续可增加筛选和地图/泳道视图 |

## 本轮新增验证

- `npm run typecheck`
- `npm run test`
- `npm run lint`
- `npm run build`
- `npm run db:generate`
- `npm run db:seed`
- `npm run db:migrate`
- `npm run plugin:build`
- API smoke：`/api/business-events`
- API smoke：`/api/business-events/undo`
- API smoke：`/api/feishu/test`
- API smoke：`/api/scheduler/tick`
- 本地页面健康检查：`http://localhost:3000` 可访问，SSR/接口返回正常；本轮最后一次内置浏览器可视复查被浏览器安全策略限制，未继续绕路操作。

## 仍需下一阶段处理

1. 真实市场情报抓取和来源验证。
2. 飞书真实 App、Webhook、卡片回调和提醒目标配置。
3. 国家物流周期、工作日和节假日对预警阈值的影响。
4. 产品管理完整编辑页。
5. 将详情 Drawer 中的高频对象升级为独立页面。
6. 浏览器插件安装状态无法由 Web App 自动判断，仍需用户在 Chrome/Edge 开发者模式加载。
