export type BookSource = "openlibrary" | "google";

/** Provider-neutral shape of a book found in an external catalog. */
export interface ExternalBook {
  source: BookSource;
  externalId: string;
  title: string;
  authors: string[];
  description: string | null;
  isbn: string | null;
  coverUrl: string | null;
  /** "YYYY" or "YYYY-MM-DD" */
  publishedAt: string | null;
  genres: string[];
  /** ISO 639-1 code, or "und" when it cannot be determined. */
  language: string;
}

/** Implement this interface to plug in another catalog; nothing else in the app depends on a concrete API. */
export interface BooksProvider {
  readonly name: BookSource;
  search(query: string, limit?: number): Promise<ExternalBook[]>;
  getById(externalId: string): Promise<ExternalBook | null>;
}
