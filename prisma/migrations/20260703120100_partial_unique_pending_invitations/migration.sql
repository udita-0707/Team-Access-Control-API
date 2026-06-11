-- Partial unique: one pending invite per (org_id, email)
CREATE UNIQUE INDEX "invitations_org_id_email_pending_unique"
ON "invitations" ("org_id", "email")
WHERE "accepted_at" IS NULL;
