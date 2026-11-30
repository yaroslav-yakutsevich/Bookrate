"use client";

import { useState } from "react";
import { BookForm } from "@/components/book-form";
import { ExternalSearch } from "@/components/external-search";
import { cn } from "@/lib/utils";

export function AddBookTabs({ genreSuggestions, initialTitle = "" }: { genreSuggestions: string[]; initialTitle?: string }) {
  // Coming from an unsuccessful search the visitor wants the manual form with the title already filled in.
  const [tab, setTab] = useState<"external" | "manual">(initialTitle ? "manual" : "external");

  const tabClass = (active: boolean) =>
    cn("rounded-md px-4 py-2 text-sm font-medium transition-colors", active ? "bg-raised text-gilt" : "text-muted hover:bg-raised hover:text-ink");

  return (
    <div>
      <div role="tablist" aria-label="Способ добавления" className="mb-8 flex gap-2 border-b border-line pb-3">
        <button role="tab" type="button" id="tab-external" aria-selected={tab === "external"} aria-controls="panel-external" onClick={() => setTab("external")} className={tabClass(tab === "external")}>
          Найти во внешнем каталоге
        </button>
        <button role="tab" type="button" id="tab-manual" aria-selected={tab === "manual"} aria-controls="panel-manual" onClick={() => setTab("manual")} className={tabClass(tab === "manual")}>
          Добавить вручную
        </button>
      </div>
      <div role="tabpanel" id="panel-external" aria-labelledby="tab-external" hidden={tab !== "external"}>
        {tab === "external" && (
          <>
            <p className="mb-5 max-w-xl text-sm text-muted">
              Найдите книгу в открытом каталоге, и мы сохраним название, автора, описание и обложку в BookRate. Если нужной книги нет, добавьте её вручную.
            </p>
            <ExternalSearch />
          </>
        )}
      </div>
      <div role="tabpanel" id="panel-manual" aria-labelledby="tab-manual" hidden={tab !== "manual"}>
        {tab === "manual" && <BookForm genreSuggestions={genreSuggestions} initialTitle={initialTitle} />}
      </div>
    </div>
  );
}
