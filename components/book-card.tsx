import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import { PriceTag } from "@/components/price";
import { Stars } from "@/components/stars";
import { formatRating, formatYear } from "@/lib/utils";
import type { BookDTO } from "@/types";

interface BookCardProps {
  book: BookDTO;
  /** Optional line under the author, e.g. the user's own rating. */
  footer?: React.ReactNode;
}

export function BookCard({ book, footer }: BookCardProps) {
  const year = formatYear(book.publishedAt);
  return (
    <article className="group flex flex-col gap-3">
      <Link href={`/books/${book.id}`} className="block transition-transform duration-200 group-hover:-translate-y-1">
        <BookCover title={book.title} author={book.author.name} coverUrl={book.coverUrl} />
        <h3 className="mt-3 line-clamp-2 font-serif text-base font-semibold leading-snug group-hover:text-gilt">{book.title}</h3>
      </Link>
      <div className="-mt-1 space-y-1 text-sm">
        <p className="text-muted">
          <Link href={`/authors/${book.author.id}`} className="hover:text-ink hover:underline">
            {book.author.name}
          </Link>
          {year && <span> · {year}</span>}
        </p>
        <p className="flex items-center gap-2 text-muted">
          <Stars value={book.rating.average} size={14} />
          <span className="tabular-nums">{book.rating.count > 0 ? formatRating(book.rating.average) : "нет оценок"}</span>
        </p>
        <PriceTag price={book.price} />
        {footer}
      </div>
    </article>
  );
}

export function BookGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">{children}</div>;
}
