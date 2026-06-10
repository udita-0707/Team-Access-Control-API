import { describe, expect, it } from "@jest/globals";
import { api, authHeader, signup, uniqueEmail } from "../helpers/api.js";

describe("Sessions", () => {
  it("lists only the caller's active sessions", async () => {
    const userA = await signup(uniqueEmail("session-a"));
    const userB = await signup(uniqueEmail("session-b"));

    await api()
      .post("/auth/login")
      .send({ email: userA.user.email, password: "password123" })
      .expect(200);

    const listA = await api()
      .get("/sessions")
      .set(authHeader(userA.accessToken))
      .expect(200);

    const listB = await api()
      .get("/sessions")
      .set(authHeader(userB.accessToken))
      .expect(200);

    expect(listA.body.sessions.length).toBeGreaterThanOrEqual(1);
    expect(listB.body.sessions.length).toBeGreaterThanOrEqual(1);

    for (const session of listA.body.sessions) {
      expect(session.id).toEqual(expect.any(String));
    }

    const bSessionId = listB.body.sessions[0].id;
    expect(listA.body.sessions.some((s: { id: string }) => s.id === bSessionId)).toBe(
      false
    );
  });

  it("returns 404 when deleting another user's session", async () => {
    const userA = await signup(uniqueEmail("revoke-a"));
    const userB = await signup(uniqueEmail("revoke-b"));

    const listB = await api()
      .get("/sessions")
      .set(authHeader(userB.accessToken))
      .expect(200);

    const otherSessionId = listB.body.sessions[0].id;

    const res = await api()
      .delete(`/sessions/${otherSessionId}`)
      .set(authHeader(userA.accessToken));

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe("Session not found");
  });
});
