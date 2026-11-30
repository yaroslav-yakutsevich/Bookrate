import { DeleteReviewButton } from "@/components/delete-review-button";
import { Stars } from "@/components/stars";
import { formatDate, pluralize } from "@/lib/utils";
import type { ReviewDTO } from "@/types";

export function ReviewList({ reviews, total, isAdmin }: { reviews: ReviewDTO[]; total: number; isAdmin: boolean }) {
  const withText = reviews.filter((review) => review.text);

  if (total === 0) {
    return <p className="rounded-lg border border-dashed border-line px-6 py-10 text-center text-sm text-muted">Пока никто не оценил эту книгу. Станьте первым.</p>;
  }

  return (
    <div>
      <p className="mb-4 text-sm text-muted">
        {total} {pluralize(total, "оценка", "оценки", "оценок")}, из них с отзывом: {withText.length}
        {total > reviews.length && ` (показаны последние ${reviews.length})`}
      </p>
      <ul className="space-y-4">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-lg border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold">{review.user.username}</span>
              <Stars value={review.rating} size={15} />
              <time dateTime={review.createdAt} className="text-xs text-muted">
                {formatDate(review.createdAt)}
              </time>
              {isAdmin && <DeleteReviewButton reviewId={review.id} className="ml-auto" />}
            </div>
            {review.text ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/90">{review.text}</p>
            ) : (
              <p className="mt-2 text-sm text-muted">Только оценка, без текста.</p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
