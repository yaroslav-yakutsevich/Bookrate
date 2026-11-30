import type { Metadata } from "next";
import Link from "next/link";
import { BookCard, BookGrid } from "@/components/book-card";
import { ExternalResults } from "@/components/external-results";
import { EmptyState, PageHeading } from "@/components/states";
import { listBooks, listGenres } from "@/lib/services/books";
import { getSessionUser } from "@/lib/session";
import { buttonClass } from "@/lib/ui";
import { cn, pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "Каталог книг" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; genre?: string; sort?: string; page?: string }>;

const SORTS = [
  { value: "newest", label: "Новые" },
  { value: "popular", label: "Популярные" },
  { value: "title", label: "По названию" },
] as const;

const PAGE_SIZE = 20;

function href(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  return `/books${query.toString() ? `?${query}` : ""}`;
}

export default async function BooksPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = params.q?.trim().slice(0, 100) || undefined;
  const genre = params.genre?.slice(0, 60) || undefined;
  const sort = SORTS.find((item) => item.value === params.sort)?.value ?? "newest";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const [result, genres, user] = await Promise.all([
    listBooks({ search: q, genre, sort, page, pageSize: PAGE_SIZE }),
    listGenres(),
    getSessionUser(),
  ]);
  // The open catalog is searched only for a real query on the first page.
  const searchExternal = Boolean(q && q.length >= 2 && page === 1);
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const filterBase = { q, genre, sort: sort === "newest" ? undefined : sort };

  return (
    <div>
      <PageHeading title={q ? `Результаты по запросу «${q}»` : "Каталог книг"}>
        {result.total} {pluralize(result.total, "книга", "книги", "книг")}
        {genre && ` в жанре «${genre}»`}
      </PageHeading>

      <div className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2" aria-label="Сортировка" role="group">
          <span className="mr-1 text-sm text-muted">Сортировка:</span>
          {SORTS.map((item) => (
            <Link
              key={item.value}
              href={href({ ...filterBase, sort: item.value === "newest" ? undefined : item.value })}
              aria-current={sort === item.value ? "true" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors",
                sort === item.value ? "border-gilt bg-gilt/15 text-gilt" : "border-line text-muted hover:border-muted hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2" aria-label="Жанры" role="group">
          <span className="mr-1 text-sm text-muted">Жанр:</span>
          <Link
            href={href({ ...filterBase, genre: undefined })}
            aria-current={!genre ? "true" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-sm transition-colors",
              !genre ? "border-gilt bg-gilt/15 text-gilt" : "border-line text-muted hover:border-muted hover:text-ink",
            )}
          >
            Все
          </Link>
          {genres.map((item) => (
            <Link
              key={item.id}
              href={href({ ...filterBase, genre: item.name })}
              aria-current={genre?.toLowerCase() === item.name.toLowerCase() ? "true" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors",
                genre?.toLowerCase() === item.name.toLowerCase()
                  ? "border-gilt bg-gilt/15 text-gilt"
                  : "border-line text-muted hover:border-muted hover:text-ink",
              )}
            >
              {item.name}
            </Link>
          ))}
        </div>
      </div>

      {result.items.length === 0 ? (
        q ? (
          <p className="rounded-lg border border-dashed border-line px-6 py-8 text-center text-sm text-muted">
            В каталоге BookRate по запросу «{q}» ничего нет.
            {searchExternal ? " Смотрим, есть ли книга во внешнем каталоге." : " Попробуйте изменить запрос."}
          </p>
        ) : (
          <EmptyState title="В этом разделе пока пусто">
            <p>Попробуйте сбросить фильтры или добавьте книгу сами.</p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/books" className={buttonClass("secondary")}>
                Сбросить фильтры
              </Link>
              <Link href="/books/new" className={buttonClass("primary")}>
                Добавить книгу
              </Link>
            </div>
          </EmptyState>
        )
      ) : (
        <>
          <BookGrid>
            {result.items.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </BookGrid>

          {pages > 1 && (
            <nav aria-label="Страницы" className="mt-12 flex items-center justify-center gap-4 text-sm">
              {page > 1 ? (
                <Link href={href({ ...filterBase, page: String(page - 1) })} className={buttonClass("secondary", "sm")}>
                  Назад
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted">
                Страница {page} из {pages}
              </span>
              {page < pages ? (
                <Link href={href({ ...filterBase, page: String(page + 1) })} className={buttonClass("secondary", "sm")}>
                  Дальше
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}

      {searchExternal && q && (
        <ExternalResults query={q} localBookIds={result.items.map((book) => book.id)} isSignedIn={Boolean(user && !user.isBlocked)} />
      )}

      {!searchExternal && (
        <p className="mt-10 text-center text-sm text-muted">
          Не нашли нужную книгу?{" "}
          <Link href="/books/new" className="text-gilt underline-offset-4 hover:underline">
            Добавьте её
          </Link>
        </p>
      )}
    </div>
  );
}
