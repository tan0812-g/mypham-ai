import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "server/package.json"));
require("dotenv").config({ path: join(root, "server/.env") });
const mysql = require("mysql2/promise");
const database = `mpai_test_${process.pid}`;
const tempDirectory = await mkdtemp(join(tmpdir(), "mpai-test-"));
const cli = process.env.MYSQL_CLI || (process.platform === "darwin" ? "/Applications/XAMPP/xamppfiles/bin/mysql" : "mysql");
const connection = await mysql.createConnection({ host: process.env.DB_HOST || "127.0.0.1", port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER || "root", password: process.env.DB_PASSWORD || "" });
let created = false;
try {
  await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  created = true;
  const args = ["-h", process.env.DB_HOST || "127.0.0.1", "-P", String(process.env.DB_PORT || 3306), "-u", process.env.DB_USER || "root", database];
  const env = { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD || "" };
  for (const sqlFile of ["database/mypham_ai.sql", "database/migrations/2026-11-27-staff-permissions.sql"]) {
    const input = await readFile(join(root, sqlFile));
    const imported = spawnSync(cli, args, { input, env, encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
    if (imported.status !== 0) throw new Error(`Không import được ${sqlFile}: ${imported.stderr || imported.error?.message}`);
  }
  for (const file of ["server/integration/isolatedFlows.mjs", "client/tests/browserFlows.mjs"]) {
    const result = spawnSync(process.execPath, ["--test", join(root, file)], {
      cwd: tempDirectory, encoding: "utf8", env: { ...process.env, DB_NAME: database, TEST_DB_ISOLATED: "1", CLIENT_ORIGIN: "http://127.0.0.1:5179" }, maxBuffer: 10 * 1024 * 1024,
    });
    process.stdout.write(result.stdout || "");
    process.stderr.write(result.stderr || "");
    if (result.status !== 0) process.exitCode = result.status || 1;
  }
} finally {
  if (created) await connection.query(`DROP DATABASE \`${database}\``);
  await connection.end();
  await rm(tempDirectory, { recursive: true, force: true });
}
