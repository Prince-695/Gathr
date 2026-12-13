import type { Response } from "express";
import type { ApiSuccessResponse, PaginationMeta } from "@nocturne/shared";

export function sendSuccess<T, M = Record<string, unknown> | PaginationMeta | undefined>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  meta?: M,
): Response {
  const payload: ApiSuccessResponse<T, M> = {
    success: true,
    message,
    data,
    ...(meta !== undefined ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  totalItems: number,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
