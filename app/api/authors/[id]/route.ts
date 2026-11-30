import { handle, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { authorUpdateSchema } from "@/lib/validation";
import { getAuthor, updateAuthor } from "@/lib/services/authors";
import { listBooks } from "@/lib/services/books";

type Params = { id: string };

export const GET = handle<Params>(async (_req, { params }) => {
  const { id } = await params;
  const author = await getAuthor(id);
  const books = await listBooks({ authorId: id, sort: "popular", pageSize: 50 });
  return json({ ...author, books: books.items });
});

export const PUT = handle<Params>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const input = await parseBody(req, authorUpdateSchema);
  return json(await updateAuthor(id, input));
});
