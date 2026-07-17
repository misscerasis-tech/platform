import { setTimeout as sleep } from "node:timers/promises";
import { runDueJobs } from "../lib/agent/scheduler.ts";

const intervalMs = Number(process.env.AGENT_LOOP_INTERVAL_MS ?? 60_000);
console.log(`Agent loop started. interval=${intervalMs}ms`);

while (true) {
  try {
    const results = await runDueJobs({ limit: 10 });
    if (results.length) console.log(JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
  } catch (error) {
    console.error(error);
  }
  await sleep(intervalMs);
}
