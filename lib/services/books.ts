import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { POPULAR_LANGUAGE, selectWithLanguageShare } from "@/lib/popular";
import { searchVariants } from "@/lib/search";
import type { BookInput, BookUpdate } from "@/lib/validation";
import type { BookDTO, Paginated } from "@/types";

const bookInclude = {
  author: true,
  genres: { include: { genre: true } },
} satisfies Prisma.BookInclude;

type BookWithRelations = Prisma.BookGetPayload<{ include: typeof bookInclude }>;

export interface RatingStats {
  average: number | null;
  count: number;
}

export async function getRatingStats(bookIds: string[]): Promise<Map<string, RatingStats>> {
  const stats = new Map<string, RatingStats>();
  if (bookIds.length === 0) return stats;

  const rows = await prisma.review.groupBy({
    by: ["bookId"],
    where: { bookId: { in: bookIds } },
    _avg: { rating: true },
    _count: { _all: true },
  });
  for (const row of rows) {
    stats.set(row.bookId, {
      average: row._avg.rating === null ? null : Math.round(row._avg.rating * 10) / 10,
      count: row._count._all,
    });
  }
  return stats;
}

function toDTO(book: BookWithRelations, stats: Map<string, RatingStats>): BookDTO {
  return {
    id: book.id,
    title: book.title,
    description: book.description,
    isbn: book.isbn,
    coverUrl: book.coverUrl,
    publishedAt: book.publishedAt ? book.publishedAt.toISOString() : null,
    source: book.source,
    language: book.language,
    price:
      book.priceMinByn !== null && book.priceMaxByn !== null
        ? { minByn: book.priceMinByn.toNumber(), maxByn: book.priceMaxByn.toNumber() }
        : null,
    createdAt: book.createdAt.toISOString(),
    author: { id: book.author.id, name: book.author.name },
    genres: book.genres.map((item) => ({ id: item.genre.id, name: item.genre.name })),
    rating: stats.get(book.id) ?? { average: null, count: 0 },
  };
}

export async function toBookDTOs(books: BookWithRelations[]): Promise<BookDTO[]> {
  const stats = await getRatingStats(books.map((book) => book.id));
  return books.map((book) => toDTO(book, stats));
}

export interface ListBooksParams {
  search?: string;
  genre?: string;
  authorId?: string;
  sort?: "popular" | "newest" | "title";
  page?: number;
  pageSize?: number;
}

export async function listBooks(params: ListBooksParams = {}): Promise<Paginated<BookDTO>> {
  const { search, genre, authorId, sort = "newest" } = params;
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;

  const filters: Prisma.BookWhereInput[] = [];
  if (search) {
    filters.push({
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { author: { name: { contains: search, mode: "insensitive" } } },
        { genres: { some: { genre: { name: { contains: search, mode: "insensitive" } } } } },
        // Locale-independent fallback for Cyrillic queries (see lib/search.ts).
        ...searchVariants(search).flatMap((variant) => [
          { title: { contains: variant } },
          { author: { name: { contains: variant } } },
          { genres: { some: { genre: { name: { contains: variant } } } } },
        ]),
      ],
    });
  }
  if (genre) filters.push({ genres: { some: { genre: { name: { equals: genre, mode: "insensitive" } } } } });
  if (authorId) filters.push({ authorId });
  const where: Prisma.BookWhereInput = filters.length ? { AND: filters } : {};

  const orderBy: Prisma.BookOrderByWithRelationInput[] =
    sort === "popular"
      ? [{ reviews: { _count: "desc" } }, { createdAt: "desc" }]
      : sort === "title"
        ? [{ title: "asc" }]
        : [{ createdAt: "desc" }];

  const [total, books] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      orderBy,
      include: bookInclude,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { items: await toBookDTOs(books), total, page, pageSize };
}

export async function getBook(id: string): Promise<BookDTO> {
  const book = await prisma.book.findUnique({ where: { id }, include: bookInclude });
  if (!book) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");
  return (await toBookDTOs([book]))[0];
}

