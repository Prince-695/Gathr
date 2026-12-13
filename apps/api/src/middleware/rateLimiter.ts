import rateLimit from "express-rate-limit";
import { API_ERROR_CODES } from "@nocturne/shared";
import { env } from "../config/env.js";

export function createAuthRateLimiter(maxOverride?: number) {
  return rateLimit({
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
    max: maxOverride ?? env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => env.NODE_ENV === "test" && maxOverride === undefined,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message: "Too many authentication attempts. Please try again later.",
        error: {
          code: API_ERROR_CODES.RATE_LIMITED,
        },
      });
    },
  });
}

export const authRateLimiter = createAuthRateLimiter();
