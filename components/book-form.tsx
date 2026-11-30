"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, errorMessage, fieldErrors } from "@/lib/client-api";
import { LANGUAGES } from "@/lib/languages";
import { buttonClass, inputClass } from "@/lib/ui";
import type { BookDTO } from "@/types";

export interface BookFormValues {
  title: string;
  author: string;
  description: string;
  isbn: string;
  coverUrl: string;
  publishedAt: string;
  language: string;
  priceMin: string;
  priceMax: string;
  genres: string;
}

interface BookFormProps {
  /** Existing book: switches the form to admin editing (PUT) instead of creating (POST). */
  book?: BookDTO;
  genreSuggestions?: string[];
  onSavedHref?: string;
  /** Prefills the title, e.g. with the text of an unsuccessful search. */
  initialTitle?: string;
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function BookForm({ book, genreSuggestions = [], onSavedHref, initialTitle = "" }: BookFormProps) {
  const router = useRouter();
  const editing = Boolean(book);
  const [values, setValues] = useState<BookFormValues>({
    title: book?.title ?? initialTitle,
    author: book?.author.name ?? "",
    description: book?.description ?? "",
    isbn: book?.isbn ?? "",
    coverUrl: book?.coverUrl ?? "",
    publishedAt: book?.publishedAt ? new Date(book.publishedAt).toISOString().slice(0, 10) : "",
    language: book?.language ?? "ru",
    priceMin: book?.price ? String(book.price.minByn) : "",
    priceMax: book?.price ? String(book.price.maxByn) : "",
    genres: book?.genres.map((genre) => genre.name).join(", ") ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const set = (key: keyof BookFormValues) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const selectedGenres = values.genres.split(",").map((genre) => genre.trim().toLowerCase()).filter(Boolean);
  function addGenre(name: string) {
    if (selectedGenres.includes(name.toLowerCase())) return;
    setValues((current) => ({ ...current, genres: current.genres.trim() ? `${current.genres.replace(/,\s*$/, "")}, ${name}` : name }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const local: Record<string, string> = {};
    if (!values.title.trim()) local.title = "Укажите название.";
    if (!values.author.trim()) local.author = "Укажите автора.";
    const isbn = values.isbn.replace(/[\s-]/g, "");
    if (isbn && !/^(\d{9}[\dXx]|\d{13})$/.test(isbn)) local.isbn = "ISBN должен состоять из 10 или 13 символов.";
    if (values.coverUrl.trim() && !/^https?:\/\//i.test(values.coverUrl.trim())) local.coverUrl = "Ссылка должна начинаться с http:// или https://.";
    if (values.publishedAt.trim() && !/^\d{4}(-\d{2}-\d{2})?$/.test(values.publishedAt.trim())) local.publishedAt = "Формат: ГГГГ или ГГГГ-ММ-ДД.";
    const parsePrice = (value: string) => (value.trim() === "" ? null : Number(value.replace(",", ".").replace(/\s/g, "")));
    const priceMin = parsePrice(values.priceMin);
    const priceMax = parsePrice(values.priceMax);
    if ((priceMin !== null && !(priceMin > 0)) || (priceMax !== null && !(priceMax > 0))) local.priceMin = "Цена должна быть положительным числом.";
    else if ((priceMin === null) !== (priceMax === null)) local.priceMin = "Укажите обе границы цены или оставьте оба поля пустыми.";
    else if (priceMin !== null && priceMax !== null && priceMax < priceMin) local.priceMin = "Максимальная цена не может быть меньше минимальной.";
    setErrors(local);
    if (Object.keys(local).length > 0) return;

    const payload = {
      title: values.title.trim(),
      author: values.author.trim(),
      description: values.description.trim() || null,
      isbn: isbn || null,
      coverUrl: values.coverUrl.trim() || null,
      publishedAt: values.publishedAt.trim() || null,
      language: values.language,
      priceMinByn: priceMin,
      priceMaxByn: priceMax,
      genres: values.genres.split(",").map((genre) => genre.trim()).filter(Boolean),
    };

    setPending(true);
    try {
      const saved = editing
        ? await apiFetch<BookDTO>(`/api/books/${book!.id}`, { method: "PUT", body: JSON.stringify(payload) })
        : await apiFetch<BookDTO>("/api/books", { method: "POST", body: JSON.stringify(payload) });
      toast.success(editing ? "Изменения сохранены" : "Книга добавлена в каталог");
      router.push(onSavedHref ?? `/books/${saved.id}`);
      router.refresh();
    } catch (error) {
      const serverFields = fieldErrors(error);
      if (Object.keys(serverFields).length > 0) setErrors(serverFields);
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl space-y-5">
      <Field id="title" label="Название" error={errors.title}>
        <input id="title" value={values.title} onChange={set("title")} maxLength={300} className={inputClass} aria-invalid={Boolean(errors.title)} />
      </Field>
      <Field id="author" label="Автор" error={errors.author} hint="Если автор уже есть в каталоге, он будет использован, иначе создан новый.">
        <input id="author" value={values.author} onChange={set("author")} maxLength={200} className={inputClass} aria-invalid={Boolean(errors.author)} />
      </Field>
      <Field id="description" label="Описание" error={errors.description}>
        <textarea id="description" value={values.description} onChange={set("description")} rows={5} maxLength={5000} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="isbn" label="ISBN" error={errors.isbn} hint="10 или 13 символов, дефисы можно не убирать">
          <input id="isbn" value={values.isbn} onChange={set("isbn")} className={inputClass} aria-invalid={Boolean(errors.isbn)} />
        </Field>
        <Field id="publishedAt" label="Дата публикации" error={errors.publishedAt} hint="ГГГГ или ГГГГ-ММ-ДД">
          <input id="publishedAt" value={values.publishedAt} onChange={set("publishedAt")} placeholder="1949" className={inputClass} aria-invalid={Boolean(errors.publishedAt)} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field id="language" label="Язык издания">
          <select id="language" value={values.language} onChange={set("language")} className={inputClass}>
            {LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="priceMin" label="Цена в Беларуси от, BYN" error={errors.priceMin ?? errors.priceMinByn}>
          <input id="priceMin" inputMode="decimal" value={values.priceMin} onChange={set("priceMin")} placeholder="15" className={inputClass} aria-invalid={Boolean(errors.priceMin)} />
        </Field>
        <Field id="priceMax" label="Цена в Беларуси до, BYN" error={errors.priceMaxByn}>
          <input id="priceMax" inputMode="decimal" value={values.priceMax} onChange={set("priceMax")} placeholder="25" className={inputClass} />
        </Field>
      </div>
      <p className="-mt-3 text-xs text-muted">Цена необязательна. Укажите ориентировочный диапазон по магазинам Беларуси.</p>
      <Field id="coverUrl" label="Ссылка на обложку" error={errors.coverUrl} hint="Необязательно. Без ссылки будет сгенерирована обложка.">
        <input id="coverUrl" value={values.coverUrl} onChange={set("coverUrl")} placeholder="https://" className={inputClass} aria-invalid={Boolean(errors.coverUrl)} />
      </Field>
      <Field id="genres" label="Жанры" error={errors.genres} hint="Через запятую, не больше 8">
        <input id="genres" value={values.genres} onChange={set("genres")} className={inputClass} />
        {genreSuggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2" aria-label="Существующие жанры">
            {genreSuggestions.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => addGenre(name)}
                disabled={selectedGenres.includes(name.toLowerCase())}
                className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted transition-colors hover:border-gilt hover:text-gilt disabled:cursor-default disabled:border-gilt/40 disabled:text-gilt"
              >
                {name}
              </button>
            ))}
          </div>
        )}
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("primary")}>
        {pending ? "Сохраняем…" : editing ? "Сохранить изменения" : "Добавить книгу"}
      </button>
    </form>
  );
}
