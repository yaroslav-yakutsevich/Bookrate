import Link from "next/link";
import { EmptyState } from "@/components/states";
import { buttonClass } from "@/lib/ui";

export default function NotFound() {
  return (
    <EmptyState title="Страница не найдена">
      <p>Проверьте адрес или вернитесь на главную.</p>
      <Link href="/" className={buttonClass("primary", "md", "mt-5")}>
        На главную
      </Link>
    </EmptyState>
  );
}
