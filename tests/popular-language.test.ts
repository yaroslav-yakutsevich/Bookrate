import { describe, expect, it } from "vitest";
import { detectLanguage, normalizeLanguageCode } from "@/lib/languages";
import { selectWithLanguageShare } from "@/lib/popular";
import { createRateLimiter } from "@/lib/rate-limit";

type Item = { id: number; lang: "ru" | "en" };
const isRu = (item: Item) => item.lang === "ru";
const make = (langs: ("ru" | "en")[]): Item[] => langs.map((lang, id) => ({ id, lang }));

describe("selectWithLanguageShare", () => {
  it("takes about 80% Russian-language items and keeps popularity order", () => {
    // Alternating ranking: the most popular items are an even mix of languages.
    const ranked = make(Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? "ru" : "en")));
    const result = selectWithLanguageShare(ranked, 10, isRu);
    expect(result).toHaveLength(10);
    expect(result.filter(isRu)).toHaveLength(8);
    expect(result.map((item) => item.id)).toEqual([...result.map((item) => item.id)].sort((a, b) => a - b));
  });

  it("lets a very popular foreign book in but not more than the share allows", () => {
    const ranked = make(["en", "en", "en", "ru", "ru", "ru", "ru", "ru", "ru", "ru", "ru", "ru"]);
    const result = selectWithLanguageShare(ranked, 10, isRu);
    expect(result.filter((item) => !isRu(item))).toHaveLength(2);
    expect(result.filter(isRu)).toHaveLength(8);
  });

  it("fills the shelf with foreign items when there are not enough Russian ones", () => {
    const ranked = make(["ru", "en", "en", "en", "en", "en"]);
    const result = selectWithLanguageShare(ranked, 5, isRu);
    expect(result).toHaveLength(5);
    expect(result.filter(isRu)).toHaveLength(1);
  });

  it("fills the shelf with Russian items when there are not enough foreign ones", () => {
    const ranked = make(["ru", "ru", "ru", "ru", "ru", "ru", "ru", "ru", "ru", "en"]);
    const result = selectWithLanguageShare(ranked, 10, isRu);
    expect(result).toHaveLength(10);
  });

  it("copes with short lists", () => {
    expect(selectWithLanguageShare([], 10, isRu)).toEqual([]);
    expect(selectWithLanguageShare(make(["en"]), 10, isRu)).toHaveLength(1);
  });
});

describe("language detection", () => {
  it("treats a Cyrillic title as Russian whatever the editions say", () => {
    expect(detectLanguage("Мастер и Маргарита", ["eng"])).toBe("ru");
  });

  it("prefers English among listed editions, then the first known language", () => {
    expect(detectLanguage("Dune", ["fre", "eng", "rus"])).toBe("en");
    expect(detectLanguage("Solaris", ["pol", "fre"])).toBe("pl");
    expect(detectLanguage("Solaris", [])).toBe("und");
    expect(detectLanguage("Solaris", ["xxx"])).toBe("und");
  });

  it("normalises catalog language codes", () => {
    expect(normalizeLanguageCode("ru")).toBe("ru");
    expect(normalizeLanguageCode("en-US")).toBe("en");
    expect(normalizeLanguageCode("rus")).toBe("ru");
    expect(normalizeLanguageCode(undefined)).toBe("und");
  });
});

describe("rate limiter", () => {
  it("allows the limit, blocks the excess and recovers after the window", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("a", 10).ok).toBe(true);
    const blocked = limiter.check("a", 20);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
    expect(limiter.check("b", 20).ok).toBe(true);
    expect(limiter.check("a", 1001).ok).toBe(true);
  });
});

import { searchVariants } from "@/lib/search";

describe("searchVariants", () => {
  it("covers lower, upper, capitalised and title case so Cyrillic search does not depend on DB locale", () => {
    expect(searchVariants("мастер и маргарита")).toEqual(["мастер и маргарита", "МАСТЕР И МАРГАРИТА", "Мастер и маргарита", "Мастер И Маргарита"]);
    expect(searchVariants("Дюна")).toEqual(["Дюна", "дюна", "ДЮНА"]);
  });

  it("ignores blank queries", () => {
    expect(searchVariants("   ")).toEqual([]);
  });
});
