"use client";

import { Bookmark, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass } from "@/lib/ui";
import { cn } from "@/lib/utils";
import type { LibraryStatus } from "@/types";

interface LibraryButtonsProps {
  bookId: string;
  status: LibraryStatus | null;
  isSignedIn: boolean;
  hasRated: boolean;
}

export function LibraryButtons({ bookId, status, isSignedIn, hasRated }: LibraryButtonsProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function toggle(target: LibraryStatus) {
    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(`/books/${bookId}`)}`);
      return;
    }
    setPending(true);
    try {
      if (status === target) {
        await apiFetch(`/api/users/me/books/${bookId}`, { method: "DELETE" });
        toast.success("Книга убрана из библиотеки");
      } else {
        await apiFetch("/api/users/me/books", { method: "POST", body: JSON.stringify({ bookId, status: target }) });
        toast.success(target === "READ" ? "Отмечено как прочитанное" : "Добавлено в «Хочу прочитать»");
      }
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        aria-pressed={status === "READ"}
        disabled={pending}
        onClick={() => toggle("READ")}
        className={cn(buttonClass("secondary"), status === "READ" && "border-mint bg-mint/15 text-mint hover:border-mint")}
      >
        <Check size={16} aria-hidden />
        Прочитано
      </button>
      <button
        type="button"
        aria-pressed={status === "WANT_TO_READ"}
        disabled={pending || (hasRated && status !== "WANT_TO_READ")}
        title={hasRated ? "Вы уже оценили эту книгу" : undefined}
        onClick={() => toggle("WANT_TO_READ")}
        className={cn(buttonClass("secondary"), status === "WANT_TO_READ" && "border-gilt bg-gilt/15 text-gilt hover:border-gilt")}
      >
        <Bookmark size={16} aria-hidden />
        Хочу прочитать
      </button>
    </div>
  );
}
