import type { Metadata } from "next";
import { AddBookTabs } from "@/components/add-book-tabs";
import { PageHeading } from "@/components/states";
import { requirePageUser } from "@/lib/page-auth";
import { listGenres } from "@/lib/services/books";

export const metadata: Metadata = { title: "Добавить книгу" };
export const dynamic = "force-dynamic";

export default async function NewBookPage({ searchParams }: { searchParams: Promise<{ title?: string }> }) {
  const title = (await searchParams).title?.trim().slice(0, 300) ?? "";
  // Keep the prefilled title through the login redirect.
  await requirePageUser(title ? `/books/new?title=${encodeURIComponent(title)}` : "/books/new");
  const genres = await listGenres();

  return (
    <div>
      <PageHeading title="Добавить книгу">
        {title
          ? "Мы не нашли эту книгу в поиске. Заполните данные, и она появится в каталоге BookRate."
          : "Обычно искать нужно через строку поиска: найденные книги добавляются в один клик. Здесь можно добавить книгу вручную."}
      </PageHeading>
      <AddBookTabs genreSuggestions={genres.map((genre) => genre.name)} initialTitle={title} />
    </div>
  );
}