export async function getBooksByIds(ids: string[]): Promise<BookDTO[]> {
  if (ids.length === 0) return [];
  const books = await prisma.book.findMany({ where: { id: { in: ids } }, include: bookInclude });
  const dtos = await toBookDTOs(books);
  const order = new Map(ids.map((id, index) => [id, index]));
  return dtos.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/**
 * The popular shelf: ranked by number of ratings, with roughly 80% Russian-language editions
 * (see lib/popular.ts). Candidates are limited to the top 100 books by popularity.
 */
export async function listPopularBooks(limit = 10): Promise<BookDTO[]> {
  const candidates = await prisma.book.findMany({
    orderBy: [{ reviews: { _count: "desc" } }, { createdAt: "desc" }],
    take: 100,
    include: bookInclude,
  });
  const dtos = await toBookDTOs(candidates);
  return selectWithLanguageShare(dtos, limit, (book) => book.language === POPULAR_LANGUAGE);
}

export async function findBookByIsbn(isbn: string): Promise<BookDTO | null> {
  const book = await prisma.book.findFirst({ where: { isbn }, include: bookInclude });
  return book ? (await toBookDTOs([book]))[0] : null;
}

export async function findBook(id: string): Promise<BookDTO | null> {
  const book = await prisma.book.findUnique({ where: { id }, include: bookInclude });
  return book ? (await toBookDTOs([book]))[0] : null;
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

async function resolveAuthorId(tx: Prisma.TransactionClient, name: string, language?: string | null): Promise<string> {
  const clean = normalizeName(name);
  const existing = await tx.author.findFirst({ where: { name: { equals: clean, mode: "insensitive" } } });
  if (existing) return existing.id;
  // The language of a new author is taken from the book they were created with (best available guess).
  const authorLanguage = language && language !== "und" ? language : null;
  return (await tx.author.create({ data: { name: clean, language: authorLanguage } })).id;
}

async function resolveGenreIds(tx: Prisma.TransactionClient, names: string[]): Promise<string[]> {
  const ids = new Set<string>();
  for (const name of names.map(normalizeName).filter(Boolean)) {
    const existing = await tx.genre.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    ids.add(existing ? existing.id : (await tx.genre.create({ data: { name } })).id);
  }
  return [...ids];
}

async function assertIsbnFree(isbn: string | null | undefined, exceptBookId?: string) {
  if (!isbn) return;
  const duplicate = await prisma.book.findFirst({
    where: { isbn, ...(exceptBookId && { NOT: { id: exceptBookId } }) },
    select: { id: true },
  });
  if (duplicate) {
    throw Errors.conflict("BOOK_ALREADY_EXISTS", "A book with this ISBN already exists in the catalog", {
      bookId: duplicate.id,
    });
  }
}

interface CreateOptions {
  createdById?: string | null;
  source?: string;
  externalId?: string | null;
}

export async function createBook(input: BookInput, options: CreateOptions = {}): Promise<BookDTO> {
  await assertIsbnFree(input.isbn);

  const book = await prisma.$transaction(async (tx) => {
    const authorId = await resolveAuthorId(tx, input.author, input.language);
    const genreIds = await resolveGenreIds(tx, input.genres);
    return tx.book.create({
      data: {
        title: input.title,
        description: input.description,
        isbn: input.isbn,
        coverUrl: input.coverUrl,
        publishedAt: input.publishedAt,
        language: input.language,
        priceMinByn: input.priceMinByn,
        priceMaxByn: input.priceMaxByn,
        source: options.source ?? "manual",
        externalId: options.externalId ?? null,
        createdById: options.createdById ?? null,
        authorId,
        genres: { create: genreIds.map((genreId) => ({ genreId })) },
      },
      include: bookInclude,
    });
  });
  return (await toBookDTOs([book]))[0];
}

export async function updateBook(id: string, input: BookUpdate): Promise<BookDTO> {
  const existing = await prisma.book.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");
  if (input.isbn) await assertIsbnFree(input.isbn, id);

  const priceTouched = input.priceMinByn !== undefined || input.priceMaxByn !== undefined;

  const book = await prisma.$transaction(async (tx) => {
    const authorId = input.author !== undefined ? await resolveAuthorId(tx, input.author, input.language) : undefined;

    if (input.genres !== undefined) {
      const genreIds = await resolveGenreIds(tx, input.genres);
      await tx.bookGenre.deleteMany({ where: { bookId: id } });
      await tx.bookGenre.createMany({ data: genreIds.map((genreId) => ({ bookId: id, genreId })) });
    }

    return tx.book.update({
      where: { id },
      data: {
        title: input.title,
        description: input.description,
        isbn: input.isbn,
        coverUrl: input.coverUrl,
        publishedAt: input.publishedAt,
        language: input.language,
        ...(priceTouched && { priceMinByn: input.priceMinByn ?? null, priceMaxByn: input.priceMaxByn ?? null }),
        authorId,
      },
      include: bookInclude,
    });
  });
  return (await toBookDTOs([book]))[0];
}

export async function deleteBook(id: string): Promise<void> {
  const existing = await prisma.book.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");
  await prisma.book.delete({ where: { id } });
}

export async function findImportedBook(source: string, externalId: string): Promise<BookDTO | null> {
  const book = await prisma.book.findUnique({
    where: { source_externalId: { source, externalId } },
    include: bookInclude,
  });
  return book ? (await toBookDTOs([book]))[0] : null;
}

export async function listGenres() {
  const genres = await prisma.genre.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { books: true } } },
  });
  return genres.map((genre) => ({ id: genre.id, name: genre.name, bookCount: genre._count.books }));
}
