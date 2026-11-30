import { handle, json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const GET = handle(async () => {
  const user = await requireUser();
  const [reviewCount, readCount, wantToReadCount] = await Promise.all([
    prisma.review.count({ where: { userId: user.id } }),
    prisma.userBook.count({ where: { userId: user.id, status: "READ" } }),
    prisma.userBook.count({ where: { userId: user.id, status: "WANT_TO_READ" } }),
  ]);
  return json({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    stats: { reviewCount, readCount, wantToReadCount },
  });
});
