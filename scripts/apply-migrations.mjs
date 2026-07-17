import { readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const migrationsDir = join(process.cwd(), "prisma", "migrations");
const files = readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join(migrationsDir, entry.name, "migration.sql"))
  .sort();

for (const file of files) {
  const result = spawnSync("npx", ["prisma", "db", "execute", "--schema", "prisma/schema.prisma", "--file", file], {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit"
  });

  if (result.status !== 0) process.exit(result.status ?? 1);
}

const generate = spawnSync("npx", ["prisma", "generate"], {
  cwd: process.cwd(),
  env: process.env,
  stdio: "inherit"
});

process.exit(generate.status ?? 0);
