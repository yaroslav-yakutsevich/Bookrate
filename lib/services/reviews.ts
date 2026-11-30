import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import type { SessionUser } from "@/lib/session";
import type { Paginated, ReviewDTO } from "@/types";

const reviewInclude = { user: { select: { id: true, username: true } } } satisfies Prisma.ReviewInclude;
type ReviewWithUser = Prisma.ReviewGetPayload<{ include: typeof reviewInclude }>;

export function toReviewDTO(review: ReviewWithUser): ReviewDTO {
  return {
    id: review.id,
    bookId: review.bookId,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
    user: review.user,
  };
}

export async function listBookReviews(
  bookId: string,
  params: { page?: number; pageSize?: number; onlyWithText?: boolean } = {},
): Promise<Paginated<ReviewDTO>> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
  if (!book) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");

  const where: Prisma.ReviewWhereInput = { bookId, ...(params.onlyWithText && { text: { not: null } }) };
  const [total, reviews] = await Promise.all([
    prisma.review.count({ where }),
    prisma.review.findMany({
      where,
      include: reviewInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { items: reviews.map(toReviewDTO), total, page, pageSize };
}

export async function createReview(
  user: SessionUser,
  bookId: string,
  data: { rating: number; text: string | null },
): Promise<ReviewDTO> {
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
  if (!book) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");

  const existing = await prisma.review.findUnique({ where: { userId_bookId: { userId: user.id, bookId } } });
  if (existing) {
    throw Errors.conflict("REVIEW_ALREADY_EXISTS", "You have already reviewed this book. Update your review instead.", {
      reviewId: existing.id,
    });
  }

  const review = await prisma.review.create({
    data: { userId: user.id, bookId, rating: data.rating, text: data.text },
    include: reviewInclude,
  });

  // A rated book counts as read: it moves out of "want to read" into the read shelf.
  await prisma.userBook.upsert({
    where: { userId_bookId: { userId: user.id, bookId } },
    create: { userId: user.id, bookId, status: "READ" },
    update: { status: "READ" },
  });

  return toReviewDTO(review);
}

export async function updateReview(
  user: SessionUser,
  reviewId: string,
  data: { rating?: number; text?: string | null },
): Promise<ReviewDTO> {
  const existing = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!existing) throw Errors.notFound("REVIEW_NOT_FOUND", "Review not found");
  if (existing.userId !== user.id) throw Errors.forbidden("You can edit only your own reviews", "NOT_REVIEW_OWNER");

  const review = await prisma.review.update({
    where: { id: reviewId },
    data: { rating: data.rating, text: data.text },
    include: reviewInclude,
  });
  return toReviewDTO(review);
}

export async function deleteReview(user: SessionUser, reviewId: string): Promise<void> {
  const existing = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!existing) throw Errors.notFound("REVIEW_NOT_FOUND", "Review not found");
  if (existing.userId !== user.id && user.role !== "ADMIN") {
    throw Errors.forbidden("You can delete only your own reviews", "NOT_REVIEW_OWNER");
  }
  await prisma.review.delete({ where: { id: reviewId } });
}
