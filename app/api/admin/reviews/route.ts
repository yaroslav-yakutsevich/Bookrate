import { handle, json, parseQuery } from "@/lib/api";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { paginationQuerySchema } from "@/lib/validation";

export const GET = handle(async (req) => {
  await requireAdmin();
  const { page, pageSize } = parseQuery(req, paginationQuerySchema);
  const [total, reviews] = await Promise.all([
    prisma.review.count(),
    prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { id: true, username: true } }, book: { select: { id: true, title: true } } },
    }),
  ]);
  return json({
    items: reviews.map((review) => ({
      id: review.id,
      rating: review.rating,
      text: review.text,
      createdAt: review.createdAt.toISOString(),
      user: review.user,
      book: review.book,
    })),
    total,
    page,
    pageSize,
  });
});
