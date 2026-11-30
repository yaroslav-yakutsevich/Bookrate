import { z } from "zod";
import { handle, json, parseQuery } from "@/lib/api";
import { listPopularBooks } from "@/lib/services/books";

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(30).default(10) });

/** Most rated books; about 80% are Russian-language editions. */
export const GET = handle(async (req) => {
  const { limit } = parseQuery(req, querySchema);
  return json({ items: await listPopularBooks(limit) });
});
