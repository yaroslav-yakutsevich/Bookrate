import { handle, json, parseQuery } from "@/lib/api";
import { paginationQuerySchema } from "@/lib/validation";
import { listAuthors } from "@/lib/services/authors";

export const GET = handle(async (req) => {
  return json(await listAuthors(parseQuery(req, paginationQuerySchema)));
});
