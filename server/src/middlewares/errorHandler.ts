import type { NextFunction, Request, Response } from "express";

type AppError = Error & {
  statusCode?: number;
  status?: number;
  type?: string;
};

const genericServerErrorMessage = "Internal server error.";

function getStatusCode(err: AppError): number {
  const statusCode = err.statusCode ?? err.status;
  return typeof statusCode === "number" && statusCode >= 400 && statusCode <= 599
    ? statusCode
    : 500;
}

function getSafeMessage(err: AppError, statusCode: number): string {
  if (statusCode >= 500) return genericServerErrorMessage;
  if (err.type === "entity.parse.failed") return "Invalid request body.";
  if (err.type === "entity.too.large") return "Request body is too large.";
  return err.message || "Request could not be processed.";
}

export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const statusCode = getStatusCode(err);
  const message = getSafeMessage(err, statusCode);

  console.error(err);

  res.status(statusCode).json({
    success: false,
    message,
  });
};
