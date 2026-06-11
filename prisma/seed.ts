import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

const ROLES = ["owner", "admin", "member", "viewer"] as const;

const PERMISSIONS = [
  "users.read",
  "users.invite",
  "projects.write",
  "billing.read",
] as const;

const ROLE_PERMISSION_MAP: Record<
  (typeof ROLES)[number],
  (typeof PERMISSIONS)[number][]
> = {
  owner: [...PERMISSIONS],
  admin: ["users.read", "users.invite", "projects.write"],
  member: ["users.read", "projects.write"],
  viewer: ["users.read"],
};

async function main() {
  const permissionRecords = await Promise.all(
    PERMISSIONS.map((key) =>
      prisma.permission.upsert({
        where: { key },
        update: {},
        create: { key },
      })
    )
  );

  const permissionByKey = Object.fromEntries(
    permissionRecords.map((p) => [p.key, p])
  );

  for (const roleName of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName },
    });

    const permissionKeys = ROLE_PERMISSION_MAP[roleName];

    await prisma.rolePermission.deleteMany({
      where: { roleId: role.id },
    });

    await prisma.rolePermission.createMany({
      data: permissionKeys.map((key) => ({
        roleId: role.id,
        permissionId: permissionByKey[key].id,
      })),
      skipDuplicates: true,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
