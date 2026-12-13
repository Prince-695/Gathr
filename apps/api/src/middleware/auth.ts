import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@nocturne/shared";
import { env } from "../config/env.js";
import { ForbiddenError, UnauthorizedError } from "../errors/AppError.js";

export interface AccessTokenClaims {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  type: "access";
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next(new UnauthorizedError("Missing or invalid authorization header"));
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    next(new UnauthorizedError("Access token is required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenClaims;
    if (decoded.type !== "access" || !decoded.sub || !decoded.role) {
      next(new UnauthorizedError("Invalid access token payload"));
      return;
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
    };
    next();
  } catch {
    next(new UnauthorizedError("Access token is invalid or expired"));
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError("Insufficient permissions for this operation"));
      return;
    }
    next();
  };
}
