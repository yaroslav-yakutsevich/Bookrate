import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AiExplanation } from "@/components/ai-explanation";
import { BookCover } from "@/components/book-cover";
import { LibraryButtons } from "@/components/library-buttons";
import { PriceBlock } from "@/components/price";
import { ReviewForm } from "@/components/review-form";
import { ReviewList } from "@/components/review-list";
import { Stars } from "@/components/stars";
import { prisma } from "@/lib/db";
import { languageLabel } from "@/lib/languages";
import { findBook } from "@/lib/services/books";
import { getRecommendationForBook } from "@/lib/services/recommendations";
import { listBookReviews } from "@/lib/services/reviews";
import { getSessionUser } from "@/lib/session";
import { formatRating, formatYear, pluralize } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const book = await findBook(id);
  return { title: book ? `${book.title}, ${book.author.name}` : "Книга не найдена" };
}

export default async function BookPage({ params }: { params: Params }) {
  const { id } = await params;
  const book = await findBook(id);
  if (!book) notFound();

  const user = await getSessionUser();
  const signedIn = Boolean(user && !user.isBlocked);

  const [reviews, ownReview, libraryEntry, recommendation] = await Promise.all([
    listBookReviews(id, { pageSize: 30 }),
    signedIn ? prisma.review.findUnique({ where: { userId_bookId: { userId: user!.id, bookId: id } } }) : null,
    signedIn ? prisma.userBook.findUnique({ where: { userId_bookId: { userId: user!.id, bookId: id } } }) : null,
    signedIn ? getRecommendationForBook(user!.id, id) : null,
  ]);

  const year = formatYear(book.publishedAt);

  return (
    <div className="space-y-12">
      <div className="grid gap-8 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr]">
        <div className="mx-auto w-full max-w-[260px] md:max-w-none">
          <BookCover title={book.title} author={book.author.name} coverUrl={book.coverUrl} />
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{book.title}</h1>
            <p className="mt-2 text-lg text-muted">
              <Link href={`/authors/${book.author.id}`} className="text-ink underline-offset-4 hover:text-gilt hover:underline">
                {book.author.name}
              </Link>
              {year && <span>, {year}</span>}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Stars value={book.rating.average} size={22} />
            <span className="text-lg font-semibold tabular-nums">{formatRating(book.rating.average)}</span>
            <span className="text-sm text-muted">
              {book.rating.count} {pluralize(book.rating.count, "оценка", "оценки", "оценок")}
            </span>
          </div>

          {book.genres.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Жанры">
              {book.genres.map((genre) => (
                <li key={genre.id}>
                  <Link
                    href={`/books?genre=${encodeURIComponent(genre.name)}`}
                    className="rounded-full border border-line px-3 py-1 text-sm text-muted transition-colors hover:border-gilt hover:text-gilt"
                  >
                    {genre.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {book.description ? (
            <p className="max-w-2xl whitespace-pre-line font-serif leading-relaxed text-ink/90">{book.description}</p>
          ) : (
            <p className="text-muted">Описания пока нет.</p>
          )}

          <PriceBlock price={book.price} />

          <p className="text-sm text-muted">
            {book.language !== "und" && <span>Язык издания: {languageLabel(book.language)}</span>}
            {book.language !== "und" && book.isbn && " · "}
            {book.isbn && <span>ISBN {book.isbn}</span>}
          </p>

          <LibraryButtons bookId={book.id} status={libraryEntry?.status ?? null} isSignedIn={signedIn} hasRated={Boolean(ownReview)} />
        </div>
      </div>

      {recommendation && <AiExplanation bookId={book.id} />}

      <section aria-labelledby="your-review" className="max-w-2xl">
        <h2 id="your-review" className="sr-only">
          Ваша оценка и отзыв
        </h2>
        <ReviewForm
          key={ownReview?.id ?? "none"}
          bookId={book.id}
          isSignedIn={signedIn}
          existing={ownReview ? { id: ownReview.id, rating: ownReview.rating, text: ownReview.text } : null}
        />
      </section>

      <section aria-labelledby="reviews-title" className="max-w-3xl">
        <h2 id="reviews-title" className="mb-4 text-2xl font-semibold">
          Отзывы читателей
        </h2>
        <ReviewList reviews={reviews.items} total={reviews.total} isAdmin={user?.role === "ADMIN"} />
      </section>
    </div>
  );
}
