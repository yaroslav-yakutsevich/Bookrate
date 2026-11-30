"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { ErrorState, Skeleton } from "@/components/states";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass, inputClass } from "@/lib/ui";

interface ExternalResult {
  source: "openlibrary" | "google";
  externalId: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  publishedAt: string | null;
  genres: string[];
  existingBookId: string | null;
}

type Phase = { name: "idle" } | { name: "loading" } | { name: "error"; message: string } | { name: "done"; items: ExternalResult[] };

export function ExternalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [importing, setImporting] = useState<string | null>(null);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setPhase({ name: "error", message: "Введите хотя бы 2 символа." });
      return;
    }
    setPhase({ name: "loading" });
    try {
      const data = await apiFetch<{ items: ExternalResult[] }>(`/api/books/external?search=${encodeURIComponent(trimmed)}`);
      setPhase({ name: "done", items: data.items });
    } catch (error) {
      setPhase({ name: "error", message: errorMessage(error) });
    }
  }

  async function addBook(item: ExternalResult) {
    setImporting(item.externalId);
    try {
      const book = await apiFetch<{ id: string }>("/api/books/import", {
        method: "POST",
        body: JSON.stringify({ source: item.source, externalId: item.externalId }),
      });
      toast.success("Книга добавлена в каталог");
      router.push(`/books/${book.id}`);
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImporting(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={search} className="flex max-w-xl gap-3" role="search" aria-label="Поиск во внешнем каталоге">
        <label className="flex-1">
          <span className="sr-only">Название книги или автор</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например, Dune Frank Herbert" className={inputClass} />
        </label>
        <button type="submit" disabled={phase.name === "loading"} className={buttonClass("primary")}>
          Найти
        </button>
      </form>

      {phase.name === "loading" && (
        <ul className="space-y-3" role="status" aria-label="Ищем книги">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-24 w-full" />
            </li>
          ))}
        </ul>
      )}

      {phase.name === "error" && <ErrorState title="Не удалось выполнить поиск">{phase.message}</ErrorState>}

      {phase.name === "done" && phase.items.length === 0 && (
        <p className="rounded-lg border border-dashed border-line px-6 py-10 text-center text-sm text-muted">
          Во внешнем каталоге ничего не нашлось. Попробуйте другой запрос или добавьте книгу вручную.
        </p>
      )}

      {phase.name === "done" && phase.items.length > 0 && (
        <ul className="space-y-3">
          {phase.items.map((item) => (
            <li key={`${item.source}-${item.externalId}`} className="flex gap-4 rounded-lg border border-line bg-surface p-3">
              <div className="w-14 shrink-0">
                <BookCover title={item.title} author={item.authors[0] ?? ""} coverUrl={item.coverUrl} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif font-semibold leading-snug">{item.title}</p>
                <p className="text-sm text-muted">
                  {item.authors.slice(0, 2).join(", ")}
                  {item.publishedAt && ` · ${item.publishedAt.slice(0, 4)}`}
                </p>
                {item.genres.length > 0 && <p className="mt-1 truncate text-xs text-muted">{item.genres.join(", ")}</p>}
              </div>
              <div className="flex shrink-0 items-center">
                {item.existingBookId ? (
                  <Link href={`/books/${item.existingBookId}`} className={buttonClass("secondary", "sm")}>
                    Уже в каталоге
                  </Link>
                ) : (
                  <button type="button" onClick={() => addBook(item)} disabled={importing !== null} className={buttonClass("primary", "sm")}>
                    {importing === item.externalId ? "Добавляем…" : "Добавить"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
