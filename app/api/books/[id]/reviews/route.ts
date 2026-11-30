import { handle, json, parseBody, parseQuery } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { paginationQuerySchema, reviewCreateSchema } from "@/lib/validation";
import { createReview, listBookReviews } from "@/lib/services/reviews";

type Params = { id: string };

export const GET = handle<Params>(async (req, { params }) => {
  const { id } = await params;
  const { page, pageSize } = parseQuery(req, paginationQuerySchema);
  return json(await listBookReviews(id, { page, pageSize }));
});

export const POST = handle<Params>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await parseBody(req, reviewCreateSchema);
  return json(await createReview(user, id, input), 201);
});
