import { clientKey, handle, json, parseQuery } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getBooksProvider, type ExternalBook } from "@/lib/books";
import { Errors } from "@/lib/errors";
import { externalSearchLimiter } from "@/lib/rate-limit";
import { externalSearchQuerySchema } from "@/lib/validation";

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const cache = new Map<string, { expiresAt: number; items: ExternalBook[] }>();

/**
 * Searches the external catalog (Open Library or Google Books). Public, because the main catalog search
 * uses it to show books that are not in BookRate yet; protected by a per-client rate limit and a short cache.
 */
export const GET = handle(async (req) => {
  const limit = externalSearchLimiter.check(clientKey(req));
  if (!limit.ok) throw Errors.tooManyRequests(limit.retryAfterSeconds);

  const { search } = parseQuery(req, externalSearchQuerySchema);
  const provider = getBooksProvider();

  const key = `${provider.name}:${search.toLowerCase()}`;
  const hit = cache.get(key);
  let results = hit && hit.expiresAt > Date.now() ? hit.items : null;
  if (!results) {
    results = await provider.search(search, 20);
    if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, items: results });
  }

  // Mark books that BookRate already has (same external id or same ISBN) so the UI can link to them.
  const isbns = results.map((book) => book.isbn).filter((isbn): isbn is string => Boolean(isbn));
  const existing = await prisma.book.findMany({
    where: {
      OR: [
        { source: provider.name, externalId: { in: results.map((book) => book.externalId) } },
        ...(isbns.length ? [{ isbn: { in: isbns } }] : []),
      ],
    },
    select: { id: true, externalId: true, source: true, isbn: true },
  });
  const byExternalId = new Map(existing.filter((book) => book.source === provider.name && book.externalId).map((book) => [book.externalId!, book.id]));
  const byIsbn = new Map(existing.filter((book) => book.isbn).map((book) => [book.isbn!, book.id]));

  return json({
    provider: provider.name,
    items: results.map((book) => ({
      ...book,
      existingBookId: byExternalId.get(book.externalId) ?? (book.isbn ? byIsbn.get(book.isbn) : undefined) ?? null,
    })),
  });
});
