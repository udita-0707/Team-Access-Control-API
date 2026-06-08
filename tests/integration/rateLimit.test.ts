import { describe, expect, it } from "@jest/globals";
import { api, uniqueEmail } from "../helpers/api.js";

const RATE_LIMIT_IP = "203.0.113.50";

describe("Rate limiting", () => {
  it("returns 429 on the 6th login attempt within the window", async () => {
    const email = uniqueEmail("ratelimit");
    await api()
      .post("/auth/signup")
      .set("X-Forwarded-For", RATE_LIMIT_IP)
      .send({ email, password: "password123" })
      .expect(201);

    const statuses: number[] = [];

    for (let i = 1; i <= 6; i++) {
      const res = await api()
        .post("/auth/login")
        .set("X-Forwarded-For", RATE_LIMIT_IP)
        .send({ email, password: "wrong-password" });

      statuses.push(res.status);
    }

    expect(statuses.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(statuses[5]).toBe(429);
    expect(statuses[5]).not.toBe(401);
  });
});
