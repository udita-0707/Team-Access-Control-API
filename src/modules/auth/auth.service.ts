import argon2 from "argon2";
import { SessionRevokedReason } from "../../generated/prisma/client.js";
import { prisma } from "../../config/db.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
import {
  generateRefreshToken,
  hashRefreshToken,
  refreshExpiresAt,
} from "../../utils/tokens.js";
import { issueAuthTokens, signAccessToken } from "./auth.tokens.js";
import type { LoginInput, SignupInput } from "./auth.dto.js";
import { logAuditEvent } from "../../utils/audit.js";

const DUMMY_PASSWORD_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$i/CtalMeXAqi0iyr6uRVJQ$JPUiYsxpeGbqhmlbS+4ucnOmRv73+Ltx3IZqRngyUjU";

const USER_PUBLIC_SELECT = { id: true, email: true } as const;

const ARGON2_OPTIONS = { type: argon2.argon2id } as const;

const REFRESH_TOKEN_ERROR = "Invalid or expired refresh token";

async function revokeAllActiveSessions(userId: string) {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: {
      revokedAt: new Date(),
      revokedReason: SessionRevokedReason.THEFT_RESPONSE,
    },
  });
}

export async function signup(input: SignupInput) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      409,
      "CONFLICT",
      "An account with this email already exists"
    );
  }

  const passwordHash = await argon2.hash(input.password, ARGON2_OPTIONS);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
    },
    select: USER_PUBLIC_SELECT,
  });

  const tokens = await issueAuthTokens(user);

  return { user, ...tokens };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, email: true, passwordHash: true },
  });

  const hashToVerify = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const valid = await argon2.verify(hashToVerify, input.password);

  if (!user || !valid) {
    throw new AppError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  const tokens = await issueAuthTokens({ id: user.id, email: user.email });

  await logAuditEvent({
    orgId: null,
    actorId: user.id,
    action: "user.login",
    targetType: "user",
    targetId: user.id,
  });

  return {
    user: { id: user.id, email: user.email },
    ...tokens,
  };
}

export async function refresh(refreshToken: string) {
  const refreshTokenHash = hashRefreshToken(refreshToken);

  const session = await prisma.session.findFirst({
    where: { refreshTokenHash },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      revokedAt: true,
      revokedReason: true,
      user: { select: { id: true, email: true } },
    },
  });

  if (!session) {
    throw new AppError(401, "UNAUTHORIZED", REFRESH_TOKEN_ERROR);
  }

  if (session.revokedAt) {
    if (session.revokedReason === SessionRevokedReason.ROTATED) {
      await revokeAllActiveSessions(session.userId);
    }
    throw new AppError(401, "UNAUTHORIZED", REFRESH_TOKEN_ERROR);
  }

  if (session.expiresAt < new Date()) {
    throw new AppError(401, "UNAUTHORIZED", REFRESH_TOKEN_ERROR);
  }

  const newRefreshToken = generateRefreshToken();
  const newRefreshTokenHash = hashRefreshToken(newRefreshToken);
  const expiresAt = refreshExpiresAt(env.jwtRefreshExpiresIn);

  await prisma.$transaction([
    prisma.session.update({
      where: { id: session.id },
      data: {
        revokedAt: new Date(),
        revokedReason: SessionRevokedReason.ROTATED,
      },
    }),
    prisma.session.create({
      data: {
        userId: session.userId,
        refreshTokenHash: newRefreshTokenHash,
        expiresAt,
      },
    }),
  ]);

  const accessToken = signAccessToken({
    id: session.user.id,
    email: session.user.email,
  });

  return {
    user: { id: session.user.id, email: session.user.email },
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logout(refreshToken: string) {
  const refreshTokenHash = hashRefreshToken(refreshToken);

  await prisma.session.updateMany({
    where: { refreshTokenHash, revokedAt: null },
    data: {
      revokedAt: new Date(),
      revokedReason: SessionRevokedReason.LOGOUT,
    },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: USER_PUBLIC_SELECT,
  });

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired token");
  }

  return user;
}
