// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
let pathname = "/";
let search = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => pathname,
  useSearchParams: () => search,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { AiExplanation } from "@/components/ai-explanation";
import { BookCover } from "@/components/book-cover";
import { RatingInput } from "@/components/rating-input";
import { ReviewForm } from "@/components/review-form";
import { SearchBar } from "@/components/search-bar";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

beforeEach(() => {
  pathname = "/";
  search = new URLSearchParams();
  Object.values(router).forEach((fn) => fn.mockClear());
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("RatingInput", () => {
  it("offers 1 to 5 in steps of 0.5 and no 0.5 option", () => {
    render(<RatingInput value={null} onChange={() => {}} />);
    const labels = screen.getAllByRole("radio").map((radio) => radio.getAttribute("aria-label"));
    expect(labels).toEqual(["1 из 5", "1.5 из 5", "2 из 5", "2.5 из 5", "3 из 5", "3.5 из 5", "4 из 5", "4.5 из 5", "5 из 5"]);
  });

  it("reports the clicked value and marks the current one", async () => {
    const onChange = vi.fn();
    render(<RatingInput value={3} onChange={onChange} />);
    expect(screen.getByRole("radio", { name: "3 из 5" })).toHaveProperty("ariaChecked", "true");
    await userEvent.click(screen.getByRole("radio", { name: "4.5 из 5" }));
    expect(onChange).toHaveBeenCalledWith(4.5);
  });

  it("does not react when disabled", async () => {
    const onChange = vi.fn();
    render(<RatingInput value={null} onChange={onChange} disabled />);
    await userEvent.click(screen.getByRole("radio", { name: "5 из 5" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("SearchBar", () => {
  it("waits for the user to stop typing before navigating", () => {
    vi.useFakeTimers();
    render(<SearchBar />);
    const input = screen.getByRole("searchbox");

    fireEvent.change(input, { target: { value: "or" } });
    act(() => void vi.advanceTimersByTime(200));
    fireEvent.change(input, { target: { value: "orwell" } });
    act(() => void vi.advanceTimersByTime(200));
    expect(router.push).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(200));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/books?q=orwell");
  });

  it("replaces the URL when already on the catalog and keeps other filters", () => {
    vi.useFakeTimers();
    pathname = "/books";
    search = new URLSearchParams("genre=Dystopia&page=3");
    render(<SearchBar />);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "dune" } });
    act(() => void vi.advanceTimersByTime(400));
    expect(router.replace).toHaveBeenCalledWith("/books?genre=Dystopia&q=dune");
  });

  it("shows the current query from the URL and submits immediately on Enter", () => {
    pathname = "/books";
    search = new URLSearchParams("q=solaris");
    render(<SearchBar />);
    const input = screen.getByRole("searchbox") as HTMLInputElement;
    expect(input.value).toBe("solaris");

    fireEvent.change(input, { target: { value: "lem" } });
    fireEvent.submit(input.closest("form")!);
    expect(router.push).toHaveBeenCalledWith("/books?q=lem");
  });
});

describe("BookCover", () => {
  it("always shows the typographic cover and drops a broken image", () => {
    const { container } = render(<BookCover title="Dune" author="Frank Herbert" coverUrl="https://example.com/x.jpg" />);
    expect(screen.getByRole("img", { name: "Обложка книги «Dune»" })).toBeTruthy();
    expect(container.textContent).toContain("Dune");
    const image = container.querySelector("img")!;
    expect(image).toBeTruthy();
    fireEvent.error(image);
    expect(container.querySelector("img")).toBeNull();
  });

  it("treats 1x1 placeholder images as missing covers", () => {
    const { container } = render(<BookCover title="Dune" author="Frank Herbert" coverUrl="https://example.com/x.gif" />);
    const image = container.querySelector("img")!;
    Object.defineProperty(image, "naturalWidth", { value: 1 });
    fireEvent.load(image);
    expect(container.querySelector("img")).toBeNull();
  });

  it("renders no image element without a cover URL", () => {
    const { container } = render(<BookCover title="Dune" author="Frank Herbert" coverUrl={null} />);
    expect(container.querySelector("img")).toBeNull();
  });
});

describe("AiExplanation", () => {
  it("shows the explanation under the required heading", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ status: "ok", explanation: "Вы высоко оценили 1984.", message: null }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AiExplanation bookId="b1" />);

    expect(screen.getByRole("heading", { name: "Почему вам понравится?" })).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(await screen.findByText("Вы высоко оценили 1984.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("/api/recommendations/b1/explanation", expect.objectContaining({ method: "POST" }));
  });

  it("shows the fallback message when AI is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ status: "unavailable", explanation: null, message: "x" })));
    render(<AiExplanation bookId="b1" />);
    expect(await screen.findByText("AI explanation is currently unavailable.")).toBeTruthy();
  });

  it("shows the fallback message when the request itself fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    render(<AiExplanation bookId="b1" />);
    expect(await screen.findByText("AI explanation is currently unavailable.")).toBeTruthy();
  });

  it("renders nothing when there is not enough data", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ status: "insufficient_data", explanation: null, message: "x" })));
    const { container } = render(<AiExplanation bookId="b1" />);
    await waitFor(() => expect(container.querySelector("section")).toBeNull());
  });
});

describe("ReviewForm", () => {
  it("creates the rating on the first click, then lets the user add and save text", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === "POST" ? jsonResponse({ id: "r1", rating: 4.5 }, 201) : jsonResponse({ id: "r1" }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewForm bookId="b1" isSignedIn existing={null} />);

    expect(screen.queryByLabelText("Отзыв")).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: "4.5 из 5" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/books/b1/reviews", expect.objectContaining({ method: "POST", body: JSON.stringify({ rating: 4.5 }) })));
    const textarea = await screen.findByLabelText("Отзыв");

    await userEvent.type(textarea, "Хорошая книга");
    await userEvent.click(screen.getByRole("button", { name: "Сохранить отзыв" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/reviews/r1", expect.objectContaining({ method: "PUT", body: JSON.stringify({ text: "Хорошая книга" }) })));
    expect(router.refresh).toHaveBeenCalled();
  });

  it("shows the existing rating and updates it with PUT", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ id: "r9" }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ReviewForm bookId="b1" isSignedIn existing={{ id: "r9", rating: 3, text: "Старый отзыв" }} />);

    expect(screen.getByRole("radio", { name: "3 из 5" })).toHaveProperty("ariaChecked", "true");
    expect((screen.getByLabelText("Отзыв") as HTMLTextAreaElement).value).toBe("Старый отзыв");

    await userEvent.click(screen.getByRole("radio", { name: "5 из 5" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/reviews/r9", expect.objectContaining({ method: "PUT", body: JSON.stringify({ rating: 5 }) })));
  });

  it("rolls the stars back when saving fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ error: { code: "INTERNAL_ERROR", message: "boom" } }, 500)));
    render(<ReviewForm bookId="b1" isSignedIn existing={{ id: "r9", rating: 3, text: null }} />);

    await userEvent.click(screen.getByRole("radio", { name: "5 из 5" }));
    await waitFor(() => expect(screen.getByRole("radio", { name: "3 из 5" })).toHaveProperty("ariaChecked", "true"));
  });

  it("invites guests to sign in instead of showing the form", () => {
    render(<ReviewForm bookId="b1" isSignedIn={false} existing={null} />);
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Войти" }).getAttribute("href")).toBe("/login?next=%2Fbooks%2Fb1");
  });
});
