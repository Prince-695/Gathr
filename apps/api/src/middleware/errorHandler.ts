import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { API_ERROR_CODES, type ApiErrorResponse } from "@nocturne/shared";
import { AppError } from "../errors/AppError.js";
import { logger } from "../config/logger.js";

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      success: false,
      message: err.message,
      error: {
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    return res.status(err.statusCode).json(payload);
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join(".") || undefined,
      message: issue.message,
    }));
    const payload: ApiErrorResponse = {
      success: false,
      message: details[0]?.message ?? "Request validation failed",
      error: {
        code: API_ERROR_CODES.VALIDATION_ERROR,
        details,
      },
    };
    return res.status(400).json(payload);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const payload: ApiErrorResponse = {
        success: false,
        message: "A record with this unique identifier already exists",
        error: {
          code: API_ERROR_CODES.CONFLICT,
        },
      };
      return res.status(409).json(payload);
    }

    if (err.code === "P2025") {
      const payload: ApiErrorResponse = {
        success: false,
        message: "Requested record was not found",
        error: {
          code: API_ERROR_CODES.NOT_FOUND,
        },
      };
      return res.status(404).json(payload);
    }

    if (err.code === "P2003") {
      const payload: ApiErrorResponse = {
        success: false,
        message: "Operation violates referential integrity constraints",
        error: {
          code: API_ERROR_CODES.CONFLICT,
        },
      };
      return res.status(409).json(payload);
    }
  }

  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    const payload: ApiErrorResponse = {
      success: false,
      message: "Malformed JSON request body",
      error: {
        code: API_ERROR_CODES.VALIDATION_ERROR,
      },
    };
    return res.status(400).json(payload);
  }

  logger.error(
    {
      err,
      method: req.method,
      path: req.originalUrl,
    },
    "Unhandled application error",
  );

  const payload: ApiErrorResponse = {
    success: false,
    message: "An unexpected internal error occurred",
    error: {
      code: API_ERROR_CODES.INTERNAL_ERROR,
    },
  };
  return res.status(500).json(payload);
}

export function notFoundHandler(req: Request, res: Response): Response {
  const payload: ApiErrorResponse = {
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    error: {
      code: API_ERROR_CODES.NOT_FOUND,
    },
  };
  return res.status(404).json(payload);
}
