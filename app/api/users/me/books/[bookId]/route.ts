import { handle } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { removeFromLibrary } from "@/lib/services/library";

export const DELETE = handle<{ bookId: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const { bookId } = await params;
  await removeFromLibrary(user.id, bookId);
  return new Response(null, { status: 204 });
});
