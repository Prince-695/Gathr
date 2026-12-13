import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { prisma } from "../../src/config/prisma.js";
import { app, resetTestDatabase } from "./helpers.js";

describe("Auth API (integration)", () => {
  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("registers, logs in, refreshes with rotation, accesses /me, and logs out", async () => {
    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Elena Vance",
      email: "elena@nocturne.events",
      password: "Password123",
      role: "ADMIN", // should never elevate role
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.success).toBe(true);
    expect(registerRes.body.data.user.role).toBe("USER");
    expect(registerRes.body.data.user).not.toHaveProperty("passwordHash");
    expect(registerRes.body.data.accessToken).toBeTruthy();
    const firstCookies = registerRes.headers["set-cookie"];
    expect(firstCookies).toBeDefined();

    // Duplicate email rejected
    const dupRes = await request(app).post("/api/auth/register").send({
      name: "Elena Clone",
      email: "elena@nocturne.events",
      password: "Password123",
    });
    expect(dupRes.status).toBe(409);

    // Protected /me succeeds with token and fails without token
    const unauthMe = await request(app).get("/api/auth/me");
    expect(unauthMe.status).toBe(401);

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${registerRes.body.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe("elena@nocturne.events");

    // Refresh rotates token
    const refreshRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", firstCookies);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    const rotatedCookies = refreshRes.headers["set-cookie"];

    // Reusing old refresh token fails
    const replayRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", firstCookies);
    expect(replayRes.status).toBe(401);

    // Logout revokes current refresh session
    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", rotatedCookies);
    expect(logoutRes.status).toBe(200);

    const postLogoutRefresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", rotatedCookies);
    expect(postLogoutRefresh.status).toBe(401);
  });

  it("rejects login with wrong credentials", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Marcus",
      email: "marcus@nocturne.events",
      password: "Password123",
    });

    const badRes = await request(app).post("/api/auth/login").send({
      email: "marcus@nocturne.events",
      password: "WrongPassword1",
    });
    expect(badRes.status).toBe(401);
  });
});
