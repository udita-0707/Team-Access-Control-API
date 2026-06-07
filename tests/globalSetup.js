import { execSync } from "node:child_process";
import { resolve } from "node:path";
import dotenv from "dotenv";
import pg from "pg";

const TEST_DB_NAME = "team_access_control_test";

export default async function globalSetup() {
  dotenv.config({ path: resolve(process.cwd(), ".env.test"), override: true });

  const adminClient = new pg.Client({
    connectionString:
      process.env.TEST_ADMIN_DATABASE_URL ??
      "postgresql://postgres:postgres@localhost:5432/postgres",
  });

  await adminClient.connect();

  const exists = await adminClient.query(
    "SELECT 1 FROM pg_database WHERE datname = $1",
    [TEST_DB_NAME]
  );

  if (exists.rowCount === 0) {
    await adminClient.query(`CREATE DATABASE ${TEST_DB_NAME}`);
  }

  await adminClient.end();

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: process.env,
  });
  execSync("npx tsx prisma/seed.ts", {
    stdio: "inherit",
    env: process.env,
  });
}
