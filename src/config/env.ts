import "dotenv/config";

const PRODUCTION_REQUIRED_KEYS = [
  "DATABASE_URL",
  "REDIS_URL",
  "JWT_ACCESS_SECRET",
  "JWT_ACCESS_EXPIRES_IN",
  "JWT_REFRESH_EXPIRES_IN",
  "INVITE_EXPIRES_IN",
] as const;

const CONFIG_ENV_KEYS = [
  "NODE_ENV",
  "PORT",
  ...PRODUCTION_REQUIRED_KEYS,
] as const;

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV ?? "development";
const isProduction = nodeEnv === "production";

if (isProduction) {
  for (const key of PRODUCTION_REQUIRED_KEYS) {
    requireEnv(key);
  }
}

function resolveRedisUrl(): string {
  if (process.env.REDIS_URL) {
    return process.env.REDIS_URL;
  }

  if (isProduction) {
    throw new Error("Missing required environment variable: REDIS_URL");
  }

  return "redis://localhost:6379";
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: requireEnv("DATABASE_URL"),
  redisUrl: resolveRedisUrl(),
  jwtAccessSecret: requireEnv("JWT_ACCESS_SECRET"),
  jwtAccessExpiresIn: requireEnv("JWT_ACCESS_EXPIRES_IN"),
  jwtRefreshExpiresIn: requireEnv("JWT_REFRESH_EXPIRES_IN"),
  inviteExpiresIn: requireEnv("INVITE_EXPIRES_IN"),
};

console.log(
  `[startup] Environment loaded (${env.nodeEnv}): ${CONFIG_ENV_KEYS.join(", ")}`
);
