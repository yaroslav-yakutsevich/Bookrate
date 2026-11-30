"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 350;

/** Catalog search with debounce: the URL (/books?q=…) is the single source of truth for results. */
export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQuery = pathname === "/books" ? (params.get("q") ?? "") : "";

  const [value, setValue] = useState(urlQuery);
  const lastPushed = useRef(urlQuery);

  // Keep the input in sync when navigation changes the query (back button, clearing filters, …).
  useEffect(() => {
    setValue(urlQuery);
    lastPushed.current = urlQuery;
  }, [urlQuery]);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed === lastPushed.current) return;

    const timer = setTimeout(() => {
      lastPushed.current = trimmed;
      const next = new URLSearchParams(pathname === "/books" ? params.toString() : "");
      if (trimmed) next.set("q", trimmed);
      else next.delete("q");
      next.delete("page");
      const url = `/books${next.toString() ? `?${next}` : ""}`;
      if (pathname === "/books") router.replace(url);
      else router.push(url);
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [value, pathname, params, router]);

  return (
    <form
      role="search"
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = value.trim();
        lastPushed.current = trimmed;
        router.push(trimmed ? `/books?q=${encodeURIComponent(trimmed)}` : "/books");
      }}
    >
      <label className="relative block">
        <span className="sr-only">Поиск по названию, автору или жанру</span>
        <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Название, автор или жанр"
          className="h-10 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-muted/70 focus:border-gilt focus:outline-none"
        />
      </label>
    </form>
  );
}
