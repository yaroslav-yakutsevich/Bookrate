import type { Metadata } from "next";
import Link from "next/link";
import { BookCard, BookGrid } from "@/components/book-card";
import { EmptyState, PageHeading } from "@/components/states";
import { LIKE_THRESHOLD } from "@/lib/recommendations";
import { requirePageUser } from "@/lib/page-auth";
import { getRecommendedBooks } from "@/lib/services/recommendations";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = { title: "Рекомендации" };
export const dynamic = "force-dynamic";

export default async function RecommendationsPage() {
  const user = await requirePageUser("/recommendations");
  const items = await getRecommendedBooks(user.id, 20);
  const personalized = items.filter((item) => item.kind === "personalized");
  const popular = items.filter((item) => item.kind === "popular");

  return (
    <div className="space-y-12">
      <PageHeading title="Рекомендации для вас">
        Мы смотрим на книги, которые вы оценили на {LIKE_THRESHOLD} звезды и выше: ищем те же жанры и авторов. Прочитанные книги и список «Хочу прочитать» в рекомендации не попадают.
      </PageHeading>

      {personalized.length === 0 ? (
        <EmptyState title="Пока нечего рекомендовать">
          <p>Оцените хотя бы одну книгу на {LIKE_THRESHOLD} звезды или выше, и мы подберём похожие.</p>
          <Link href="/books" className={buttonClass("primary", "md", "mt-5")}>
            Перейти в каталог
          </Link>
        </EmptyState>
      ) : (
        <BookGrid>
          {personalized.map((item) => (
            <BookCard
              key={item.book.id}
              book={item.book}
              footer={
                <div className="space-y-1 text-xs text-muted">
                  <p>Вы высоко оценили: {item.basedOn.map((based) => based.title).join(", ")}</p>
                  {item.matchedGenres.length > 0 && <p>Общие жанры: {item.matchedGenres.join(", ")}</p>}
                  {item.matchedAuthor && <p>Автор вам уже знаком</p>}
                </div>
              }
            />
          ))}
        </BookGrid>
      )}

      {popular.length > 0 && (
        <section aria-labelledby="popular-fill">
          <h2 id="popular-fill" className="mb-6 text-2xl font-semibold">
            Популярное в каталоге
          </h2>
          <BookGrid>
            {popular.slice(0, 5).map((item) => (
              <BookCard key={item.book.id} book={item.book} />
            ))}
          </BookGrid>
        </section>
      )}
    </div>
  );
}
