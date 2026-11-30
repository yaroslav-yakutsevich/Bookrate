import { handle, json, parseBody } from "@/lib/api";
import { getBooksProvider } from "@/lib/books";
import { Errors } from "@/lib/errors";
import { requireUser } from "@/lib/session";
import { bookInputSchema, importBookSchema } from "@/lib/validation";
import { createBook, findBookByIsbn, findImportedBook } from "@/lib/services/books";

/** Saves a book found in the external catalog into BookRate's own database. */
export const POST = handle(async (req) => {
  const user = await requireUser();
  const { source, externalId } = await parseBody(req, importBookSchema);

  const existing = await findImportedBook(source, externalId);
  if (existing) return json(existing, 200);

  const external = await getBooksProvider(source).getById(externalId);
  if (!external) throw Errors.notFound("EXTERNAL_BOOK_NOT_FOUND", "Book not found in the external catalog");

  // The same edition may already have been added manually (or from another source): reuse it.
  const isbn = external.isbn && /^(\d{9}[\dX]|\d{13})$/i.test(external.isbn) ? external.isbn.toUpperCase() : null;
  if (isbn) {
    const duplicate = await findBookByIsbn(isbn);
    if (duplicate) return json(duplicate, 200);
  }

  // Run the external data through the same validation as manual input.
  const input = bookInputSchema.parse({
    title: external.title.slice(0, 300),
    author: external.authors[0]?.slice(0, 200) ?? "Unknown author",
    description: external.description?.slice(0, 5000) ?? null,
    isbn,
    coverUrl: external.coverUrl,
    publishedAt: external.publishedAt ?? "",
    language: external.language,
    genres: external.genres.slice(0, 8),
  });

  const book = await createBook(input, { createdById: user.id, source, externalId });
  return json(book, 201);
});
