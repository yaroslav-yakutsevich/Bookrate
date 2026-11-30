import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Recommendation } from "@/lib/recommendations";

const recommendation: Recommendation = {
  book: { id: "bnw", title: "Brave New World", authorId: "a1", authorName: "Aldous Huxley", genres: ["Dystopia", "Science Fiction"], ratingAverage: 4.2, ratingCount: 5 },
  score: 8,
  kind: "personalized",
  matchedGenres: ["Dystopia", "Science Fiction"],
  matchedAuthor: false,
  communityBonus: true,
  basedOn: [{ bookId: "1984", title: "1984", rating: 5 }],
};
const liked = [{ book: { title: "1984", authorName: "George Orwell", genres: ["Dystopia"] }, rating: 5 }];

async function loadAi(env: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgresql://x:y@localhost/z");
  vi.stubEnv("AUTH_SECRET", "test");
  vi.stubEnv("OPENAI_API_KEY", "");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("@/lib/ai");
}

const okResponse = (content: string | null) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AI explanation", () => {
  it("builds a context with only data from the catalog and the user's ratings", async () => {
    const ai = await loadAi({});
    const context = ai.buildContext(recommendation, "x".repeat(2000), liked);
    expect(context.recommended.description).toHaveLength(700);
    expect(context.likedBooks).toEqual([{ title: "1984", author: "George Orwell", genres: ["Dystopia"], rating: 5 }]);
    expect(context.matchedGenres).toEqual(["Dystopia", "Science Fiction"]);
    expect(JSON.stringify(context)).not.toMatch(/userId|email|password/i);
  });

  it("is unavailable and makes no request without an API key", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const ai = await loadAi({});
    expect(ai.isAiConfigured()).toBe(false);
    const context = ai.buildContext(recommendation, null, liked);
    expect(await ai.generateExplanation("k", context)).toEqual({ status: "unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the model's text and sends a constrained prompt", async () => {
    const fetchMock = vi.fn(async () => okResponse("  Вы высоко оценили 1984. Эта книга тоже антиутопия.  "));
    vi.stubGlobal("fetch", fetchMock);
    const ai = await loadAi({ OPENAI_API_KEY: "sk-test", OPENAI_MODEL: "test-model" });
    const context = ai.buildContext(recommendation, "Описание.", liked);

    const result = await ai.generateExplanation("k1", context);
    expect(result).toEqual({ status: "ok", explanation: "Вы высоко оценили 1984. Эта книга тоже антиутопия." });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer sk-test");
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe("test-model");
    expect(body.messages[0].content).toMatch(/ONLY the facts/);
    expect(body.messages[0].content).toMatch(/Never invent/);
    expect(body.messages[0].content).toMatch(/Russian/);
    expect(JSON.parse(body.messages[1].content).recommended.title).toBe("Brave New World");
  });

  it("caches explanations so repeated views do not call the API again", async () => {
    const fetchMock = vi.fn(async () => okResponse("Текст."));
    vi.stubGlobal("fetch", fetchMock);
    const ai = await loadAi({ OPENAI_API_KEY: "sk-test" });
    const context = ai.buildContext(recommendation, null, liked);
    const key = ai.cacheKey("user1", "bnw", context);

    await ai.generateExplanation(key, context);
    await ai.generateExplanation(key, context);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const changed = ai.buildContext(recommendation, null, [{ ...liked[0], rating: 4 }]);
    expect(ai.cacheKey("user1", "bnw", changed)).not.toBe(key);
  });

  it.each([
    ["HTTP error", () => new Response("{}", { status: 429 })],
    ["empty answer", () => okResponse(null)],
    ["malformed body", () => new Response("not json", { status: 200 })],
  ])("degrades to 'unavailable' on %s", async (_name, make) => {
    vi.stubGlobal("fetch", vi.fn(async () => make()));
    const ai = await loadAi({ OPENAI_API_KEY: "sk-test" });
    const context = ai.buildContext(recommendation, null, liked);
    expect(await ai.generateExplanation("k-" + _name, context)).toEqual({ status: "unavailable" });
  });

  it("degrades to 'unavailable' on a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    const ai = await loadAi({ OPENAI_API_KEY: "sk-test" });
    const context = ai.buildContext(recommendation, null, liked);
    expect(await ai.generateExplanation("k-net", context)).toEqual({ status: "unavailable" });
  });
});

describe("AI provider settings", () => {
  it("sends requests to a custom OpenAI-compatible base URL with max_tokens", async () => {
    const fetchMock = vi.fn(async () => okResponse("Текст."));
    vi.stubGlobal("fetch", fetchMock);
    const ai = await loadAi({
      OPENAI_API_KEY: "gem-key",
      OPENAI_BASE_URL: "https://generativelanguage.googleapis.com/v1beta/openai/",
      OPENAI_MODEL: "gemini-2.5-flash",
    });
    const context = ai.buildContext(recommendation, null, liked);

    expect(await ai.generateExplanation("k-gemini", context)).toEqual({ status: "ok", explanation: "Текст." });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer gem-key");
    const body = JSON.parse(init.body as string);
    expect(body.model).toBe("gemini-2.5-flash");
    expect(body.max_tokens).toBe(1024);
    expect(body).not.toHaveProperty("max_completion_tokens");
  });

  it("uses max_completion_tokens for the default OpenAI endpoint", async () => {
    const fetchMock = vi.fn(async () => okResponse("Текст."));
    vi.stubGlobal("fetch", fetchMock);
    const ai = await loadAi({ OPENAI_API_KEY: "sk-test" });
    await ai.generateExplanation("k-openai", ai.buildContext(recommendation, null, liked));
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.max_completion_tokens).toBe(1024);
    expect(body).not.toHaveProperty("max_tokens");
  });
});
