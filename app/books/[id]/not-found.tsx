import Link from "next/link";
import { EmptyState } from "@/components/states";
import { buttonClass } from "@/lib/ui";

export default function BookNotFound() {
  return (
    <EmptyState title="Такой книги нет">
      <p>Возможно, её удалили или ссылка введена с ошибкой.</p>
      <Link href="/books" className={buttonClass("primary", "md", "mt-5")}>
        Перейти в каталог
      </Link>
    </EmptyState>
  );
}
