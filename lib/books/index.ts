import { env } from "@/lib/env";
import { GoogleBooksProvider } from "./google";
import { OpenLibraryProvider } from "./openlibrary";
import type { BookSource, BooksProvider } from "./provider";

/** Provider used for searching; switch with BOOKS_PROVIDER=openlibrary|google. */
export function getBooksProvider(source?: BookSource): BooksProvider {
  const name = source ?? env().BOOKS_PROVIDER;
  return name === "google" ? new GoogleBooksProvider(env().BOOKS_API_KEY) : new OpenLibraryProvider(env().OPENLIBRARY_BASE_URL);
}

export type { BooksProvider, ExternalBook, BookSource } from "./provider";
