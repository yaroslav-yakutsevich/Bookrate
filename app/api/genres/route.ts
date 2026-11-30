import { handle, json } from "@/lib/api";
import { listGenres } from "@/lib/services/books";

export const GET = handle(async () => json({ items: await listGenres() }));
