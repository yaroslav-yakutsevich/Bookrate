"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/lib/client-api";
import { buttonClass, inputClass } from "@/lib/ui";

export function AuthorForm({ author }: { author: { id: string; name: string; biography: string | null } }) {
  const router = useRouter();
  const [name, setName] = useState(author.name);
  const [biography, setBiography] = useState(author.biography ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Укажите имя автора.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      await apiFetch(`/api/authors/${author.id}`, {
        method: "PUT",
        body: JSON.stringify({ name: name.trim(), biography: biography.trim() || null }),
      });
      toast.success("Автор сохранён");
      router.push("/admin/authors");
      router.refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl space-y-5">
      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
          Имя
        </label>
        <input id="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={200} className={inputClass} aria-invalid={Boolean(error)} />
        {error && <p className="mt-1.5 text-sm text-danger">{error}</p>}
      </div>
      <div>
        <label htmlFor="biography" className="mb-1.5 block text-sm font-medium">
          Биография
        </label>
        <textarea id="biography" value={biography} onChange={(event) => setBiography(event.target.value)} rows={6} maxLength={5000} className={inputClass} />
      </div>
      <button type="submit" disabled={pending} className={buttonClass("primary")}>
        {pending ? "Сохраняем…" : "Сохранить"}
      </button>
    </form>
  );
}
