import type { Express } from "express";
import request from "supertest";
import { createApp } from "../../src/app.js";

let app: Express | undefined;

export function getApp() {
  if (!app) {
    app = createApp();
  }
  return app;
}

export function api() {
  return request(getApp());
}

export function authHeader(accessToken: string) {
  return { Authorization: `Bearer ${accessToken}` };
}

export async function signup(
  email: string,
  password = "password123"
): Promise<{ user: { id: string; email: string }; accessToken: string; refreshToken: string }> {
  const res = await api()
    .post("/auth/signup")
    .send({ email, password })
    .expect(201);

  return res.body;
}

export async function login(
  email: string,
  password = "password123"
): Promise<{ user: { id: string; email: string }; accessToken: string; refreshToken: string }> {
  const res = await api()
    .post("/auth/login")
    .send({ email, password })
    .expect(200);

  return res.body;
}

export async function createOrg(
  accessToken: string,
  name = "Test Org"
): Promise<{ org: { id: string; name: string; ownerId: string } }> {
  const res = await api()
    .post("/orgs")
    .set(authHeader(accessToken))
    .send({ name })
    .expect(201);

  return res.body;
}

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;
}
