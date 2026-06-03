import { createHash, randomBytes } from "crypto";

export function generateRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

export function refreshExpiresAt(ttl: string): Date {
  const match = ttl.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid refresh TTL format: ${ttl}`);
  }

  const value = Number(match[1]);
  const unit = match[2];
  const ms = UNIT_MS[unit];

  if (!ms) {
    throw new Error(`Invalid refresh TTL unit: ${unit}`);
  }

  return new Date(Date.now() + value * ms);
}
