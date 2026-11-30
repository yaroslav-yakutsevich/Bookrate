import { handle, json } from "@/lib/api";
import { buildContext, cacheKey, generateExplanation } from "@/lib/ai";
import { findBook } from "@/lib/services/books";
import { Errors } from "@/lib/errors";
import { AI_INSUFFICIENT_DATA_MESSAGE, AI_UNAVAILABLE_MESSAGE } from "@/lib/messages";
import { requireUser } from "@/lib/session";
import { getRecommendationForBook, getTopRatedByUser } from "@/lib/services/recommendations";

export const POST = handle<{ bookId: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const { bookId } = await params;

  const book = await findBook(bookId);
  if (!book) throw Errors.notFound("BOOK_NOT_FOUND", "Book not found");

  // Explain only books that the rule-based engine really recommends to this user.
  const recommendation = await getRecommendationForBook(user.id, bookId);
  if (!recommendation || recommendation.basedOn.length === 0) {
    return json({ status: "insufficient_data", explanation: null, message: AI_INSUFFICIENT_DATA_MESSAGE, basedOn: [] });
  }

  const liked = await getTopRatedByUser(user.id);
  const context = buildContext(recommendation, book.description, liked);
  const result = await generateExplanation(cacheKey(user.id, bookId, context), context);

  if (result.status === "unavailable") {
    return json({ status: "unavailable", explanation: null, message: AI_UNAVAILABLE_MESSAGE, basedOn: recommendation.basedOn });
  }
  return json({ status: "ok", explanation: result.explanation, message: null, basedOn: recommendation.basedOn });
});
