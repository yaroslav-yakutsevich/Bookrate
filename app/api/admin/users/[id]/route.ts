import { handle, json, parseBody } from "@/lib/api";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { requireAdmin } from "@/lib/session";
import { adminUserPatchSchema } from "@/lib/validation";

export const PATCH = handle<{ id: string }>(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const input = await parseBody(req, adminUserPatchSchema);

  if (id === admin.id && (input.isBlocked === true || input.role === "USER")) {
    throw Errors.badRequest("CANNOT_MODIFY_SELF", "You cannot block yourself or remove your own administrator role");
  }

  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw Errors.notFound("USER_NOT_FOUND", "User not found");

  const user = await prisma.user.update({
    where: { id },
    data: input,
    select: { id: true, username: true, email: true, role: true, isBlocked: true, createdAt: true },
  });
  return json(user);
});
