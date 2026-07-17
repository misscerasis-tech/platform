import { runDueJobs } from "../lib/agent/scheduler.ts";

const results = await runDueJobs({ limit: 10 });
console.log(JSON.stringify({ results }, null, 2));
