import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeading } from "@/components/states";
import { listAuthors } from "@/lib/services/authors";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "Авторы" };
export const dynamic = "force-dynamic";

export default async function AuthorsPage() {
  const { items, total } = await listAuthors({ pageSize: 50 });

  return (
    <div>
      <PageHeading title="Авторы">
        {total} {pluralize(total, "автор", "автора", "авторов")} в каталоге
      </PageHeading>
      {items.length === 0 ? (
        <EmptyState title="Авторов пока нет">Они появятся, когда в каталог добавят первые книги.</EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((author) => (
            <li key={author.id}>
              <Link href={`/authors/${author.id}`} className="flex h-full flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-gilt/60">
                <span className="font-serif text-lg font-semibold">{author.name}</span>
                <span className="mt-1 text-sm text-muted">
                  {author.bookCount} {pluralize(author.bookCount, "книга", "книги", "книг")}
                </span>
                {author.biography && <span className="mt-3 line-clamp-3 text-sm text-muted">{author.biography}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
