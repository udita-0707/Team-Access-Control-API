import type { RequestHandler } from "express";
import { prisma } from "../config/db.js";
import { AppError } from "../utils/errors.js";

const FORBIDDEN_MESSAGE = "Insufficient permissions";

export function requirePermission(permissionKey: string): RequestHandler {
  return async (req, _res, next) => {
    try {
      const orgId = req.params.orgId;
      const userId = req.user?.userId;

      if (!orgId || !userId) {
        return next(new AppError(403, "FORBIDDEN", FORBIDDEN_MESSAGE));
      }

      const membership = await prisma.membership.findUnique({
        where: { userId_orgId: { userId, orgId } },
        select: {
          userId: true,
          orgId: true,
          roleId: true,
          role: { select: { name: true } },
        },
      });

      if (!membership) {
        return next(new AppError(403, "FORBIDDEN", FORBIDDEN_MESSAGE));
      }

      const granted = await prisma.rolePermission.findFirst({
        where: {
          roleId: membership.roleId,
          permission: { key: permissionKey },
        },
        select: { roleId: true },
      });

      if (!granted) {
        return next(new AppError(403, "FORBIDDEN", FORBIDDEN_MESSAGE));
      }

      req.membership = {
        userId: membership.userId,
        orgId: membership.orgId,
        roleId: membership.roleId,
        roleName: membership.role.name,
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}
