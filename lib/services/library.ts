import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import type { BookDTO, LibraryStatus } from "@/types";
import { toBookDTOs } from "@/lib/services/books";

export interface LibraryEntry {
  status: LibraryStatus;
  addedAt: string;
  updatedAt: string;
  book: BookDTO;
}

export async function listLibrary(userId: string, status?: LibraryStatus): Promise<LibraryEntry[]> {
  const rows = await prisma.userBook.findMany({
    where: { userId, ...(status && { status }) },
    orderBy: { updatedAt: "desc" },
    include: { book: { include: { author: true, genres: { include: { genre: true } } } } },
  });
  const books = await toBookDTOs(rows.map((row) => row.book));
  return rows.map((row, index) => ({
    status: row.status,
    addedAt: row.addedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    book: books[index],
  }));
}

/** Creates or updates the shelf entry. `created` tells the caller whether to answer 201 or 200. */
export async function setLibraryStatus(userId: string, bookId: string, status: LibraryStatus) {
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
  if (!book) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");

  const existing = await prisma.userBook.findUnique({ where: { userId_bookId: { userId, bookId } } });
  if (existing?.status === status) return { created: false, entry: existing };

  // Moving a book back to "want to read" after rating it would contradict the rating, so refuse.
  if (status === "WANT_TO_READ") {
    const review = await prisma.review.findUnique({ where: { userId_bookId: { userId, bookId } } });
    if (review) {
      throw Errors.conflict(
        "BOOK_ALREADY_RATED",
        "You have already rated this book, so it cannot be moved back to “Want to read”. Delete your rating first.",
      );
    }
  }

  const entry = await prisma.userBook.upsert({
    where: { userId_bookId: { userId, bookId } },
    create: { userId, bookId, status },
    update: { status },
  });
  return { created: !existing, entry };
}

export async function removeFromLibrary(userId: string, bookId: string): Promise<void> {
  const existing = await prisma.userBook.findUnique({ where: { userId_bookId: { userId, bookId } } });
  if (!existing) throw Errors.notFound("LIBRARY_ENTRY_NOT_FOUND", "This book is not in your library");
  await prisma.userBook.delete({ where: { id: existing.id } });
}
