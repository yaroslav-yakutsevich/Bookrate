import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";

export interface SessionUser {
  id: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
  isBlocked: boolean;
}

/**
 * Current user, re-read from the database on every request so that role changes
 * and blocking take effect immediately even though the session itself is a JWT.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, email: true, role: true, isBlocked: true },
  });
  return user ?? null;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw Errors.unauthorized();
  if (user.isBlocked) throw Errors.forbidden("Your account is blocked", "ACCOUNT_BLOCKED");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw Errors.forbidden("Administrator access required", "ADMIN_ONLY");
  return user;
}
