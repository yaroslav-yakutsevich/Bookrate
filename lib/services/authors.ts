import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { Errors } from "@/lib/errors";
import { POPULAR_LANGUAGE, selectWithLanguageShare } from "@/lib/popular";
import type { AuthorDTO, Paginated } from "@/types";

type AuthorWithCount = Prisma.AuthorGetPayload<{ include: { _count: { select: { books: true } } } }>;

function toDTO(author: AuthorWithCount): AuthorDTO {
  return {
    id: author.id,
    name: author.name,
    biography: author.biography,
    language: author.language,
    createdAt: author.createdAt.toISOString(),
    bookCount: author._count.books,
  };
}

export async function listAuthors(params: { search?: string; page?: number; pageSize?: number } = {}): Promise<Paginated<AuthorDTO>> {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 20;
  const where: Prisma.AuthorWhereInput = params.search
    ? { name: { contains: params.search, mode: "insensitive" } }
    : {};

  const [total, authors] = await Promise.all([
    prisma.author.count({ where }),
    prisma.author.findMany({
      where,
      orderBy: [{ books: { _count: "desc" } }, { name: "asc" }],
      include: { _count: { select: { books: true } } },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return { items: authors.map(toDTO), total, page, pageSize };
}

export async function getAuthor(id: string): Promise<AuthorDTO> {
  const author = await prisma.author.findUnique({ where: { id }, include: { _count: { select: { books: true } } } });
  if (!author) throw Errors.notFound("AUTHOR_NOT_FOUND", "Author not found");
  return toDTO(author);
}

export async function updateAuthor(id: string, data: { name?: string; biography?: string | null }): Promise<AuthorDTO> {
  await getAuthor(id);
  const author = await prisma.author.update({
    where: { id },
    data,
    include: { _count: { select: { books: true } } },
  });
  return toDTO(author);
}

export async function listPopularAuthors(limit = 6): Promise<AuthorDTO[]> {
  // Popularity = number of ratings received by the author's books.
  const rows = await prisma.review.groupBy({
    by: ["bookId"],
    _count: { _all: true },
  });
  const books = await prisma.book.findMany({
    where: { id: { in: rows.map((row) => row.bookId) } },
    select: { id: true, authorId: true },
  });
  const authorByBook = new Map(books.map((book) => [book.id, book.authorId]));
  const scores = new Map<string, number>();
  for (const row of rows) {
    const authorId = authorByBook.get(row.bookId);
    if (authorId) scores.set(authorId, (scores.get(authorId) ?? 0) + row._count._all);
  }

  // Rank the 30 most rated authors, then favour Russian-language authors (see lib/popular.ts).
  const topIds = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id]) => id);
  const authors = await prisma.author.findMany({
    where: { id: { in: topIds } },
    include: { _count: { select: { books: true } } },
  });
  const order = new Map(topIds.map((id, index) => [id, index]));
  const ranked = authors.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)).map(toDTO);
  return selectWithLanguageShare(ranked, limit, (author) => author.language === POPULAR_LANGUAGE);
}
