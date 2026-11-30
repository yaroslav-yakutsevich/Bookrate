"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { Skeleton } from "@/components/states";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { languageLabel } from "@/lib/languages";
import { buttonClass } from "@/lib/ui";

interface ExternalItem {
  source: "openlibrary" | "google";
  externalId: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  publishedAt: string | null;
  genres: string[];
  language: string;
  existingBookId: string | null;
}

type Phase = { name: "loading" } | { name: "error"; message: string } | { name: "done"; items: ExternalItem[] };

interface ExternalResultsProps {
  query: string;
  /** Ids of books already shown from BookRate's own catalog (hidden here to avoid duplicates). */
  localBookIds: string[];
  isSignedIn: boolean;
}

const PAGE = 6;

/**
 * Second half of the catalog search: books from the open catalog that BookRate does not have yet.
 * Adding one saves it to BookRate and opens it. If nothing matches anywhere, the visitor is offered
 * to add the book themselves, with the search text prefilled.
 */
export function ExternalResults({ query, localBookIds, isSignedIn }: ExternalResultsProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [visible, setVisible] = useState(PAGE);
  const [importing, setImporting] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setPhase({ name: "loading" });
    setVisible(PAGE);

    apiFetch<{ items: ExternalItem[] }>(`/api/books/external?search=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((data) => setPhase({ name: "done", items: data.items }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setPhase({ name: "error", message: errorMessage(error) });
      });

    return () => controller.abort();
  }, [query]);

  async function addBook(item: ExternalItem) {
    setImporting(item.externalId);
    try {
      const book = await apiFetch<{ id: string }>("/api/books/import", {
        method: "POST",
        body: JSON.stringify({ source: item.source, externalId: item.externalId }),
      });
      toast.success("Книга добавлена в BookRate");
      router.push(`/books/${book.id}`);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImporting(null);
    }
  }

  const addOwnHref = `/books/new?title=${encodeURIComponent(query)}`;
  const items = phase.name === "done" ? phase.items.filter((item) => !item.existingBookId || !localBookIds.includes(item.existingBookId)) : [];
  const nothingAnywhere = localBookIds.length === 0 && phase.name !== "loading" && items.length === 0;

  return (
    <section aria-labelledby="external-title" className="mt-12 border-t border-line pt-8">
      <h2 id="external-title" className="text-xl font-semibold">
        Во внешнем каталоге
      </h2>

      {phase.name === "loading" && (
        <div role="status" aria-label="Ищем во внешнем каталоге" className="mt-4 space-y-3">
          <p className="text-sm text-muted">Ищем «{query}» в открытом каталоге книг…</p>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      )}

      {items.length > 0 && (
        <>
          <p className="mt-2 text-sm text-muted">Этих книг ещё нет в BookRate. Нажмите «Добавить», и книга сохранится в каталоге.</p>
          <ul className="mt-4 space-y-3">
            {items.slice(0, visible).map((item) => (
              <li key={`${item.source}-${item.externalId}`} className="flex gap-4 rounded-lg border border-line bg-surface p-3">
                <div className="w-14 shrink-0">
                  <BookCover title={item.title} author={item.authors[0] ?? ""} coverUrl={item.coverUrl} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-serif font-semibold leading-snug">{item.title}</p>
                  <p className="text-sm text-muted">
                    {item.authors.slice(0, 2).join(", ")}
                    {item.publishedAt && ` · ${item.publishedAt.slice(0, 4)}`}
                    {item.language !== "und" && ` · ${languageLabel(item.language)}`}
                  </p>
                  {item.genres.length > 0 && <p className="mt-1 truncate text-xs text-muted">{item.genres.join(", ")}</p>}
                </div>
                <div className="flex shrink-0 items-center">
                  {item.existingBookId ? (
                    <Link href={`/books/${item.existingBookId}`} className={buttonClass("secondary", "sm")}>
                      Уже в BookRate
                    </Link>
                  ) : isSignedIn ? (
                    <button type="button" onClick={() => addBook(item)} disabled={importing !== null} className={buttonClass("primary", "sm")}>
                      {importing === item.externalId ? "Добавляем…" : "Добавить"}
                    </button>
                  ) : (
                    <Link href={`/login?next=${encodeURIComponent(`/books?q=${query}`)}`} className={buttonClass("secondary", "sm")}>
                      Войти, чтобы добавить
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {items.length > visible && (
            <button type="button" onClick={() => setVisible((count) => count + PAGE)} className={buttonClass("ghost", "md", "mt-3")}>
              Показать ещё
            </button>
          )}
        </>
      )}

      {phase.name === "error" && localBookIds.length > 0 && (
        <p role="alert" className="mt-3 text-sm text-muted">
          {phase.message}
        </p>
      )}

      {nothingAnywhere && (
        <div className="mt-4 rounded-lg border border-dashed border-gilt/40 bg-gilt/5 px-6 py-8 text-center">
          <p className="font-serif text-lg font-semibold">
            {phase.name === "error" ? "Не удалось проверить внешний каталог" : `Книги «${query}» не нашлось`}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {phase.name === "error" ? `${phase.message} ` : "Её нет ни в BookRate, ни во внешнем каталоге. "}
            Вы можете добавить книгу сами: название уже подставлено.
          </p>
          <Link href={addOwnHref} className={buttonClass("primary", "md", "mt-5")}>
            Добавить свою книгу
          </Link>
        </div>
      )}

      {!nothingAnywhere && phase.name !== "loading" && (
        <p className="mt-6 text-sm text-muted">
          Нужной книги нет в списке?{" "}
          <Link href={addOwnHref} className="text-gilt underline-offset-4 hover:underline">
            Добавьте её сами
          </Link>
        </p>
      )}
    </section>
  );
}
