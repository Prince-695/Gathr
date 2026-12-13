import bcrypt from "bcrypt";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { prisma } from "../../src/config/prisma.js";

export const app = createApp();

export async function resetTestDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "refresh_tokens", "events", "users" RESTART IDENTITY CASCADE',
  );
}

export async function createAndLoginUser(options: {
  name?: string;
  email: string;
  password?: string;
  role?: "USER" | "ADMIN";
}) {
  const password = options.password ?? "Password123";
  const passwordHash = await bcrypt.hash(password, 4);
  const user = await prisma.user.create({
    data: {
      name: options.name ?? "Test User",
      email: options.email,
      passwordHash,
      role: options.role ?? "USER",
    },
  });

  const loginRes = await request(app)
    .post("/api/auth/login")
    .send({ email: options.email, password });

  return {
    user,
    accessToken: loginRes.body.data.accessToken as string,
    cookies: loginRes.headers["set-cookie"] as unknown as string[],
  };
}
