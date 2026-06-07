import { prisma } from "../../src/config/db.js";

export async function resetMutableData() {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      audit_logs,
      invitations,
      sessions,
      memberships,
      organizations,
      users
    RESTART IDENTITY CASCADE
  `);
}

export async function getRoleId(name: string) {
  const role = await prisma.role.findUniqueOrThrow({
    where: { name },
    select: { id: true },
  });
  return role.id;
}

export async function addMembership(
  userId: string,
  orgId: string,
  roleName: string
) {
  const roleId = await getRoleId(roleName);
  return prisma.membership.create({
    data: { userId, orgId, roleId },
  });
}
