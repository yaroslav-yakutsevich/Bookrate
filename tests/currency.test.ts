import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatPriceRange, parseCurrency, type UsdRate } from "@/lib/currency";

const rate: UsdRate = { bynPerUsd: 3.2, date: "2026-11-05T00:00:00", source: "nbrb" };

describe("formatPriceRange", () => {
  it("shows BYN ranges, dropping unnecessary decimals", () => {
    expect(formatPriceRange({ minByn: 18, maxByn: 28 }, "BYN", null)).toBe("18–28 BYN");
    expect(formatPriceRange({ minByn: 12.5, maxByn: 20 }, "BYN", null)).toBe("12,5–20 BYN");
  });

  it("converts to USD with the given rate", () => {
    expect(formatPriceRange({ minByn: 16, maxByn: 32 }, "USD", rate)).toBe("5,00–10,00 $");
    expect(formatPriceRange({ minByn: 18, maxByn: 28 }, "USD", rate)).toBe("5,63–8,75 $");
  });

  it("collapses an equal range into one number", () => {
    expect(formatPriceRange({ minByn: 10, maxByn: 10 }, "BYN", null)).toBe("10 BYN");
  });

  it("returns null without a price and stays in BYN when USD has no rate", () => {
    expect(formatPriceRange(null, "BYN", null)).toBeNull();
    expect(formatPriceRange({ minByn: 18, maxByn: 28 }, "USD", null)).toBe("18–28 BYN");
  });

  it("only accepts known currencies from cookies", () => {
    expect(parseCurrency("USD")).toBe("USD");
    expect(parseCurrency("BYN")).toBe("BYN");
    expect(parseCurrency("EUR")).toBe("BYN");
    expect(parseCurrency(undefined)).toBe("BYN");
  });
});

async function loadCurrency(env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgresql://x:y@localhost/z");
  vi.stubEnv("AUTH_SECRET", "test");
  vi.stubEnv("BYN_PER_USD_FALLBACK", "");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("@/lib/currency");
}

const nbrb = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("getUsdRate (NBRB)", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("reads the official rate and divides by the scale", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => nbrb({ Cur_OfficialRate: 30.5, Cur_Scale: 10, Date: "2026-11-05T00:00:00" })));
    const { getUsdRate } = await loadCurrency();
    expect(await getUsdRate()).toEqual({ bynPerUsd: 3.05, date: "2026-11-05T00:00:00", source: "nbrb" });
  });

  it("caches the rate so that page views do not hit the bank", async () => {
    const fetchMock = vi.fn(async () => nbrb({ Cur_OfficialRate: 3.1, Cur_Scale: 1, Date: "d" }));
    vi.stubGlobal("fetch", fetchMock);
    const { getUsdRate } = await loadCurrency();
    await getUsdRate();
    await getUsdRate();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses a custom API URL", async () => {
    const fetchMock = vi.fn(async () => nbrb({ Cur_OfficialRate: 3, Cur_Scale: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    const { getUsdRate } = await loadCurrency({ NBRB_API_URL: "http://localhost:4030/rate" });
    await getUsdRate();
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("http://localhost:4030/rate");
  });

  it("returns null when the bank is down and nothing is cached or configured", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    const { getUsdRate } = await loadCurrency();
    expect(await getUsdRate()).toBeNull();
  });

  it("falls back to BYN_PER_USD_FALLBACK when configured, and marks it as such", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => nbrb({}, 503)));
    const { getUsdRate } = await loadCurrency({ BYN_PER_USD_FALLBACK: "3,2" });
    expect(await getUsdRate()).toEqual({ bynPerUsd: 3.2, date: null, source: "fallback" });
  });

  it("rejects garbage from the API", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => nbrb({ Cur_OfficialRate: "abc", Cur_Scale: 1 })));
    const { getUsdRate } = await loadCurrency();
    expect(await getUsdRate()).toBeNull();
  });

  it("keeps the last known rate when a later refresh fails", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(nbrb({ Cur_OfficialRate: 3.3, Cur_Scale: 1, Date: "d" }))
      .mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const { getUsdRate } = await loadCurrency();
    expect((await getUsdRate())?.bynPerUsd).toBe(3.3);

    vi.advanceTimersByTime(2 * 60 * 60 * 1000);
    expect((await getUsdRate())?.bynPerUsd).toBe(3.3);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
