import { prisma } from "@/lib/db";
import { getBooksByIds, getRatingStats } from "@/lib/services/books";
import type { BookDTO } from "@/types";
import {
  LIKE_THRESHOLD,
  computeRecommendations,
  scoreCandidate,
  type Recommendation,
  type ScoredBookInput,
  type UserRating,
} from "@/lib/recommendations";

const withGenres = { author: true, genres: { include: { genre: true } } } as const;

type BookRow = {
  id: string;
  title: string;
  authorId: string;
  author: { name: string };
  genres: { genre: { name: string } }[];
};

function toInput(book: BookRow, stats: Map<string, { average: number | null; count: number }>): ScoredBookInput {
  const rating = stats.get(book.id);
  return {
    id: book.id,
    title: book.title,
    authorId: book.authorId,
    authorName: book.author.name,
    genres: book.genres.map((item) => item.genre.name),
    ratingAverage: rating?.average ?? null,
    ratingCount: rating?.count ?? 0,
  };
}

async function loadUserRatings(userId: string): Promise<UserRating[]> {
  const reviews = await prisma.review.findMany({
    where: { userId },
    include: { book: { include: withGenres } },
  });
  const stats = await getRatingStats(reviews.map((review) => review.bookId));
  return reviews.map((review) => ({ book: toInput(review.book, stats), rating: review.rating }));
}

export async function getRecommendations(userId: string, limit = 12): Promise<Recommendation[]> {
  const [ratings, library] = await Promise.all([
    loadUserRatings(userId),
    prisma.userBook.findMany({ where: { userId }, select: { bookId: true } }),
  ]);

  // Already read (rated or on the shelf) and "want to read" books are never recommended.
  const exclude = new Set<string>([...ratings.map((item) => item.book.id), ...library.map((item) => item.bookId)]);

  const books = await prisma.book.findMany({ where: { id: { notIn: [...exclude] } }, include: withGenres });
  const stats = await getRatingStats(books.map((book) => book.id));

  return computeRecommendations({
    candidates: books.map((book) => toInput(book, stats)),
    ratings,
    excludeBookIds: exclude,
    limit,
  });
}

/** Score a single book for one user; used by the book page and the AI explanation endpoint. */
export async function getRecommendationForBook(userId: string, bookId: string): Promise<Recommendation | null> {
  const [ratings, library, book] = await Promise.all([
    loadUserRatings(userId),
    prisma.userBook.findUnique({ where: { userId_bookId: { userId, bookId } } }),
    prisma.book.findUnique({ where: { id: bookId }, include: withGenres }),
  ]);
  if (!book || library || ratings.some((item) => item.book.id === bookId)) return null;

  const stats = await getRatingStats([bookId]);
  const liked = ratings.filter((item) => item.rating >= LIKE_THRESHOLD);
  const recommendation = scoreCandidate(toInput(book, stats), liked);
  return recommendation.kind === "personalized" ? recommendation : null;
}

/** The user's highest rated books, used as context for the AI explanation. */
export async function getTopRatedByUser(userId: string, limit = 5): Promise<UserRating[]> {
  const ratings = await loadUserRatings(userId);
  return ratings
    .filter((item) => item.rating >= LIKE_THRESHOLD)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, limit);
}

export interface RecommendedBook {
  book: BookDTO;
  score: number;
  kind: "personalized" | "popular";
  matchedGenres: string[];
  matchedAuthor: boolean;
  basedOn: { bookId: string; title: string; rating: number }[];
}

export async function getRecommendedBooks(userId: string, limit = 12): Promise<RecommendedBook[]> {
  const recommendations = await getRecommendations(userId, limit);
  const books = await getBooksByIds(recommendations.map((item) => item.book.id));
  const byId = new Map(books.map((book) => [book.id, book]));

  return recommendations.flatMap((item) => {
    const book = byId.get(item.book.id);
    if (!book) return [];
    return [
      {
        book,
        score: item.score,
        kind: item.kind,
        matchedGenres: item.matchedGenres,
        matchedAuthor: item.matchedAuthor,
        basedOn: item.basedOn,
      },
    ];
  });
}
