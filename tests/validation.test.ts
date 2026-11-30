import { describe, expect, it } from "vitest";
import { bookInputSchema, bookUpdateSchema, registerSchema, reviewCreateSchema, reviewUpdateSchema } from "@/lib/validation";

describe("rating", () => {
  it.each([1, 1.5, 3, 4.5, 5])("accepts %s", (rating) => {
    expect(reviewCreateSchema.safeParse({ rating }).success).toBe(true);
  });

  it.each([0, 0.5, 0.7, 2.25, 5.5, 6, -1, "4"])("rejects %s", (rating) => {
    expect(reviewCreateSchema.safeParse({ rating }).success).toBe(false);
  });

  it("normalises empty review text to null and trims text", () => {
    expect(reviewCreateSchema.parse({ rating: 4, text: "   " }).text).toBeNull();
    expect(reviewCreateSchema.parse({ rating: 4, text: " good " }).text).toBe("good");
    expect(reviewCreateSchema.safeParse({ rating: 4, text: "x".repeat(3001) }).success).toBe(false);
  });

  it("requires something to update", () => {
    expect(reviewUpdateSchema.safeParse({}).success).toBe(false);
    expect(reviewUpdateSchema.safeParse({ text: null }).success).toBe(true);
  });
});

describe("registration", () => {
  const valid = { username: "reader_42", email: "Reader@Example.com ", password: "Secret123" };

  it("accepts valid data and lowercases the email", () => {
    expect(registerSchema.parse(valid).email).toBe("reader@example.com");
  });

  it.each([
    [{ ...valid, username: "ab" }, "short username"],
    [{ ...valid, username: "bad name!" }, "illegal characters"],
    [{ ...valid, email: "not-an-email" }, "bad email"],
    [{ ...valid, password: "short1" }, "short password"],
    [{ ...valid, password: "onlyletters" }, "no digit"],
    [{ ...valid, password: "12345678" }, "no letter"],
  ])("rejects %j (%s)", (input) => {
    expect(registerSchema.safeParse(input).success).toBe(false);
  });
});

describe("books", () => {
  it("normalises optional fields and parses dates", () => {
    const book = bookInputSchema.parse({ title: " Dune ", author: "Frank Herbert", isbn: "978-0-441-01359-3", coverUrl: "", publishedAt: "1965", genres: ["Science Fiction"] });
    expect(book.title).toBe("Dune");
    expect(book.isbn).toBe("9780441013593");
    expect(book.coverUrl).toBeNull();
    expect(book.publishedAt?.toISOString()).toBe("1965-01-01T00:00:00.000Z");
  });

  it("requires title and author and validates ISBN, cover URL, date and genre count", () => {
    expect(bookInputSchema.safeParse({ title: "", author: "A" }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "T", author: "" }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "T", author: "A", isbn: "123" }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "T", author: "A", coverUrl: "ftp://x" }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "T", author: "A", publishedAt: "yesterday" }).success).toBe(false);
    expect(bookInputSchema.safeParse({ title: "T", author: "A", genres: Array(9).fill("g") }).success).toBe(false);
  });

  it("allows partial updates but not empty ones", () => {
    expect(bookUpdateSchema.safeParse({}).success).toBe(false);
    expect(bookUpdateSchema.parse({ title: "New" })).toEqual({ title: "New" });
  });

  it("validates the Belarus price range and the language", () => {
    const base = { title: "T", author: "A" };
    expect(bookInputSchema.parse({ ...base, priceMinByn: 15, priceMaxByn: 25.5, language: "RU" })).toMatchObject({ priceMinByn: 15, priceMaxByn: 25.5, language: "ru" });
    expect(bookInputSchema.parse(base)).toMatchObject({ priceMinByn: null, priceMaxByn: null, language: "ru" });
    expect(bookInputSchema.safeParse({ ...base, priceMinByn: 15 }).success).toBe(false);
    expect(bookInputSchema.safeParse({ ...base, priceMinByn: 30, priceMaxByn: 20 }).success).toBe(false);
    expect(bookInputSchema.safeParse({ ...base, priceMinByn: 0, priceMaxByn: 20 }).success).toBe(false);
    expect(bookInputSchema.safeParse({ ...base, priceMinByn: -5, priceMaxByn: 20 }).success).toBe(false);
    expect(bookInputSchema.safeParse({ ...base, language: "russian language" }).success).toBe(false);
  });

  it("allows clearing the price on update but not setting half of it", () => {
    expect(bookUpdateSchema.safeParse({ priceMinByn: null, priceMaxByn: null }).success).toBe(true);
    expect(bookUpdateSchema.safeParse({ priceMinByn: 10, priceMaxByn: 20 }).success).toBe(true);
    expect(bookUpdateSchema.safeParse({ priceMinByn: 10 }).success).toBe(false);
    expect(bookUpdateSchema.safeParse({ language: "en" }).success).toBe(true);
  });
});
