-- CreateEnum
CREATE TYPE "session_revoked_reason" AS ENUM ('ROTATED', 'LOGOUT', 'THEFT_RESPONSE');

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN "revoked_reason" "session_revoked_reason";

-- Backfill existing revoked rows (pre-migration rows cannot distinguish logout vs rotate)
UPDATE "sessions"
SET "revoked_reason" = 'ROTATED'
WHERE "revoked_at" IS NOT NULL AND "revoked_reason" IS NULL;
