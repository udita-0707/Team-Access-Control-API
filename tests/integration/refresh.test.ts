import { describe, expect, it } from "@jest/globals";
import { prisma } from "../../src/config/db.js";
import { hashRefreshToken } from "../../src/utils/tokens.js";
import { api, signup } from "../helpers/api.js";
import { uniqueEmail } from "../helpers/api.js";

describe("Refresh token rotation", () => {
  it("rotates refresh token on successful refresh", async () => {
    const email = uniqueEmail("refresh");
    const { refreshToken: originalRefresh } = await signup(email);

    const refreshRes = await api()
      .post("/auth/refresh")
      .send({ refreshToken: originalRefresh });

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.refreshToken).not.toBe(originalRefresh);
    expect(refreshRes.body.accessToken).toEqual(expect.any(String));

    const oldSession = await prisma.session.findFirst({
      where: { refreshTokenHash: hashRefreshToken(originalRefresh) },
    });
    expect(oldSession?.revokedAt).not.toBeNull();
    expect(oldSession?.revokedReason).toBe("ROTATED");
  });

  it("reused rotated token triggers global session revoke", async () => {
    const email = uniqueEmail("rotated-reuse");
    const first = await signup(email);

    const rotated = await api()
      .post("/auth/refresh")
      .send({ refreshToken: first.refreshToken })
      .expect(200);

    const secondLogin = await api()
      .post("/auth/login")
      .send({ email, password: "password123" })
      .expect(200);

    const reuse = await api()
      .post("/auth/refresh")
      .send({ refreshToken: first.refreshToken });

    expect(reuse.status).toBe(401);

    const stillValid = await api()
      .post("/auth/refresh")
      .send({ refreshToken: rotated.body.refreshToken });

    expect(stillValid.status).toBe(401);

    const stillValidSecond = await api()
      .post("/auth/refresh")
      .send({ refreshToken: secondLogin.body.refreshToken });

    expect(stillValidSecond.status).toBe(401);

    const activeSessions = await prisma.session.count({
      where: { userId: first.user.id, revokedAt: null },
    });
    expect(activeSessions).toBe(0);
  });

  it("reused logout-revoked token does not cascade to other sessions", async () => {
    const email = uniqueEmail("logout-reuse");
    await signup(email);

    const sessionA = await api()
      .post("/auth/login")
      .send({ email, password: "password123" })
      .expect(200);

    const sessionB = await api()
      .post("/auth/login")
      .send({ email, password: "password123" })
      .expect(200);

    await api()
      .post("/auth/logout")
      .send({ refreshToken: sessionA.body.refreshToken })
      .expect(204);

    const reuseLogout = await api()
      .post("/auth/refresh")
      .send({ refreshToken: sessionA.body.refreshToken });

    expect(reuseLogout.status).toBe(401);

    const sessionBStillWorks = await api()
      .post("/auth/refresh")
      .send({ refreshToken: sessionB.body.refreshToken });

    expect(sessionBStillWorks.status).toBe(200);
    expect(sessionBStillWorks.body.refreshToken).toEqual(expect.any(String));
  });
});
