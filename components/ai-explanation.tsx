"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/states";
import { apiFetch } from "@/lib/client-api";
import { AI_UNAVAILABLE_MESSAGE } from "@/lib/messages";

interface ExplanationResponse {
  status: "ok" | "unavailable" | "insufficient_data";
  explanation: string | null;
  message: string | null;
}

type State = { phase: "loading" } | { phase: "done"; data: ExplanationResponse } | { phase: "failed" };

/** "Why you may like it": an AI-written explanation for a book the rule-based engine already recommended. */
export function AiExplanation({ bookId }: { bookId: string }) {
  const [state, setState] = useState<State>({ phase: "loading" });

  useEffect(() => {
    let cancelled = false;
    apiFetch<ExplanationResponse>(`/api/recommendations/${bookId}/explanation`, { method: "POST" })
      .then((data) => !cancelled && setState({ phase: "done", data }))
      .catch(() => !cancelled && setState({ phase: "failed" }));
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  if (state.phase === "done" && state.data.status === "insufficient_data") return null;

  const unavailable = state.phase === "failed" || (state.phase === "done" && state.data.status === "unavailable");

  return (
    <section aria-labelledby="why-title" className="rounded-lg border border-gilt/30 bg-gilt/5 p-5">
      <h2 id="why-title" className="flex items-center gap-2 font-serif text-lg font-semibold text-gilt">
        <Sparkles size={18} aria-hidden />
        Почему вам понравится?
      </h2>
      <div className="mt-3 text-sm leading-relaxed" aria-live="polite">
        {state.phase === "loading" && (
          <div className="space-y-2" role="status" aria-label="Готовим объяснение">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {state.phase === "done" && state.data.status === "ok" && <p>{state.data.explanation}</p>}
        {unavailable && <p className="text-muted">{AI_UNAVAILABLE_MESSAGE}</p>}
      </div>
    </section>
  );
}
