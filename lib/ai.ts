import { createHash } from "node:crypto";
import { env } from "@/lib/env";
import type { Recommendation } from "@/lib/recommendations";

export interface ExplanationContext {
  recommended: {
    title: string;
    author: string;
    genres: string[];
    description: string | null;
  };
  likedBooks: { title: string; author: string; genres: string[]; rating: number }[];
  matchedGenres: string[];
  sameAuthorAsLikedBook: boolean;
}

export type ExplanationResult =
  | { status: "ok"; explanation: string }
  | { status: "unavailable" };

export function buildContext(
  recommendation: Recommendation,
  description: string | null,
  liked: { book: { title: string; authorName: string; genres: string[] }; rating: number }[],
): ExplanationContext {
  return {
    recommended: {
      title: recommendation.book.title,
      author: recommendation.book.authorName,
      genres: recommendation.book.genres,
      description: description ? description.slice(0, 700) : null,
    },
    likedBooks: liked.map((item) => ({
      title: item.book.title,
      author: item.book.authorName,
      genres: item.book.genres,
      rating: item.rating,
    })),
    matchedGenres: recommendation.matchedGenres,
    sameAuthorAsLikedBook: recommendation.matchedAuthor,
  };
}

function systemPrompt(language: string): string {
  return [
    "You write a short explanation of why a reader may enjoy a recommended book.",
    `Write in ${language}. Use 2 to 4 sentences and no lists, headings or markdown.`,
    "Use ONLY the facts in the JSON the user sends: the recommended book (title, author, genres, description),",
    "the books the reader rated highly with their ratings, the genres they share, and whether the author is the same.",
    "Never invent plot details, themes, awards, quotes or facts that are not in that JSON.",
    "If the description is missing, base the explanation only on the shared genres, the author and the reader's ratings.",
    "Mention at least one book the reader rated highly by its title. Address the reader as 'you'.",
  ].join(" ");
}

// Small in-process cache so repeated page views do not pay for the same explanation twice.
const cache = new Map<string, { value: string; expiresAt: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

export function cacheKey(userId: string, bookId: string, context: ExplanationContext): string {
  const digest = createHash("sha256").update(JSON.stringify(context)).digest("hex").slice(0, 16);
  return `${userId}:${bookId}:${digest}`;
}

export function isAiConfigured(): boolean {
  return Boolean(env().OPENAI_API_KEY);
}

export async function generateExplanation(key: string, context: ExplanationContext): Promise<ExplanationResult> {
  const apiKey = env().OPENAI_API_KEY;
  if (!apiKey) return { status: "unavailable" };

  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return { status: "ok", explanation: hit.value };

  try {
    const { OPENAI_BASE_URL: baseUrl, OPENAI_MODEL: model } = env();
    // OpenAI's newer models reject `max_tokens`, while most compatible providers only know `max_tokens`.
    // The limit is generous because some models (e.g. Gemini 2.5) count hidden reasoning tokens against it.
    const limit = baseUrl === "https://api.openai.com/v1" ? { max_completion_tokens: 1024 } : { max_tokens: 1024 };

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt(env().AI_RESPONSE_LANGUAGE) },
          { role: "user", content: JSON.stringify(context) },
        ],
        ...limit,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
      console.error(`[ai] AI request failed with status ${response.status}`);
      return { status: "unavailable" };
    }

    const data = (await response.json()) as { choices?: { message?: { content?: string | null } }[] };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return { status: "unavailable" };

    if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, { value: text, expiresAt: Date.now() + CACHE_TTL_MS });
    return { status: "ok", explanation: text };
  } catch (error) {
    console.error("[ai] AI request error", error instanceof Error ? error.message : error);
    return { status: "unavailable" };
  }
}
