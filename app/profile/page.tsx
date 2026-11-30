import type { Metadata } from "next";
import Link from "next/link";
import { BookCard, BookGrid } from "@/components/book-card";
import { EmptyState } from "@/components/states";
import { Stars } from "@/components/stars";
import { prisma } from "@/lib/db";
import { requirePageUser } from "@/lib/page-auth";
import { listLibrary } from "@/lib/services/library";
import { buttonClass } from "@/lib/ui";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Моя библиотека" };
export const dynamic = "force-dynamic";

const TABS = [
  { value: "read", label: "Прочитано" },
  { value: "want", label: "Хочу прочитать" },
  { value: "reviews", label: "Мои отзывы" },
] as const;

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requirePageUser("/profile");
  const { tab: rawTab } = await searchParams;
  const tab = TABS.find((item) => item.value === rawTab)?.value ?? "read";

  const [read, want, reviews] = await Promise.all([
    listLibrary(user.id, "READ"),
    listLibrary(user.id, "WANT_TO_READ"),
    prisma.review.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { book: { select: { id: true, title: true, author: { select: { name: true } } } } },
    }),
  ]);
  const ownRatings = new Map(reviews.map((review) => [review.bookId, review.rating]));
  const counts = { read: read.length, want: want.length, reviews: reviews.length };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold">{user.username}</h1>
        <p className="mt-1 text-muted">{user.email}</p>
      </div>

      <div role="tablist" aria-label="Разделы библиотеки" className="mb-8 flex flex-wrap gap-2 border-b border-line pb-3">
        {TABS.map((item) => (
          <Link
            key={item.value}
            role="tab"
            aria-selected={tab === item.value}
            href={`/profile?tab=${item.value}`}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors",
              tab === item.value ? "bg-raised text-gilt" : "text-muted hover:bg-raised hover:text-ink",
            )}
          >
            {item.label} <span className="ml-1 tabular-nums text-muted">{counts[item.value]}</span>
          </Link>
        ))}
      </div>

      {tab === "read" &&
        (read.length === 0 ? (
          <EmptyState title="Вы ещё не отметили прочитанных книг">
            <p>Откройте любую книгу и нажмите «Прочитано» или сразу поставьте оценку.</p>
            <Link href="/books" className={buttonClass("primary", "md", "mt-5")}>
              Перейти в каталог
            </Link>
          </EmptyState>
        ) : (
          <BookGrid>
            {read.map((entry) => (
              <BookCard
                key={entry.book.id}
                book={entry.book}
                footer={
                  ownRatings.has(entry.book.id) ? (
                    <p className="flex items-center gap-2 text-xs text-muted">
                      Ваша оценка <Stars value={ownRatings.get(entry.book.id) ?? null} size={12} />
                    </p>
                  ) : (
                    <p className="text-xs text-muted">Без оценки</p>
                  )
                }
              />
            ))}
          </BookGrid>
        ))}

      {tab === "want" &&
        (want.length === 0 ? (
          <EmptyState title="Список «Хочу прочитать» пуст">
            <p>Добавляйте сюда книги, до которых хотите добраться позже.</p>
            <Link href="/recommendations" className={buttonClass("primary", "md", "mt-5")}>
              Посмотреть рекомендации
            </Link>
          </EmptyState>
        ) : (
          <BookGrid>
            {want.map((entry) => (
              <BookCard key={entry.book.id} book={entry.book} />
            ))}
          </BookGrid>
        ))}

      {tab === "reviews" &&
        (reviews.length === 0 ? (
          <EmptyState title="Вы пока ничего не оценили">Поставьте оценку на странице любой книги, и она появится здесь.</EmptyState>
        ) : (
          <ul className="max-w-3xl space-y-4">
            {reviews.map((review) => (
              <li key={review.id} className="rounded-lg border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Link href={`/books/${review.book.id}`} className="font-serif text-lg font-semibold hover:text-gilt">
                    {review.book.title}
                  </Link>
                  <span className="text-sm text-muted">{review.book.author.name}</span>
                </div>
                <div className="mt-1 flex items-center gap-3">
                  <Stars value={review.rating} size={15} />
                  <time dateTime={review.updatedAt.toISOString()} className="text-xs text-muted">
                    {formatDate(review.updatedAt.toISOString())}
                  </time>
                </div>
                {review.text && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">{review.text}</p>}
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
