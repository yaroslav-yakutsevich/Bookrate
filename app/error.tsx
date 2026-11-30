"use client";

import { ErrorState } from "@/components/states";
import { buttonClass } from "@/lib/ui";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorState title="Не удалось загрузить страницу">
      <p>Произошла ошибка на сервере. Попробуйте обновить страницу чуть позже.</p>
      <button type="button" onClick={reset} className={buttonClass("secondary", "md", "mt-4")}>
        Попробовать снова
      </button>
    </ErrorState>
  );
}
