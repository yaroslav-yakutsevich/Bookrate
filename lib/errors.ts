import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const Errors = {
  badRequest: (code: string, message: string, details?: unknown) => new ApiError(400, code, message, details),
  unauthorized: (message = "Authentication required") => new ApiError(401, "UNAUTHORIZED", message),
  forbidden: (message = "You do not have permission to perform this action", code = "FORBIDDEN") =>
    new ApiError(403, code, message),
  notFound: (code: string, message: string) => new ApiError(404, code, message),
  conflict: (code: string, message: string, details?: unknown) => new ApiError(409, code, message, details),
  upstream: (message: string) => new ApiError(502, "EXTERNAL_API_ERROR", message),
  tooManyRequests: (retryAfterSeconds: number) =>
    new ApiError(429, "RATE_LIMITED", `Too many requests. Try again in ${retryAfterSeconds} s`),
  unavailable: (code: string, message: string) => new ApiError(503, code, message),
};

export function errorResponse(err: unknown): NextResponse<ErrorBody> {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: { code: err.code, message: err.message, ...(err.details !== undefined && { details: err.details }) } },
      { status: err.status },
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: err.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
        },
      },
      { status: 400 },
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return NextResponse.json({ error: { code: "CONFLICT", message: "Resource already exists" } }, { status: 409 });
    }
    if (err.code === "P2025") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Resource not found" } }, { status: 404 });
    }
    if (err.code === "P2003") {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "Resource is referenced by other records" } },
        { status: 409 },
      );
    }
  }

  // Never leak internals to the client; the stack trace stays in the server log.
  console.error("[api] unhandled error", err);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Internal server error" } },
    { status: 500 },
  );
}
