import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { realSend?: boolean; cardType?: "reminder" | "callback" };
  const configured = Boolean(process.env.FEISHU_APP_ID && process.env.FEISHU_APP_SECRET && process.env.FEISHU_BOT_WEBHOOK_URL);

  if (!configured || !body.realSend) {
    return NextResponse.json({
      mode: "mock",
      message: "飞书尚未配置，当前使用 Mock 模式。",
      card: buildMockReminderCard(body.cardType ?? "reminder")
    });
  }

  const response = await fetch(process.env.FEISHU_BOT_WEBHOOK_URL!, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      msg_type: "text",
      content: {
        text: "BD OS 测试提醒：这是一条来自本地工作台的飞书连接测试。"
      }
    })
  });

  return NextResponse.json({
    mode: "live",
    ok: response.ok,
    status: response.status,
    message: response.ok ? "测试提醒已发送。" : "飞书测试发送失败，请检查 Webhook 配置。"
  });
}

function buildMockReminderCard(cardType: "reminder" | "callback") {
  return {
    title: cardType === "callback" ? "Mock 回调：3 天后提醒" : "Mock 提醒：今天确认韩国订单发货",
    actions: ["已完成", "尚未完成", "3 天后提醒", "查看详情"],
    target: process.env.FEISHU_DEFAULT_TARGET || "未配置默认提醒目标",
    createdAt: new Date().toISOString()
  };
}
