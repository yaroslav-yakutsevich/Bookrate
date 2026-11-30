import { handle, json, parseQuery } from "@/lib/api";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { paginationQuerySchema } from "@/lib/validation";

export const GET = handle(async (req) => {
  await requireAdmin();
  const { search, page, pageSize } = parseQuery(req, paginationQuerySchema);
  const where = search
    ? { OR: [{ username: { contains: search, mode: "insensitive" as const } }, { email: { contains: search, mode: "insensitive" as const } }] }
    : {};

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        _count: { select: { reviews: true, library: true } },
      },
    }),
  ]);
  return json({
    items: users.map(({ _count, ...user }) => ({ ...user, reviewCount: _count.reviews, libraryCount: _count.library })),
    total,
    page,
    pageSize,
  });
});
