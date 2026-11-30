import { requireAdminPage } from "@/lib/admin-guard";
import Link from "next/link";
import { DeleteReviewButton } from "@/components/delete-review-button";
import { Stars } from "@/components/stars";
import { Table, cell } from "@/components/table";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export default async function AdminReviewsPage() {
  await requireAdminPage();
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { user: { select: { username: true } }, book: { select: { id: true, title: true } } },
  });

  if (reviews.length === 0) return <p className="text-muted">Отзывов пока нет.</p>;

  return (
    <Table head={["Книга", "Пользователь", "Оценка", "Отзыв", "Дата", ""]}>
      {reviews.map((review) => (
        <tr key={review.id}>
          <td className={cell}>
            <Link href={`/books/${review.book.id}`} className="font-semibold hover:text-gilt">
              {review.book.title}
            </Link>
          </td>
          <td className={cell}>{review.user.username}</td>
          <td className={cell}>
            <Stars value={review.rating} size={14} />
          </td>
          <td className={`${cell} max-w-xs truncate text-muted`}>{review.text ?? "Только оценка"}</td>
          <td className={cell}>{formatDate(review.createdAt.toISOString())}</td>
          <td className={`${cell} text-right`}>
            <DeleteReviewButton reviewId={review.id} />
          </td>
        </tr>
      ))}
    </Table>
  );
}
