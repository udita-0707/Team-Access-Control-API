import jwt, { type SignOptions } from "jsonwebtoken";
import { prisma } from "../../config/db.js";
import { env } from "../../config/env.js";
import {
  generateRefreshToken,
  hashRefreshToken,
  refreshExpiresAt,
} from "../../utils/tokens.js";

export type AuthUser = { id: string; email: string };

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export function signAccessToken(user: AuthUser): string {
  const options: SignOptions = {
    expiresIn: env.jwtAccessExpiresIn as SignOptions["expiresIn"],
  };

  return jwt.sign(
    { sub: user.id, email: user.email },
    env.jwtAccessSecret,
    options
  );
}

export async function issueAuthTokens(user: AuthUser): Promise<AuthTokens> {
  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash,
      expiresAt: refreshExpiresAt(env.jwtRefreshExpiresIn),
    },
  });

  return { accessToken, refreshToken };
}
