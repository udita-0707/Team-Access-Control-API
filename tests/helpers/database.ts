import { execSync } from "node:child_process";
import pg from "pg";

const TEST_DB_NAME = "team_access_control_test";

export async function ensureTestDatabase() {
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
}

export function migrateAndSeed() {
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: process.env,
  });
  execSync("npx tsx prisma/seed.ts", {
    stdio: "inherit",
    env: process.env,
  });
}
