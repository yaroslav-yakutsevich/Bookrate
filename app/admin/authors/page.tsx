import { requireAdminPage } from "@/lib/admin-guard";
import Link from "next/link";
import { Table, cell } from "@/components/table";
import { listAuthors } from "@/lib/services/authors";
import { buttonClass } from "@/lib/ui";

export default async function AdminAuthorsPage() {
  await requireAdminPage();
  const { items, total } = await listAuthors({ pageSize: 50 });

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Всего авторов: {total}</p>
      <Table head={["Имя", "Книг", "Биография", ""]}>
        {items.map((author) => (
          <tr key={author.id}>
            <td className={cell}>
              <Link href={`/authors/${author.id}`} className="font-semibold hover:text-gilt">
                {author.name}
              </Link>
            </td>
            <td className={`${cell} tabular-nums`}>{author.bookCount}</td>
            <td className={`${cell} max-w-xs truncate text-muted`}>{author.biography ?? "—"}</td>
            <td className={`${cell} text-right`}>
              <Link href={`/admin/authors/${author.id}`} className={buttonClass("secondary", "sm")}>
                Изменить
              </Link>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
