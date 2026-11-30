import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanGenres } from "@/lib/books/genres";
import { GoogleBooksProvider, parseVolume } from "@/lib/books/google";
import { OpenLibraryProvider, parseSearchDoc, parseWorkDescription } from "@/lib/books/openlibrary";
import { ApiError } from "@/lib/errors";

afterEach(() => vi.unstubAllGlobals());

function mockFetch(handler: (url: string) => { status?: number; body?: unknown }) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL) => {
      const url = String(input);
      calls.push(url);
      const { status = 200, body = {} } = handler(url);
      return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    }),
  );
  return calls;
}

describe("cleanGenres", () => {
  it("drops catalog noise and keeps short readable subjects", () => {
    const subjects = ["Accessible book", "Protected DAISY", "Fiction", "Dystopias", "Political fiction", "nyt:hardcover-fiction=2020-01-01", "Totalitarianism and the secret police in a fictional state", "Fiction", "Large type books"];
    // Known English subjects are translated to BookRate's Russian genre names; unknown ones are kept.
    expect(cleanGenres(subjects)).toEqual(["Проза", "Антиутопия", "Political fiction"]);
  });

  it("merges synonyms into one Russian genre", () => {
    expect(cleanGenres(["Science fiction", "Sci-fi", "Dystopian fiction", "Dystopias", "Fantasy"])).toEqual(["Фантастика", "Антиутопия", "Фэнтези"]);
  });

  it("handles missing input and the limit", () => {
    expect(cleanGenres(undefined)).toEqual([]);
    expect(cleanGenres(["One", "Two", "Three", "Four"], 2)).toHaveLength(2);
  });
});

describe("Open Library parsing", () => {
  it("maps a search document", () => {
    const book = parseSearchDoc({
      key: "/works/OL1168083W",
      title: "Nineteen Eighty-Four",
      author_name: ["George Orwell"],
      first_publish_year: 1949,
      isbn: ["0451524934", "9780451524935"],
      cover_i: 7222246,
      subject: ["Dystopias", "Accessible book"],
      language: ["rus", "eng"],
    });
    expect(book).toMatchObject({
      source: "openlibrary",
      externalId: "OL1168083W",
      authors: ["George Orwell"],
      isbn: "9780451524935",
      publishedAt: "1949",
      coverUrl: "https://covers.openlibrary.org/b/id/7222246-L.jpg",
      genres: ["Антиутопия"],
      language: "en",
    });
  });

  it("detects a Russian title regardless of the listed editions", () => {
    const book = parseSearchDoc({ key: "/works/OL2W", title: "Мастер и Маргарита", language: ["eng"] });
    expect(book?.language).toBe("ru");
  });

  it("rejects documents that are not works or have no title", () => {
    expect(parseSearchDoc({ key: "/books/OL1M", title: "X" })).toBeNull();
    expect(parseSearchDoc({ key: "/works/OL1W" })).toBeNull();
  });

  it("reads string and object descriptions and strips source notes", () => {
    expect(parseWorkDescription({ description: "Plain text." })).toBe("Plain text.");
    expect(parseWorkDescription({ description: { value: "Typed text." } })).toBe("Typed text.");
    expect(parseWorkDescription({ description: "Story.\r\n----------\nContains: more" })).toBe("Story.");
    expect(parseWorkDescription(null)).toBeNull();
  });

  it("searches through the API and skips unusable documents", async () => {
    const calls = mockFetch(() => ({
      body: { docs: [{ key: "/works/OL1W", title: "Dune", author_name: ["Frank Herbert"] }, { key: "/authors/OL2A", title: "Bad" }] },
    }));
    const results = await new OpenLibraryProvider().search("dune & more");
    expect(results.map((b) => b.title)).toEqual(["Dune"]);
    expect(calls[0]).toContain("search.json?q=dune%20%26%20more");
  });

  it("merges search data and the work description for getById", async () => {
    mockFetch((url) =>
      url.includes("search.json")
        ? { body: { docs: [{ key: "/works/OL1W", title: "Dune", author_name: ["Frank Herbert"], subject: ["Science fiction"] }] } }
        : { body: { description: "Spice and sand." } },
    );
    const book = await new OpenLibraryProvider().getById("OL1W");
    expect(book).toMatchObject({ title: "Dune", description: "Spice and sand.", genres: ["Фантастика"] });
  });

  it("refuses malformed ids without calling the network", async () => {
    const calls = mockFetch(() => ({}));
    expect(await new OpenLibraryProvider().getById("../../etc")).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it("turns upstream failures into a 502 API error", async () => {
    mockFetch(() => ({ status: 503 }));
    await expect(new OpenLibraryProvider().search("dune")).rejects.toMatchObject({ status: 502, code: "EXTERNAL_API_ERROR" });
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    await expect(new OpenLibraryProvider().search("dune")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("Google Books parsing", () => {
  it("maps a volume, upgrades the cover to https and strips HTML", () => {
    const book = parseVolume({
      id: "zyTCAlFPjgYC",
      volumeInfo: {
        title: "The Road",
        authors: ["Cormac McCarthy"],
        description: "<p>A father &amp; son.</p><br>Walking.",
        publishedDate: "2006-09-26",
        categories: ["Fiction / Post-Apocalyptic"],
        language: "en",
        industryIdentifiers: [{ type: "ISBN_10", identifier: "0307387895" }, { type: "ISBN_13", identifier: "9780307387899" }],
        imageLinks: { thumbnail: "http://books.google.com/books/content?id=x&edge=curl" },
      },
    });
    expect(book).toMatchObject({
      source: "google",
      isbn: "9780307387899",
      publishedAt: "2006-09-26",
      coverUrl: "https://books.google.com/books/content?id=x",
      genres: ["Проза", "Постапокалипсис"],
      language: "en",
    });
    expect(book?.description).toBe("A father & son.\nWalking.");
  });

  it("falls back to the title script when the catalog gives no language", () => {
    expect(parseVolume({ id: "abcd", volumeInfo: { title: "Война и мир" } })?.language).toBe("ru");
    expect(parseVolume({ id: "abcd", volumeInfo: { title: "War and Peace" } })?.language).toBe("und");
  });

  it("sends the API key only when configured", async () => {
    const calls = mockFetch(() => ({ body: { items: [] } }));
    await new GoogleBooksProvider().search("road");
    await new GoogleBooksProvider("secret").search("road");
    expect(calls[0]).not.toContain("key=");
    expect(calls[1]).toContain("key=secret");
  });
});
