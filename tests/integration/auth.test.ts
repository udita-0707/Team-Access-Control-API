import { describe, expect, it } from "@jest/globals";
import { api, signup, uniqueEmail } from "../helpers/api.js";

describe("Auth signup and login", () => {
  it("signup succeeds and returns tokens", async () => {
    const email = uniqueEmail("signup");

    const res = await api().post("/auth/signup").send({
      email,
      password: "password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(email);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toEqual(expect.any(String));
  });

  it("rejects duplicate email on signup", async () => {
    const email = uniqueEmail("duplicate");
    await signup(email);

    const res = await api().post("/auth/signup").send({
      email,
      password: "password123",
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("login succeeds with valid credentials", async () => {
    const email = uniqueEmail("login");
    await signup(email);

    const res = await api().post("/auth/login").send({
      email,
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(email);
    expect(res.body.accessToken).toEqual(expect.any(String));
  });

  it("returns identical generic error for wrong password and unknown user", async () => {
    const email = uniqueEmail("known");
    await signup(email);

    const wrongPassword = await api().post("/auth/login").send({
      email,
      password: "wrong-password",
    });

    const unknownUser = await api().post("/auth/login").send({
      email: uniqueEmail("unknown"),
      password: "password123",
    });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownUser.body);
    expect(wrongPassword.body.error.code).toBe("INVALID_CREDENTIALS");
    expect(wrongPassword.body.error.message).toBe("Invalid email or password");
  });
});
