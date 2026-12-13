import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { User } from "@prisma/client";
import {
  API_ERROR_CODES,
  type AuthUserDto,
  type LoginInput,
  type RegisterInput,
} from "@nocturne/shared";
import { env } from "../config/env.js";
import { ConflictError, NotFoundError, UnauthorizedError } from "../errors/AppError.js";
import { RefreshTokenRepository } from "../repositories/refreshToken.repository.js";
import { UserRepository } from "../repositories/user.repository.js";
import { hashToken, parseDurationToMs } from "../utils/crypto.js";

export interface AuthSessionResult {
  user: AuthUserDto;
  accessToken: string;
  refreshToken: string;
}

export function formatAuthUserDto(user: User): AuthUserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class AuthService {
  constructor(
    private readonly userRepo = new UserRepository(),
    private readonly refreshTokenRepo = new RefreshTokenRepository(),
  ) {}

  async register(input: RegisterInput): Promise<AuthSessionResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError("An account with this email already exists", API_ERROR_CODES.DUPLICATE_EMAIL);
    }

    const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
    const createdUser = await this.userRepo.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "USER",
    });

    return this.issueSessionTokens(createdUser);
  }

  async login(input: LoginInput): Promise<AuthSessionResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.userRepo.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    return this.issueSessionTokens(user);
  }

  async refresh(refreshToken: string | undefined): Promise<AuthSessionResult> {
    if (!refreshToken) {
      throw new UnauthorizedError("Refresh token is missing");
    }

    let decoded: { sub?: string; type?: string };
    try {
      decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { sub?: string; type?: string };
    } catch {
      throw new UnauthorizedError("Refresh token is invalid or expired");
    }

    if (decoded.type !== "refresh" || !decoded.sub) {
      throw new UnauthorizedError("Invalid refresh token payload");
    }

    const tokenHash = hashToken(refreshToken);
    const storedToken = await this.refreshTokenRepo.findActiveByTokenHash(tokenHash);
    if (!storedToken) {
      throw new UnauthorizedError("Refresh session has been revoked or expired");
    }

    await this.refreshTokenRepo.revokeById(storedToken.id);
    return this.issueSessionTokens(storedToken.user);
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    const tokenHash = hashToken(refreshToken);
    await this.refreshTokenRepo.revokeByTokenHash(tokenHash);
  }

  async getMe(userId: string): Promise<AuthUserDto> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError("Authenticated user no longer exists");
    }
    return formatAuthUserDto(user);
  }

  private async issueSessionTokens(user: User): Promise<AuthSessionResult> {
    const accessToken = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        type: "access",
      },
      env.JWT_ACCESS_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN } as SignOptions,
    );

    const refreshToken = jwt.sign(
      {
        sub: user.id,
        jti: crypto.randomUUID(),
        type: "refresh",
      },
      env.JWT_REFRESH_SECRET,
      { expiresIn: env.JWT_REFRESH_EXPIRES_IN } as SignOptions,
    );

    const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));
    await this.refreshTokenRepo.create({
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt,
    });

    return {
      user: formatAuthUserDto(user),
      accessToken,
      refreshToken,
    };
  }
}
