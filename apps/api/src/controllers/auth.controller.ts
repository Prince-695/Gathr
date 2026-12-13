import type { Request, Response } from "express";
import type { LoginInput, RegisterInput } from "@nocturne/shared";
import { env } from "../config/env.js";
import { UnauthorizedError } from "../errors/AppError.js";
import { AuthService } from "../services/auth.service.js";
import { parseDurationToMs } from "../utils/crypto.js";
import { sendSuccess } from "../utils/response.js";

const REFRESH_COOKIE_NAME = "nocturne_refresh";

function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });
}

export class AuthController {
  constructor(private readonly authService = new AuthService()) {}

  register = async (req: Request, res: Response): Promise<Response> => {
    const input = req.body as RegisterInput;
    const session = await this.authService.register(input);
    setRefreshCookie(res, session.refreshToken);
    return sendSuccess(res, 201, "Account registered successfully", {
      user: session.user,
      accessToken: session.accessToken,
    });
  };

  login = async (req: Request, res: Response): Promise<Response> => {
    const input = req.body as LoginInput;
    const session = await this.authService.login(input);
    setRefreshCookie(res, session.refreshToken);
    return sendSuccess(res, 200, "Logged in successfully", {
      user: session.user,
      accessToken: session.accessToken,
    });
  };

  refresh = async (req: Request, res: Response): Promise<Response> => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const session = await this.authService.refresh(refreshToken);
    setRefreshCookie(res, session.refreshToken);
    return sendSuccess(res, 200, "Session refreshed successfully", {
      user: session.user,
      accessToken: session.accessToken,
    });
  };

  logout = async (req: Request, res: Response): Promise<Response> => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await this.authService.logout(refreshToken);
    clearRefreshCookie(res);
    return sendSuccess(res, 200, "Logged out successfully", { loggedOut: true });
  };

  me = async (req: Request, res: Response): Promise<Response> => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required");
    }
    const user = await this.authService.getMe(req.user.id);
    return sendSuccess(res, 200, "Authenticated user retrieved", { user });
  };
}
