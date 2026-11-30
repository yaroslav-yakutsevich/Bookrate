import { z } from "zod";
import { handle, json, parseQuery } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getRecommendedBooks } from "@/lib/services/recommendations";

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(30).default(12) });

export const GET = handle(async (req) => {
  const user = await requireUser();
  const { limit } = parseQuery(req, querySchema);
  return json({ items: await getRecommendedBooks(user.id, limit) });
});
