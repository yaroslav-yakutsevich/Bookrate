import { handle, json, parseBody, parseQuery } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { bookInputSchema, listBooksQuerySchema } from "@/lib/validation";
import { createBook, listBooks } from "@/lib/services/books";

export const GET = handle(async (req) => {
  const query = parseQuery(req, listBooksQuerySchema);
  return json(await listBooks(query));
});

export const POST = handle(async (req) => {
  const user = await requireUser();
  const input = await parseBody(req, bookInputSchema);
  const book = await createBook(input, { createdById: user.id });
  return json(book, 201);
});
