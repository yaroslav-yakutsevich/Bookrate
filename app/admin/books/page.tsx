import { requireAdminPage } from "@/lib/admin-guard";
import Link from "next/link";
import { DeleteBookButton } from "@/components/admin-actions";
import { Table, cell } from "@/components/table";
import { listBooks } from "@/lib/services/books";
import { buttonClass } from "@/lib/ui";
import { formatRating } from "@/lib/utils";

export default async function AdminBooksPage() {
  await requireAdminPage();
  const { items, total } = await listBooks({ sort: "title", pageSize: 50 });

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Всего книг: {total}{total > items.length && `, показаны первые ${items.length}`}</p>
      <Table head={["Название", "Автор", "Оценки", "Источник", ""]}>
        {items.map((book) => (
          <tr key={book.id}>
            <td className={cell}>
              <Link href={`/books/${book.id}`} className="font-semibold hover:text-gilt">
                {book.title}
              </Link>
            </td>
            <td className={cell}>{book.author.name}</td>
            <td className={`${cell} tabular-nums`}>
              {formatRating(book.rating.average)} ({book.rating.count})
            </td>
            <td className={cell}>{book.source === "manual" ? "Вручную" : book.source}</td>
            <td className={`${cell} flex justify-end gap-2`}>
              <Link href={`/admin/books/${book.id}`} className={buttonClass("secondary", "sm")}>
                Изменить
              </Link>
              <DeleteBookButton bookId={book.id} title={book.title} />
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
