import { getCurrencyContext } from "@/lib/currency-context";
import { formatPriceRange } from "@/lib/currency";
import { formatDate } from "@/lib/utils";
import type { BookDTO } from "@/types";

/** Compact price line for book cards. */
export async function PriceTag({ price }: { price: BookDTO["price"] }) {
  const { currency, rate } = await getCurrencyContext();
  const text = formatPriceRange(price, currency, rate);
  if (!text) return <p className="text-xs text-muted">Цена не указана</p>;
  return (
    <p className="text-sm font-semibold tabular-nums text-ink" title="Ориентировочная цена в Беларуси">
      {text}
    </p>
  );
}

/** Price block for the book page, with the caveats that make the number honest. */
export async function PriceBlock({ price }: { price: BookDTO["price"] }) {
  const { currency, rate } = await getCurrencyContext();
  const text = formatPriceRange(price, currency, rate);

  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-muted">Цена в Беларуси</p>
      {text ? (
        <>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{text}</p>
          <p className="mt-1 text-xs text-muted">
            Ориентировочный диапазон по магазинам.
            {currency === "USD" && rate && (
              <>
                {" "}
                Пересчёт по курсу НБ РБ: 1 $ = {rate.bynPerUsd.toFixed(4).replace(".", ",")} BYN
                {rate.date ? ` на ${formatDate(rate.date).replace(/\.$/, "")}` : " (приблизительный курс)"}.
              </>
            )}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">Цена пока не указана.</p>
      )}
    </div>
  );
}
