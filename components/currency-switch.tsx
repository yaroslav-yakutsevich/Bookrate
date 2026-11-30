"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { CURRENCIES, CURRENCY_COOKIE, type Currency } from "@/lib/currency";
import { cn } from "@/lib/utils";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function CurrencySwitch({ current }: { current: Currency }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function choose(next: Currency) {
    if (next === current || pending) return;
    setPending(true);
    try {
      // Check the rate first so that the visitor never lands on "USD" with nothing to convert by.
      if (next === "USD") await apiFetch("/api/currency");
      document.cookie = `${CURRENCY_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div role="group" aria-label="Валюта цен" className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {CURRENCIES.map((currency) => (
        <button
          key={currency}
          type="button"
          aria-pressed={current === currency}
          disabled={pending}
          onClick={() => choose(currency)}
          className={cn(
            "h-7 rounded px-2.5 text-xs font-semibold transition-colors",
            current === currency ? "bg-gilt text-gilt-ink" : "text-muted hover:text-ink",
          )}
        >
          {currency}
        </button>
      ))}
    </div>
  );
}
