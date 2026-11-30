import { handle, json } from "@/lib/api";
import { getUsdRate } from "@/lib/currency";
import { Errors } from "@/lib/errors";

/** Official USD rate of the National Bank of the Republic of Belarus, used to convert prices from BYN. */
export const GET = handle(async () => {
  const rate = await getUsdRate();
  if (!rate) throw Errors.unavailable("RATE_UNAVAILABLE", "The exchange rate is currently unavailable");
  return json({ base: "BYN", currencies: ["BYN", "USD"], usd: { bynPerUsd: rate.bynPerUsd, date: rate.date, source: rate.source } });
});
