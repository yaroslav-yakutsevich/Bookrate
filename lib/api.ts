import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Errors, errorResponse } from "@/lib/errors";

type RouteContext<P> = { params: Promise<P> };

/** Wraps a route handler so that every thrown error becomes a unified JSON error response. */
export function handle<P = Record<string, string>>(
  fn: (req: NextRequest, ctx: RouteContext<P>) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: RouteContext<P>): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Best-effort client identifier for rate limiting (behind a proxy the first X-Forwarded-For entry). */
export function clientKey(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export function json<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export async function parseBody<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw Errors.badRequest("INVALID_JSON", "Request body must be valid JSON");
  }
  return schema.parse(raw);
}

export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.output<S> {
  const entries = Object.fromEntries(req.nextUrl.searchParams.entries());
  return schema.parse(entries);
}
