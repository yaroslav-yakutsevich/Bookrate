"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass } from "@/lib/ui";

export function BlockUserButton({ userId, isBlocked, disabled }: { userId: string; isBlocked: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (!isBlocked && !window.confirm("Заблокировать пользователя? Он потеряет доступ к аккаунту.")) return;
    setPending(true);
    try {
      await apiFetch(`/api/admin/users/${userId}`, { method: "PATCH", body: JSON.stringify({ isBlocked: !isBlocked }) });
      toast.success(isBlocked ? "Пользователь разблокирован" : "Пользователь заблокирован");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={toggle} disabled={pending || disabled} className={buttonClass(isBlocked ? "secondary" : "danger", "sm")}>
      {isBlocked ? "Разблокировать" : "Заблокировать"}
    </button>
  );
}

export function DeleteBookButton({ bookId, title }: { bookId: string; title: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function remove() {
    if (!window.confirm(`Удалить книгу «${title}»? Все её оценки, отзывы и записи в библиотеках тоже будут удалены.`)) return;
    setPending(true);
    try {
      await apiFetch(`/api/books/${bookId}`, { method: "DELETE" });
      toast.success("Книга удалена");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <button type="button" onClick={remove} disabled={pending} className={buttonClass("danger", "sm")}>
      Удалить
    </button>
  );
}
