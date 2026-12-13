import { describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { authenticate, requireRole } from "../../src/middleware/auth.js";
import { ForbiddenError, UnauthorizedError } from "../../src/errors/AppError.js";

describe("Auth & Role Middleware (unit)", () => {
  const res = {} as Response;

  it("rejects missing authorization header", () => {
    const req = { headers: {} } as Request;
    const next = vi.fn() as unknown as NextFunction;
    authenticate(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it("rejects expired JWT access token", () => {
    const expired = jwt.sign(
      { sub: "u1", email: "a@b.com", name: "A", role: "USER", type: "access" },
      process.env.JWT_ACCESS_SECRET ?? "test-access-secret-at-least-32-characters",
      { expiresIn: -10 },
    );
    const req = { headers: { authorization: `Bearer ${expired}` } } as Request;
    const next = vi.fn();
    authenticate(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it("attaches user context on valid JWT and enforces role check", () => {
    const token = jwt.sign(
      { sub: "u1", email: "a@b.com", name: "Ada", role: "USER", type: "access" },
      process.env.JWT_ACCESS_SECRET ?? "test-access-secret-at-least-32-characters",
      { expiresIn: "15m" },
    );
    const req = { headers: { authorization: `Bearer ${token}` } } as Request;
    const next = vi.fn();
    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user?.role).toBe("USER");

    const adminNext = vi.fn();
    requireRole("ADMIN")(req, res, adminNext);
    expect(adminNext).toHaveBeenCalledWith(expect.any(ForbiddenError));
  });
});
