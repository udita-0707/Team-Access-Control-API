import { prisma } from "../../config/db.js";
import type { ListAuditLogsQuery } from "./audit.dto.js";

export async function listOrgAuditLogs(orgId: string, query: ListAuditLogsQuery) {
  const auditLogs = await prisma.auditLog.findMany({
    where: { orgId },
    select: {
      id: true,
      orgId: true,
      action: true,
      targetType: true,
      targetId: true,
      metadata: true,
      createdAt: true,
      actor: {
        select: {
          id: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: query.limit,
    skip: query.offset,
  });

  return auditLogs;
}
