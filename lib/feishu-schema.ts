export const feishuTables = [
  {
    name: "Projects",
    primaryField: "Project Name",
    fields: [
      ["Project ID", "Text"],
      ["Project Name", "Text"],
      ["Customer", "Link"],
      ["Country", "Link"],
      ["Product", "Link"],
      ["Project Type", "Single Select"],
      ["Current Stage", "Single Select"],
      ["Stage Status", "Single Select"],
      ["Priority", "Single Select"],
      ["Owner", "User"],
      ["Health Score", "Number"],
      ["Health Level", "Single Select"],
      ["Risk Level", "Single Select"],
      ["Next Action", "Text"],
      ["Next Action Due", "DateTime"],
      ["Last Activity At", "DateTime"],
      ["Expected Value", "Number"],
      ["AI Summary", "Long Text"]
    ]
  },
  {
    name: "Activities",
    primaryField: "Raw Text",
    fields: [
      ["Activity ID", "Text"],
      ["Raw Text", "Long Text"],
      ["Source Channel", "Single Select"],
      ["Activity Time", "DateTime"],
      ["Customer", "Link"],
      ["Project", "Link"],
      ["Product", "Link"],
      ["Event Type", "Single Select"],
      ["AI Confidence", "Number"],
      ["Needs Confirmation", "Checkbox"],
      ["Created Tasks", "Link"]
    ]
  },
  {
    name: "Tasks",
    primaryField: "Task Name",
    fields: [
      ["Task ID", "Text"],
      ["Task Name", "Text"],
      ["Related Project", "Link"],
      ["Task Type", "Single Select"],
      ["Status", "Single Select"],
      ["Priority", "Single Select"],
      ["Due Date", "DateTime"],
      ["Deadline Type", "Single Select"],
      ["Reminder Level", "Single Select"],
      ["Trigger Condition", "Long Text"],
      ["AI Recommendation", "Long Text"],
      ["Manual Adjustment", "Long Text"],
      ["Completed Time", "DateTime"]
    ]
  },
  {
    name: "Reminders",
    primaryField: "Reminder Name",
    fields: [
      ["Reminder ID", "Text"],
      ["Related Task", "Link"],
      ["Related Project", "Link"],
      ["Reminder Name", "Text"],
      ["Reminder Type", "Single Select"],
      ["Reminder Level", "Single Select"],
      ["Trigger Time", "DateTime"],
      ["Repeat Rule", "Text"],
      ["Timezone", "Text"],
      ["Status", "Single Select"]
    ]
  },
  {
    name: "Knowledge Items",
    primaryField: "Title",
    fields: [
      ["Knowledge ID", "Text"],
      ["Title", "Text"],
      ["Knowledge Type", "Single Select"],
      ["Related Project", "Link"],
      ["Related Customer", "Link"],
      ["Related Country", "Link"],
      ["Summary", "Long Text"],
      ["Confidence", "Number"],
      ["Visibility", "Single Select"],
      ["Status", "Single Select"]
    ]
  }
] as const;

export function getFeishuConfigStatus() {
  return {
    hasAppId: Boolean(process.env.FEISHU_APP_ID),
    hasAppSecret: Boolean(process.env.FEISHU_APP_SECRET),
    hasBitableToken: Boolean(process.env.FEISHU_BITABLE_APP_TOKEN),
    hasBotWebhook: Boolean(process.env.FEISHU_BOT_WEBHOOK_URL),
    ready:
      Boolean(process.env.FEISHU_APP_ID) &&
      Boolean(process.env.FEISHU_APP_SECRET) &&
      Boolean(process.env.FEISHU_BITABLE_APP_TOKEN) &&
      Boolean(process.env.FEISHU_BOT_WEBHOOK_URL)
  };
}

