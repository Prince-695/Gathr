import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AuthService } from "../../src/services/auth.service.js";
import { ConflictError, NotFoundError, UnauthorizedError } from "../../src/errors/AppError.js";

describe("AuthService (unit)", () => {
  const userRepo = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
  };
  const refreshTokenRepo = {
    create: vi.fn(),
    findActiveByTokenHash: vi.fn(),
    revokeById: vi.fn(),
    revokeAllForUser: vi.fn(),
  };

  let authService: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService(userRepo as never, refreshTokenRepo as never);
  });

  it("registers a new USER with hashed password and never returns passwordHash", async () => {
    userRepo.findByEmail.mockResolvedValue(null);
    userRepo.create.mockImplementation(async (data: { name: string; email: string; passwordHash: string }) => ({
      id: "11111111-1111-4111-8111-111111111111",
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: "USER",
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
      updatedAt: new Date("2026-12-01T00:00:00.000Z"),
    }));
    refreshTokenRepo.create.mockResolvedValue({ id: "rt-1" });

    const result = await authService.register({
      name: "Ada Lovelace",
      email: "ada@nocturne.events",
      password: "Password123",
    });

    expect(userRepo.create).toHaveBeenCalledOnce();
    const createCall = userRepo.create.mock.calls[0]?.[0];
    expect(createCall.role).toBe("USER");
    expect(createCall.passwordHash).not.toBe("Password123");
    expect(await bcrypt.compare("Password123", createCall.passwordHash)).toBe(true);

    expect(result.user).not.toHaveProperty("passwordHash");
    expect(result.user.email).toBe("ada@nocturne.events");
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
  });

  it("throws ConflictError when registering a duplicate email", async () => {
    userRepo.findByEmail.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      email: "ada@nocturne.events",
    });

    await expect(
      authService.register({
        name: "Ada",
        email: "ada@nocturne.events",
        password: "Password123",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("logs in a valid user and issues JWT access and refresh tokens", async () => {
    const passwordHash = await bcrypt.hash("Password123", 4);
    userRepo.findByEmail.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Ada Lovelace",
      email: "ada@nocturne.events",
      passwordHash,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    refreshTokenRepo.create.mockResolvedValue({ id: "rt-1" });

    const result = await authService.login({
      email: "ada@nocturne.events",
      password: "Password123",
    });

    expect(result.user).not.toHaveProperty("passwordHash");
    const decoded = jwt.decode(result.accessToken) as { sub: string; role: string; type: string };
    expect(decoded.sub).toBe("11111111-1111-4111-8111-111111111111");
    expect(decoded.role).toBe("USER");
    expect(decoded.type).toBe("access");
    expect(refreshTokenRepo.create).toHaveBeenCalledOnce();
  });

  it("rejects login with invalid password", async () => {
    const passwordHash = await bcrypt.hash("Password123", 4);
    userRepo.findByEmail.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Ada",
      email: "ada@nocturne.events",
      passwordHash,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      authService.login({
        email: "ada@nocturne.events",
        password: "WrongPassword1",
      }),
    ).rejects.toThrow(UnauthorizedError);
  });

  it("rotates refresh tokens and rejects revoked/missing tokens", async () => {
    refreshTokenRepo.findActiveByTokenHash.mockResolvedValue(null);
    const fakeToken = jwt.sign(
      { sub: "11111111-1111-4111-8111-111111111111", type: "refresh" },
      process.env.JWT_REFRESH_SECRET ?? "test-refresh-secret-at-least-32-characters",
      { expiresIn: "7d" },
    );

    await expect(authService.refresh(fakeToken)).rejects.toThrow(UnauthorizedError);

    refreshTokenRepo.findActiveByTokenHash.mockResolvedValue({
      id: "rt-old",
      userId: "11111111-1111-4111-8111-111111111111",
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: null,
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Ada",
        email: "ada@nocturne.events",
        passwordHash: "secret",
        role: "USER",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    const refreshed = await authService.refresh(fakeToken);
    expect(refreshTokenRepo.revokeById).toHaveBeenCalledWith("rt-old");
    expect(refreshTokenRepo.create).toHaveBeenCalledOnce();
    expect(refreshed.user).not.toHaveProperty("passwordHash");
    expect(refreshed.accessToken).toBeTruthy();
    expect(refreshed.refreshToken).not.toBe(fakeToken);
  });

  it("throws NotFoundError when getMe user does not exist", async () => {
    userRepo.findById.mockResolvedValue(null);
    await expect(authService.getMe("missing-id")).rejects.toThrow(NotFoundError);
  });
});
