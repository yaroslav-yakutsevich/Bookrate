// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { router, toast } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast }));

import { CurrencySwitch } from "@/components/currency-switch";
import { ExternalResults } from "@/components/external-results";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

const dune = {
  source: "openlibrary",
  externalId: "OL1W",
  title: "Dune",
  authors: ["Frank Herbert"],
  coverUrl: null,
  publishedAt: "1965",
  genres: ["Фантастика"],
  language: "en",
  existingBookId: null,
};
const solaris = { ...dune, externalId: "OL2W", title: "Solaris", authors: ["Stanisław Lem"], language: "pl" };

beforeEach(() => {
  Object.values(router).forEach((fn) => fn.mockClear());
  Object.values(toast).forEach((fn) => fn.mockClear());
  document.cookie = "currency=; path=/; max-age=0";
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ExternalResults (search of the open catalog)", () => {
  it("queries the backend, never the external API directly, and lists what it finds", async () => {
    const fetchMock = vi.fn(async () => json({ items: [dune, solaris] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ExternalResults query="dune" localBookIds={[]} isSignedIn />);

    expect(screen.getByRole("status", { name: "Ищем во внешнем каталоге" })).toBeTruthy();
    // The title appears in the list item and on the generated cover, hence "AllBy".
    expect((await screen.findAllByText("Dune")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Solaris").length).toBeGreaterThan(0);
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("/api/books/external?search=dune");
    // Results exist, so the "nothing found" call to action must not shout.
    expect(screen.queryByText(/не нашлось/)).toBeNull();
    expect(screen.getByRole("link", { name: "Добавьте её сами" }).getAttribute("href")).toBe("/books/new?title=dune");
  });

  it("adds a found book to BookRate and opens it", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === "/api/books/import" ? json({ id: "book-42" }, 201) : json({ items: [dune] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ExternalResults query="dune" localBookIds={[]} isSignedIn />);

    await userEvent.click(await screen.findByRole("button", { name: "Добавить" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/books/book-42"));
    const importCall = fetchMock.mock.calls.find((call) => call[0] === "/api/books/import") as unknown as [string, RequestInit];
    expect(JSON.parse(importCall[1].body as string)).toEqual({ source: "openlibrary", externalId: "OL1W" });
  });

  it("asks guests to sign in instead of importing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: [dune] })));
    render(<ExternalResults query="dune" localBookIds={[]} isSignedIn={false} />);

    const link = await screen.findByRole("link", { name: "Войти, чтобы добавить" });
    expect(link.getAttribute("href")).toBe("/login?next=%2Fbooks%3Fq%3Ddune");
    expect(screen.queryByRole("button", { name: "Добавить" })).toBeNull();
  });

  it("links to books BookRate already has and hides the ones already shown above", async () => {
    const known = { ...dune, existingBookId: "local-1" };
    const shownAbove = { ...solaris, existingBookId: "local-2" };
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: [known, shownAbove] })));
    render(<ExternalResults query="d" localBookIds={["local-2"]} isSignedIn />);

    const link = await screen.findByRole("link", { name: "Уже в BookRate" });
    expect(link.getAttribute("href")).toBe("/books/local-1");
    expect(screen.queryAllByText("Solaris")).toHaveLength(0);
  });

  it("offers to add a custom book, with the title prefilled, when nothing is found anywhere", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: [] })));
    render(<ExternalResults query="Моя редкая книга" localBookIds={[]} isSignedIn />);

    expect(await screen.findByText("Книги «Моя редкая книга» не нашлось")).toBeTruthy();
    const cta = screen.getByRole("link", { name: "Добавить свою книгу" });
    expect(cta.getAttribute("href")).toBe(`/books/new?title=${encodeURIComponent("Моя редкая книга")}`);
  });

  it("still offers to add a custom book when the external catalog is down and BookRate has nothing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: { code: "EXTERNAL_API_ERROR", message: "down" } }, 502)));
    render(<ExternalResults query="dune" localBookIds={[]} isSignedIn />);

    expect(await screen.findByText("Не удалось проверить внешний каталог")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Добавить свою книгу" })).toBeTruthy();
  });

  it("does not push the big call to action when BookRate itself has matches", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: [] })));
    render(<ExternalResults query="dune" localBookIds={["local-1"]} isSignedIn />);

    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
    expect(screen.queryByRole("link", { name: "Добавить свою книгу" })).toBeNull();
    expect(screen.getByRole("link", { name: "Добавьте её сами" })).toBeTruthy();
  });

  it("shows a calm message instead of failing when the external catalog is rate limited", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: { code: "RATE_LIMITED", message: "slow down" } }, 429)));
    render(<ExternalResults query="dune" localBookIds={["local-1"]} isSignedIn />);

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(/Слишком много запросов/)).toBeTruthy();
  });

  it("pages through long result lists", async () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ ...dune, externalId: `OL${i}W`, title: `Book ${i}` }));
    vi.stubGlobal("fetch", vi.fn(async () => json({ items: many })));
    render(<ExternalResults query="book" localBookIds={[]} isSignedIn />);

    await screen.findAllByText("Book 0");
    expect(screen.queryAllByText("Book 8")).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
    expect(screen.getAllByText("Book 8").length).toBeGreaterThan(0);
  });

  it("starts a new search when the query changes", async () => {
    const fetchMock = vi.fn(async (url: string) => json({ items: url.includes("dune") ? [dune] : [solaris] }));
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = render(<ExternalResults query="dune" localBookIds={[]} isSignedIn />);
    await screen.findAllByText("Dune");

    rerender(<ExternalResults query="solaris" localBookIds={[]} isSignedIn />);
    await screen.findAllByText("Solaris");
    expect(screen.queryAllByText("Dune")).toHaveLength(0);
  });
});

describe("CurrencySwitch", () => {
  it("switches to USD only after the exchange rate is confirmed, then refreshes the page", async () => {
    const fetchMock = vi.fn(async () => json({ base: "BYN", usd: { bynPerUsd: 3.2 } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<CurrencySwitch current="BYN" />);

    expect(screen.getByRole("button", { name: "BYN" })).toHaveProperty("ariaPressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "USD" }));

    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("/api/currency");
    expect(document.cookie).toContain("currency=USD");
  });

  it("stays in BYN and explains why when the rate is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: { code: "RATE_UNAVAILABLE", message: "x" } }, 503)));
    render(<CurrencySwitch current="BYN" />);

    await userEvent.click(screen.getByRole("button", { name: "USD" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Курс НБ РБ сейчас недоступен, цены остаются в BYN."));
    expect(document.cookie).not.toContain("currency=USD");
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("switching back to BYN needs no network call", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<CurrencySwitch current="USD" />);

    await userEvent.click(screen.getByRole("button", { name: "BYN" }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(document.cookie).toContain("currency=BYN");
  });
});
