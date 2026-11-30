import Link from "next/link";
import { BookCard, BookGrid } from "@/components/book-card";
import { BookCover } from "@/components/book-cover";
import { listPopularBooks } from "@/lib/services/books";
import { listPopularAuthors } from "@/lib/services/authors";
import { getRecommendedBooks } from "@/lib/services/recommendations";
import { getSessionUser } from "@/lib/session";
import { buttonClass } from "@/lib/ui";
import { pluralize } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  const [popular, authors, recommendations] = await Promise.all([
    listPopularBooks(10),
    listPopularAuthors(6),
    user && !user.isBlocked ? getRecommendedBooks(user.id, 5) : Promise.resolve([]),
  ]);

  const shelf = popular.slice(0, 6);
  const personalized = recommendations.filter((item) => item.kind === "personalized");

  return (
    <div className="space-y-16">
      <section className="grid items-end gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">Оценивайте прочитанное и находите, что читать дальше</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Ведите личную библиотеку, ставьте оценки с шагом в ползвезды, пишите отзывы и получайте рекомендации на основе своих оценок.
          </p>
          {!user && (
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={buttonClass("primary")}>
                Создать аккаунт
              </Link>
              <Link href="/books" className={buttonClass("secondary")}>
                Смотреть каталог
              </Link>
            </div>
          )}
          {user && (
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/profile" className={buttonClass("primary")}>
                Моя библиотека
              </Link>
              <Link href="/books/new" className={buttonClass("secondary")}>
                Добавить книгу
              </Link>
            </div>
          )}
        </div>

        {shelf.length > 0 && (
          <div aria-hidden className="hidden sm:block">
            <div className="flex items-end justify-center gap-3 pb-3">
              {shelf.map((book, index) => (
                <div
                  key={book.id}
                  className="w-[15%] shrink-0"
                  style={{ transform: `translateY(${[0, -10, 4, -14, 2, -6][index]}px) rotate(${[-2, 1, -1, 2, -2, 1][index]}deg)` }}
                >
                  <BookCover title={book.title} author={book.author.name} coverUrl={book.coverUrl} />
                </div>
              ))}
            </div>
            <div className="h-2 rounded-full bg-gradient-to-r from-transparent via-gilt/60 to-transparent" />
          </div>
        )}
      </section>

      {user && (
        <section aria-labelledby="for-you">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 id="for-you" className="text-2xl font-semibold">
              Рекомендации для вас
            </h2>
            <Link href="/recommendations" className="text-sm text-muted hover:text-ink hover:underline">
              Все рекомендации
            </Link>
          </div>
          {personalized.length > 0 ? (
            <BookGrid>
              {personalized.map((item) => (
                <BookCard
                  key={item.book.id}
                  book={item.book}
                  footer={
                    <p className="text-xs text-muted">
                      Похоже на: {item.basedOn.map((based) => based.title).join(", ")}
                    </p>
                  }
                />
              ))}
            </BookGrid>
          ) : (
            <p className="rounded-lg border border-dashed border-line px-6 py-8 text-sm text-muted">
              Оцените хотя бы одну книгу на 4 звезды или выше, и здесь появятся рекомендации.{" "}
              <Link href="/books" className="text-gilt underline-offset-4 hover:underline">
                Перейти в каталог
              </Link>
            </p>
          )}
        </section>
      )}

      <section aria-labelledby="popular-books">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 id="popular-books" className="text-2xl font-semibold">
            Популярные книги
          </h2>
          <Link href="/books?sort=popular" className="text-sm text-muted hover:text-ink hover:underline">
            Весь каталог
          </Link>
        </div>
        <BookGrid>
          {popular.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </BookGrid>
      </section>

      {authors.length > 0 && (
        <section aria-labelledby="popular-authors">
          <h2 id="popular-authors" className="mb-6 text-2xl font-semibold">
            Популярные авторы
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {authors.map((author) => (
              <li key={author.id}>
                <Link href={`/authors/${author.id}`} className="block rounded-lg border border-line bg-surface p-4 transition-colors hover:border-gilt/60">
                  <p className="font-serif text-lg font-semibold">{author.name}</p>
                  <p className="mt-1 text-sm text-muted">
                    {author.bookCount} {pluralize(author.bookCount, "книга", "книги", "книг")} в каталоге
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!user && (
        <section className="rounded-xl border border-line bg-surface px-6 py-10 text-center">
          <h2 className="text-2xl font-semibold">Начните вести свою библиотеку</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">Зарегистрируйтесь, оцените несколько книг, и BookRate подберёт, что почитать дальше.</p>
          <Link href="/register" className={buttonClass("primary", "md", "mt-6")}>
            Создать аккаунт
          </Link>
        </section>
      )}
    </div>
  );
}
