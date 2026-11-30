"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { RatingInput } from "@/components/rating-input";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass, inputClass } from "@/lib/ui";
import type { ReviewDTO } from "@/types";

interface ReviewFormProps {
  bookId: string;
  isSignedIn: boolean;
  existing: { id: string; rating: number; text: string | null } | null;
}

const MAX_TEXT = 3000;

export function ReviewForm({ bookId, isSignedIn, existing }: ReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null);
  const [reviewId, setReviewId] = useState<string | null>(existing?.id ?? null);
  const [text, setText] = useState(existing?.text ?? "");
  const [pending, setPending] = useState(false);

  if (!isSignedIn) {
    return (
      <div className="rounded-lg border border-line bg-surface p-5">
        <p className="font-serif text-lg font-semibold">Ваша оценка</p>
        <p className="mt-1 text-sm text-muted">Войдите, чтобы оценить книгу и написать отзыв.</p>
        <div className="mt-4 flex gap-3">
          <Link href={`/login?next=${encodeURIComponent(`/books/${bookId}`)}`} className={buttonClass("primary")}>
            Войти
          </Link>
          <Link href="/register" className={buttonClass("secondary")}>
            Создать аккаунт
          </Link>
        </div>
      </div>
    );
  }

  async function saveRating(value: number) {
    const previous = rating;
    setRating(value);
    setPending(true);
    try {
      if (reviewId) {
        await apiFetch<ReviewDTO>(`/api/reviews/${reviewId}`, { method: "PUT", body: JSON.stringify({ rating: value }) });
        toast.success("Оценка обновлена");
      } else {
        const created = await apiFetch<ReviewDTO>(`/api/books/${bookId}/reviews`, { method: "POST", body: JSON.stringify({ rating: value }) });
        setReviewId(created.id);
        toast.success("Оценка сохранена");
      }
      router.refresh();
    } catch (error) {
      setRating(previous);
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function saveText(event: React.FormEvent) {
    event.preventDefault();
    if (!reviewId) return;
    setPending(true);
    try {
      await apiFetch(`/api/reviews/${reviewId}`, { method: "PUT", body: JSON.stringify({ text: text.trim() || null }) });
      toast.success(text.trim() ? "Отзыв сохранён" : "Отзыв удалён, оценка осталась");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  async function removeReview() {
    if (!reviewId || !window.confirm("Удалить вашу оценку и отзыв?")) return;
    setPending(true);
    try {
      await apiFetch(`/api/reviews/${reviewId}`, { method: "DELETE" });
      setReviewId(null);
      setRating(null);
      setText("");
      toast.success("Оценка удалена");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <p className="font-serif text-lg font-semibold">{reviewId ? "Ваша оценка" : "Оцените книгу"}</p>
      <div className="mt-3">
        <RatingInput value={rating} onChange={saveRating} disabled={pending} />
      </div>

      {reviewId ? (
        <form onSubmit={saveText} className="mt-5 space-y-3">
          <label className="block text-sm font-medium" htmlFor="review-text">
            Отзыв
          </label>
          <textarea
            id="review-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_TEXT}
            rows={4}
            placeholder="Что вам понравилось или не понравилось? Необязательно."
            className={inputClass}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className={buttonClass("primary")}>
              Сохранить отзыв
            </button>
            <button type="button" disabled={pending} onClick={removeReview} className={buttonClass("danger")}>
              Удалить оценку
            </button>
            <span className="ml-auto text-xs tabular-nums text-muted">
              {text.length} / {MAX_TEXT}
            </span>
          </div>
        </form>
      ) : (
        <p className="mt-3 text-sm text-muted">Выберите оценку, и появится поле для отзыва.</p>
      )}
    </div>
  );
}
