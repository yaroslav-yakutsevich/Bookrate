"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin/users", label: "Пользователи" },
  { href: "/admin/books", label: "Книги" },
  { href: "/admin/authors", label: "Авторы" },
  { href: "/admin/reviews", label: "Отзывы" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Разделы администрирования" className="mb-8 flex flex-wrap gap-2 border-b border-line pb-3">
      {ITEMS.map((item) => {
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn("rounded-md px-3 py-2 text-sm font-medium transition-colors", active ? "bg-raised text-gilt" : "text-muted hover:bg-raised hover:text-ink")}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
