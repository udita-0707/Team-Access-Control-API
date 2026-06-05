import { prisma } from "../../config/db.js";

export async function listOrgMemberships(orgId: string) {
  return prisma.membership.findMany({
    where: { orgId },
    select: {
      id: true,
      userId: true,
      orgId: true,
      roleId: true,
      createdAt: true,
      user: { select: { id: true, email: true } },
      role: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}
