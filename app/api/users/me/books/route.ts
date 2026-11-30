import { z } from "zod";
import { handle, json, parseBody, parseQuery } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { libraryAddSchema } from "@/lib/validation";
import { listLibrary, setLibraryStatus } from "@/lib/services/library";

const querySchema = z.object({ status: z.enum(["WANT_TO_READ", "READ"]).optional() });

export const GET = handle(async (req) => {
  const user = await requireUser();
  const { status } = parseQuery(req, querySchema);
  return json({ items: await listLibrary(user.id, status) });
});

export const POST = handle(async (req) => {
  const user = await requireUser();
  const { bookId, status } = await parseBody(req, libraryAddSchema);
  const { created, entry } = await setLibraryStatus(user.id, bookId, status);
  return json(
    { bookId: entry.bookId, status: entry.status, addedAt: entry.addedAt.toISOString(), updatedAt: entry.updatedAt.toISOString() },
    created ? 201 : 200,
  );
});
