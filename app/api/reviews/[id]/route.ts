import { handle, json, parseBody } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { reviewUpdateSchema } from "@/lib/validation";
import { deleteReview, updateReview } from "@/lib/services/reviews";

type Params = { id: string };

export const PUT = handle<Params>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await parseBody(req, reviewUpdateSchema);
  return json(await updateReview(user, id, input));
});

export const DELETE = handle<Params>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  await deleteReview(user, id);
  return new Response(null, { status: 204 });
});
