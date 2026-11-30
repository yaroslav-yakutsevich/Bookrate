export interface BookDTO {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  coverUrl: string | null;
  publishedAt: string | null;
  source: string;
  /** Edition language, ISO 639-1 ("und" = unknown). */
  language: string;
  /** Indicative retail price range in Belarus (BYN), null when unknown. */
  price: { minByn: number; maxByn: number } | null;
  createdAt: string;
  author: { id: string; name: string };
  genres: { id: string; name: string }[];
  rating: { average: number | null; count: number };
}

export interface AuthorDTO {
  id: string;
  name: string;
  biography: string | null;
  language: string | null;
  createdAt: string;
  bookCount: number;
}

export interface ReviewDTO {
  id: string;
  bookId: string;
  rating: number;
  text: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; username: string };
}

export type LibraryStatus = "WANT_TO_READ" | "READ";

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
