import { prisma } from "../../config/db.js";
import { logAuditEvent } from "../../utils/audit.js";

export async function createOrg(userId: string, name: string) {
  const ownerRole = await prisma.role.findUniqueOrThrow({
    where: { name: "owner" },
    select: { id: true },
  });

  const org = await prisma.$transaction(async (tx) => {
    const createdOrg = await tx.organization.create({
      data: { name, ownerId: userId },
      select: {
        id: true,
        name: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.membership.create({
      data: {
        userId,
        orgId: createdOrg.id,
        roleId: ownerRole.id,
      },
    });

    return createdOrg;
  });

  await logAuditEvent({
    orgId: org.id,
    actorId: userId,
    action: "org.created",
    targetType: "organization",
    targetId: org.id,
  });

  return org;
}
