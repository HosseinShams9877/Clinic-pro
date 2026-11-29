import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [command = "generate"] = process.argv.slice(2);
const databaseUrl = process.env.DATABASE_URL ?? "file:./panels-dev.db";
const sqlite = databaseUrl.startsWith("file:");
if (!sqlite && !/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
  throw new Error("DATABASE_URL must be a SQLite file: URL or a PostgreSQL URL.");
}
const source = "prisma/schema.prisma";
const generated = "prisma/schema.generated.prisma";
const migrationSchema = "prisma/sqlite/schema.generated.prisma";

let schema = source;
let url = databaseUrl;
if (sqlite) {
  const contents = readFileSync(source, "utf8").replace('provider = "postgresql"', 'provider = "sqlite"');
  writeFileSync(generated, contents);
  schema = generated;
  if (command === "migrate") {
    mkdirSync("prisma/sqlite", { recursive: true });
    copyFileSync(generated, migrationSchema);
    schema = migrationSchema;
    url = "file:" + path.resolve("prisma", databaseUrl.slice(5)).replaceAll("\\", "/");
  }
}

const args = command === "migrate" ? ["migrate", "deploy"] : command === "generate" ? ["generate"] : ["db", command];
const result = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", ...args, "--schema", schema], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
