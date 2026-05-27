import type { ErrorRequestHandler } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { AppError, formatErrorResponse } from "../utils/errors.js";
import { env } from "../config/env.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res
      .status(err.statusCode)
      .json(formatErrorResponse(err.code, err.message));
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(err);
    return res
      .status(500)
      .json(
        formatErrorResponse("INTERNAL_ERROR", "An unexpected error occurred")
      );
  }

  console.error(err);
  const message =
    env.nodeEnv === "production"
      ? "An unexpected error occurred"
      : err instanceof Error
        ? err.message
        : "An unexpected error occurred";

  return res
    .status(500)
    .json(formatErrorResponse("INTERNAL_ERROR", message));
};
