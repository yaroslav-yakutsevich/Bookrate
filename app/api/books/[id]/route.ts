import { handle, json, parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { bookUpdateSchema } from "@/lib/validation";
import { deleteBook, getBook, updateBook } from "@/lib/services/books";

type Params = { id: string };

export const GET = handle<Params>(async (_req, { params }) => {
  const { id } = await params;
  return json(await getBook(id));
});

export const PUT = handle<Params>(async (req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const input = await parseBody(req, bookUpdateSchema);
  return json(await updateBook(id, input));
});

export const DELETE = handle<Params>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  await deleteBook(id);
  return new Response(null, { status: 204 });
});
