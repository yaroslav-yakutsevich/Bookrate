import { requireAdminPage } from "@/lib/admin-guard";
import { notFound } from "next/navigation";
import { BookForm } from "@/components/book-form";
import { findBook, listGenres } from "@/lib/services/books";

export default async function AdminEditBookPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const [book, genres] = await Promise.all([findBook(id), listGenres()]);
  if (!book) notFound();

  return (
    <div>
      <h2 className="mb-6 text-2xl font-semibold">Редактирование: {book.title}</h2>
      <BookForm book={book} genreSuggestions={genres.map((genre) => genre.name)} onSavedHref="/admin/books" />
    </div>
  );
}
