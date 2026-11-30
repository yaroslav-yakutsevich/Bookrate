import { cache } from "react";
import { cookies } from "next/headers";
import { CURRENCY_COOKIE, getUsdRate, parseCurrency, type Currency, type UsdRate } from "@/lib/currency";

export interface CurrencyContext {
  currency: Currency;
  rate: UsdRate | null;
}

/**
 * Currency chosen by the visitor (cookie, works for guests). If USD is chosen but no rate is available
 * the page falls back to BYN instead of showing wrong numbers. Cached per request.
 */
export const getCurrencyContext = cache(async (): Promise<CurrencyContext> => {
  const wanted = parseCurrency((await cookies()).get(CURRENCY_COOKIE)?.value);
  if (wanted === "USD") {
    const rate = await getUsdRate();
    if (rate) return { currency: "USD", rate };
  }
  return { currency: "BYN", rate: null };
});
