import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../config/db.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
import {
  generateRefreshToken,
  hashRefreshToken,
  refreshExpiresAt,
} from "../../utils/tokens.js";
import type { CreateInvitationInput } from "./invitations.dto.js";
import { logAuditEvent } from "../../utils/audit.js";

const INVALID_INVITATION = "Invalid or expired invitation";

function handleUniqueConstraintError(err: unknown): never {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    if (err.meta?.modelName === "Invitation") {
      throw new AppError(
        409,
        "CONFLICT",
        "A pending invitation for this email already exists"
      );
    }

    if (err.meta?.modelName === "Membership") {
      throw new AppError(
        409,
        "CONFLICT",
        "You are already a member of this organization"
      );
    }
  }

  throw err;
}

export async function createInvitation(
  orgId: string,
  actorId: string,
  input: CreateInvitationInput
) {
  const role = await prisma.role.findUnique({
    where: { id: input.roleId },
    select: { id: true },
  });

  if (!role) {
    throw new AppError(400, "BAD_REQUEST", "Invalid role ID");
  }

  const token = generateRefreshToken();
  const tokenHash = hashRefreshToken(token);
  const expiresAt = refreshExpiresAt(env.inviteExpiresIn);
  const email = input.email.toLowerCase();

  try {
    const invitation = await prisma.invitation.create({
      data: {
        orgId,
        email,
        roleId: input.roleId,
        tokenHash,
        expiresAt,
      },
      select: {
        id: true,
        expiresAt: true,
      },
    });

    // MVP only: return raw token because there is no email delivery yet.
    // In production, send the token via email and never expose it in the API response.
    await logAuditEvent({
      orgId,
      actorId,
      action: "invitation.created",
      targetType: "invitation",
      targetId: invitation.id,
      metadata: { email, roleId: input.roleId },
    });

    return { invitation, token };
  } catch (err) {
    handleUniqueConstraintError(err);
  }
}

export async function acceptInvitation(
  userId: string,
  userEmail: string,
  token: string
) {
  const tokenHash = hashRefreshToken(token);

  const invitation = await prisma.invitation.findFirst({
    where: { tokenHash },
    select: {
      id: true,
      orgId: true,
      roleId: true,
      email: true,
      expiresAt: true,
      acceptedAt: true,
    },
  });

  if (!invitation || invitation.acceptedAt) {
    throw new AppError(400, "BAD_REQUEST", INVALID_INVITATION);
  }

  if (invitation.expiresAt < new Date()) {
    throw new AppError(400, "BAD_REQUEST", INVALID_INVITATION);
  }

  if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
    throw new AppError(
      400,
      "BAD_REQUEST",
      "Invitation email does not match your account"
    );
  }

  try {
    const membership = await prisma.$transaction(async (tx) => {
      const created = await tx.membership.create({
        data: {
          userId,
          orgId: invitation.orgId,
          roleId: invitation.roleId,
        },
        select: {
          id: true,
          userId: true,
          orgId: true,
          roleId: true,
          createdAt: true,
          role: { select: { id: true, name: true } },
        },
      });

      await tx.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });

      return created;
    });

    await logAuditEvent({
      orgId: invitation.orgId,
      actorId: userId,
      action: "invitation.accepted",
      targetType: "membership",
      targetId: membership.id,
      metadata: { invitationId: invitation.id },
    });

    return membership;
  } catch (err) {
    handleUniqueConstraintError(err);
  }
}
