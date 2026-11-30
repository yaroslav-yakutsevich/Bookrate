"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass } from "@/lib/ui";

export function DeleteReviewButton({ reviewId, className }: { reviewId: string; className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function remove() {
    if (!window.confirm("Удалить этот отзыв?")) return;
    setPending(true);
    try {
      await apiFetch(`/api/reviews/${reviewId}`, { method: "DELETE" });
      toast.success("Отзыв удалён");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={remove} disabled={pending} className={buttonClass("danger", "sm", className)}>
      <Trash2 size={14} aria-hidden />
      Удалить
    </button>
  );
}
