import { SessionRevokedReason } from "../../generated/prisma/client.js";
import { prisma } from "../../config/db.js";
import { AppError } from "../../utils/errors.js";
import { logAuditEvent } from "../../utils/audit.js";

const SESSION_NOT_FOUND = "Session not found";

export async function listActiveSessions(userId: string) {
  return prisma.session.findMany({
    where: {
      userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      createdAt: true,
      expiresAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function revokeSession(userId: string, sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { userId: true, revokedAt: true },
  });

  if (!session || session.userId !== userId) {
    throw new AppError(404, "NOT_FOUND", SESSION_NOT_FOUND);
  }

  if (session.revokedAt) {
    return;
  }

  await prisma.session.update({
    where: { id: sessionId },
    data: {
      revokedAt: new Date(),
      revokedReason: SessionRevokedReason.LOGOUT,
    },
  });

  await logAuditEvent({
    orgId: null,
    actorId: userId,
    action: "session.revoked",
    targetType: "session",
    targetId: sessionId,
  });
}
