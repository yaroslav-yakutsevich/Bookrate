/**
 * Explainable recommendation logic. Pure functions: no database, no AI.
 *
 * A book the user rated >= LIKE_THRESHOLD is "liked". A candidate book earns points for:
 *   +3 for every genre it shares with the liked books
 *   +2 if its author wrote a liked book
 *   +2 if the community rates it highly (average >= HIGH_COMMUNITY_RATING from >= 2 ratings)
 * Only candidates that match the user's own taste (genre or author) count as personalised;
 * the community bonus alone never qualifies a book. Remaining slots are filled with popular books.
 */

export const LIKE_THRESHOLD = 4;
export const HIGH_COMMUNITY_RATING = 4;
export const POINTS = { genre: 3, author: 2, community: 2 } as const;

export interface ScoredBookInput {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  genres: string[];
  ratingAverage: number | null;
  ratingCount: number;
}

export interface UserRating {
  book: ScoredBookInput;
  rating: number;
}

export interface Recommendation {
  book: ScoredBookInput;
  score: number;
  kind: "personalized" | "popular";
  matchedGenres: string[];
  matchedAuthor: boolean;
  communityBonus: boolean;
  /** Liked books that explain why this one was suggested. */
  basedOn: { bookId: string; title: string; rating: number }[];
}

const norm = (value: string) => value.trim().toLowerCase();

function hasHighCommunityRating(book: ScoredBookInput): boolean {
  return book.ratingCount >= 2 && book.ratingAverage !== null && book.ratingAverage >= HIGH_COMMUNITY_RATING;
}

function compareRecommendations(a: Recommendation, b: Recommendation): number {
  return (
    b.score - a.score ||
    (b.book.ratingAverage ?? 0) - (a.book.ratingAverage ?? 0) ||
    b.book.ratingCount - a.book.ratingCount ||
    a.book.title.localeCompare(b.book.title)
  );
}

export function scoreCandidate(candidate: ScoredBookInput, liked: UserRating[]): Recommendation {
  const likedGenres = new Set(liked.flatMap((item) => item.book.genres.map(norm)));
  const likedAuthorIds = new Set(liked.map((item) => item.book.authorId));

  const matchedGenres = candidate.genres.filter((genre) => likedGenres.has(norm(genre)));
  const matchedAuthor = likedAuthorIds.has(candidate.authorId);
  const communityBonus = hasHighCommunityRating(candidate);

  const matchedGenreSet = new Set(matchedGenres.map(norm));
  const basedOn = liked
    .filter(
      (item) =>
        item.book.authorId === candidate.authorId || item.book.genres.some((genre) => matchedGenreSet.has(norm(genre))),
    )
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3)
    .map((item) => ({ bookId: item.book.id, title: item.book.title, rating: item.rating }));

  const personal = matchedGenres.length > 0 || matchedAuthor;
  const score =
    matchedGenres.length * POINTS.genre +
    (matchedAuthor ? POINTS.author : 0) +
    (personal && communityBonus ? POINTS.community : 0);

  return {
    book: candidate,
    score,
    kind: personal ? "personalized" : "popular",
    matchedGenres,
    matchedAuthor,
    communityBonus,
    basedOn,
  };
}

export interface RecommendationInput {
  candidates: ScoredBookInput[];
  ratings: UserRating[];
  excludeBookIds: Set<string>;
  limit?: number;
}

export function computeRecommendations({ candidates, ratings, excludeBookIds, limit = 12 }: RecommendationInput): Recommendation[] {
  const liked = ratings.filter((item) => item.rating >= LIKE_THRESHOLD);
  const available = candidates.filter((book) => !excludeBookIds.has(book.id));

  const scored = available.map((book) => scoreCandidate(book, liked));
  const personalized = scored.filter((item) => item.kind === "personalized").sort(compareRecommendations);

  if (personalized.length >= limit) return personalized.slice(0, limit);

  // Cold start or a small catalog: fill the rest with the most popular books.
  const popular = scored
    .filter((item) => item.kind === "popular")
    .map((item) => ({ ...item, score: 0 }))
    .sort((a, b) => b.book.ratingCount - a.book.ratingCount || (b.book.ratingAverage ?? 0) - (a.book.ratingAverage ?? 0) || a.book.title.localeCompare(b.book.title));

  return [...personalized, ...popular].slice(0, limit);
}
