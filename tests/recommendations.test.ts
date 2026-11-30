import { describe, expect, it } from "vitest";
import {
  POINTS,
  computeRecommendations,
  scoreCandidate,
  type ScoredBookInput,
  type UserRating,
} from "@/lib/recommendations";

let counter = 0;
function book(overrides: Partial<ScoredBookInput> & { title: string }): ScoredBookInput {
  counter += 1;
  return {
    id: overrides.id ?? `b${counter}`,
    authorId: "a-default",
    authorName: "Someone",
    genres: [],
    ratingAverage: null,
    ratingCount: 0,
    ...overrides,
  };
}

const orwell = "a-orwell";
const liked1984: UserRating = {
  book: book({ id: "1984", title: "1984", authorId: orwell, authorName: "Orwell", genres: ["Dystopia", "Classic"] }),
  rating: 5,
};
const dune: UserRating = { book: book({ id: "dune", title: "Dune", authorId: "a-herbert", genres: ["Science Fiction"] }), rating: 4.5 };

describe("scoreCandidate", () => {
  it("gives +3 for each shared genre", () => {
    const candidate = book({ title: "We", genres: ["Dystopia", "Classic", "Science Fiction"] });
    const result = scoreCandidate(candidate, [liked1984, dune]);
    expect(result.matchedGenres).toEqual(["Dystopia", "Classic", "Science Fiction"]);
    expect(result.score).toBe(3 * POINTS.genre);
    expect(result.kind).toBe("personalized");
  });

  it("gives +2 when the author wrote a liked book", () => {
    const candidate = book({ title: "Animal Farm", authorId: orwell, genres: ["Satire"] });
    const result = scoreCandidate(candidate, [liked1984]);
    expect(result.matchedAuthor).toBe(true);
    expect(result.score).toBe(POINTS.author);
    expect(result.kind).toBe("personalized");
  });

  it("adds +2 for a high community rating only when the book already matches the user's taste", () => {
    const matching = book({ title: "A", genres: ["Dystopia"], ratingAverage: 4.4, ratingCount: 3 });
    expect(scoreCandidate(matching, [liked1984]).score).toBe(POINTS.genre + POINTS.community);

    const unrelated = book({ title: "B", genres: ["Romance"], ratingAverage: 5, ratingCount: 10 });
    const result = scoreCandidate(unrelated, [liked1984]);
    expect(result.score).toBe(0);
    expect(result.kind).toBe("popular");
  });

  it("ignores the community bonus with fewer than two ratings or an average below 4", () => {
    expect(scoreCandidate(book({ title: "A", genres: ["Dystopia"], ratingAverage: 5, ratingCount: 1 }), [liked1984]).communityBonus).toBe(false);
    expect(scoreCandidate(book({ title: "B", genres: ["Dystopia"], ratingAverage: 3.9, ratingCount: 9 }), [liked1984]).communityBonus).toBe(false);
  });

  it("matches genres case-insensitively", () => {
    const result = scoreCandidate(book({ title: "A", genres: ["dystopia"] }), [liked1984]);
    expect(result.matchedGenres).toEqual(["dystopia"]);
  });

  it("explains the match with the highest rated liked books first", () => {
    const candidate = book({ title: "A", genres: ["Dystopia", "Science Fiction"] });
    const result = scoreCandidate(candidate, [dune, liked1984]);
    expect(result.basedOn.map((item) => item.title)).toEqual(["1984", "Dune"]);
  });
});

describe("computeRecommendations", () => {
  const candidates = [
    book({ id: "bnw", title: "Brave New World", genres: ["Dystopia", "Science Fiction"], ratingAverage: 4.5, ratingCount: 2 }),
    book({ id: "pp", title: "Pride and Prejudice", genres: ["Romance"], ratingAverage: 4.8, ratingCount: 9 }),
    book({ id: "f451", title: "Fahrenheit 451", genres: ["Dystopia"], ratingAverage: 4, ratingCount: 1 }),
    liked1984.book,
    dune.book,
  ];

  it("only treats books rated 4 or higher as liked", () => {
    const disliked: UserRating = { book: liked1984.book, rating: 3.5 };
    const result = computeRecommendations({ candidates, ratings: [disliked], excludeBookIds: new Set(["1984"]) });
    expect(result.every((item) => item.kind === "popular")).toBe(true);
  });

  it("ranks by score and never returns excluded books (read or want to read)", () => {
    const result = computeRecommendations({
      candidates,
      ratings: [liked1984, dune],
      excludeBookIds: new Set(["1984", "dune", "f451"]),
    });
    const ids = result.map((item) => item.book.id);
    expect(ids).not.toContain("1984");
    expect(ids).not.toContain("dune");
    expect(ids).not.toContain("f451");
    expect(ids[0]).toBe("bnw");
    expect(result[0].kind).toBe("personalized");
  });

  it("falls back to popular books for a new user, most rated first", () => {
    const result = computeRecommendations({ candidates, ratings: [], excludeBookIds: new Set() });
    expect(result.every((item) => item.kind === "popular" && item.score === 0)).toBe(true);
    expect(result[0].book.id).toBe("pp");
  });

  it("respects the limit and puts personalised books before popular fillers", () => {
    const result = computeRecommendations({ candidates, ratings: [liked1984], excludeBookIds: new Set(["1984"]), limit: 3 });
    expect(result).toHaveLength(3);
    const kinds = result.map((item) => item.kind);
    expect(kinds.indexOf("popular")).toBeGreaterThan(kinds.lastIndexOf("personalized"));
  });
});
