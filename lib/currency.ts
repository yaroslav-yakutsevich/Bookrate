import { env } from "@/lib/env";

export type Currency = "BYN" | "USD";
export const CURRENCY_COOKIE = "currency";
export const CURRENCIES: readonly Currency[] = ["BYN", "USD"];

export interface PriceRange {
  minByn: number;
  maxByn: number;
}

export interface UsdRate {
  /** How many BYN one US dollar costs. */
  bynPerUsd: number;
  /** Date of the official rate (ISO), when known. */
  date: string | null;
  source: "nbrb" | "fallback";
}

export function parseCurrency(value: string | undefined | null): Currency {
  return value === "USD" ? "USD" : "BYN";
}

export function convertFromByn(amountByn: number, currency: Currency, rate: UsdRate | null): number {
  if (currency === "BYN" || !rate) return amountByn;
  return amountByn / rate.bynPerUsd;
}

function formatNumber(value: number, currency: Currency): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/** "18–28 BYN" or "5,81–9,03 $"; null when the book has no price. */
export function formatPriceRange(price: PriceRange | null, currency: Currency, rate: UsdRate | null): string | null {
  if (!price) return null;
  const effective: Currency = currency === "USD" && rate ? "USD" : "BYN";
  const min = formatNumber(convertFromByn(price.minByn, effective, rate), effective);
  const max = formatNumber(convertFromByn(price.maxByn, effective, rate), effective);
  const suffix = effective === "USD" ? "$" : "BYN";
  return min === max ? `${min} ${suffix}` : `${min}–${max} ${suffix}`;
}

// --- exchange rate from the National Bank of the Republic of Belarus -------------------------------

const RATE_TTL_MS = 60 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 60 * 1000;

let cached: { rate: UsdRate; fetchedAt: number } | null = null;
let lastFailureAt = 0;

/** Test helper: forget the cached rate. */
export function resetRateCache(): void {
  cached = null;
  lastFailureAt = 0;
}

async function fetchNbrbRate(): Promise<UsdRate | null> {
  const response = await fetch(env().NBRB_API_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(4000),
    cache: "no-store",
  });
  if (!response.ok) return null;

  const data = (await response.json()) as { Cur_OfficialRate?: number; Cur_Scale?: number; Date?: string };
  const official = Number(data.Cur_OfficialRate);
  const scale = Number(data.Cur_Scale ?? 1);
  if (!Number.isFinite(official) || official <= 0 || !Number.isFinite(scale) || scale <= 0) return null;

  return { bynPerUsd: official / scale, date: data.Date ?? null, source: "nbrb" };
}

/**
 * Official USD rate. Cached for an hour; if the NBRB API is down the last known rate is reused,
 * then the optional BYN_PER_USD_FALLBACK; otherwise null (conversion is then not offered).
 */
export async function getUsdRate(): Promise<UsdRate | null> {
  const now = Date.now();
  if (cached && now - cached.fetchedAt < RATE_TTL_MS) return cached.rate;

  if (now - lastFailureAt > RETRY_AFTER_FAILURE_MS) {
    try {
      const rate = await fetchNbrbRate();
      if (rate) {
        cached = { rate, fetchedAt: now };
        return rate;
      }
      lastFailureAt = now;
    } catch (error) {
      lastFailureAt = now;
      console.error("[currency] NBRB request failed", error instanceof Error ? error.message : error);
    }
  }

  if (cached) return cached.rate;
  const fallback = env().BYN_PER_USD_FALLBACK;
  return fallback ? { bynPerUsd: fallback, date: null, source: "fallback" } : null;
}
