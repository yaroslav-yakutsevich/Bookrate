import { BlockUserButton } from "@/components/admin-actions";
import { Table, cell } from "@/components/table";
import { prisma } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin-guard";
import { formatDate } from "@/lib/utils";

export default async function AdminUsersPage() {
  const admin = await requireAdminPage();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { reviews: true, library: true } } },
  });

  return (
    <Table head={["Пользователь", "Роль", "Оценок", "В библиотеке", "Регистрация", "Статус", ""]}>
      {users.map((user) => (
        <tr key={user.id}>
          <td className={cell}>
            <p className="font-semibold">{user.username}</p>
            <p className="text-xs text-muted">{user.email}</p>
          </td>
          <td className={cell}>{user.role === "ADMIN" ? "Админ" : "Пользователь"}</td>
          <td className={`${cell} tabular-nums`}>{user._count.reviews}</td>
          <td className={`${cell} tabular-nums`}>{user._count.library}</td>
          <td className={cell}>{formatDate(user.createdAt.toISOString())}</td>
          <td className={cell}>{user.isBlocked ? <span className="text-danger">Заблокирован</span> : <span className="text-mint">Активен</span>}</td>
          <td className={`${cell} text-right`}>
            <BlockUserButton userId={user.id} isBlocked={user.isBlocked} disabled={user.id === admin.id} />
          </td>
        </tr>
      ))}
    </Table>
  );
}
