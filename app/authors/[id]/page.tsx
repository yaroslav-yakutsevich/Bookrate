import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookCard, BookGrid } from "@/components/book-card";
import { getAuthor } from "@/lib/services/authors";
import { listBooks } from "@/lib/services/books";
import { ApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

async function loadAuthor(id: string) {
  try {
    return await getAuthor(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const author = await loadAuthor((await params).id);
  return { title: author?.name ?? "Автор не найден" };
}

export default async function AuthorPage({ params }: { params: Params }) {
  const { id } = await params;
  const author = await loadAuthor(id);
  if (!author) notFound();

  const books = await listBooks({ authorId: id, sort: "popular", pageSize: 50 });

  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold sm:text-4xl">{author.name}</h1>
        {author.biography ? <p className="mt-4 font-serif leading-relaxed text-ink/90">{author.biography}</p> : <p className="mt-4 text-muted">Биографии пока нет.</p>}
      </header>
      <section aria-labelledby="author-books">
        <h2 id="author-books" className="mb-6 text-2xl font-semibold">
          Книги автора
        </h2>
        <BookGrid>
          {books.items.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </BookGrid>
      </section>
    </div>
  );
}
