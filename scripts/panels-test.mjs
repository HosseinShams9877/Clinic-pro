import { spawnSync } from "node:child_process";

const env = { ...process.env, DATABASE_URL: "file:./test.db" };
for (const args of [
  ["scripts/panels-db.mjs", "generate"],
  ["scripts/panels-db.mjs", "migrate"],
  ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
