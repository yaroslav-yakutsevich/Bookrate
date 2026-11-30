import { fetchJson } from "./http";
import { cleanGenres } from "./genres";
import { detectLanguage } from "@/lib/languages";
import type { BooksProvider, ExternalBook } from "./provider";

const DEFAULT_BASE = "https://openlibrary.org";
const FIELDS = "key,title,author_name,first_publish_year,isbn,cover_i,subject,language";

export interface OpenLibrarySearchDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  isbn?: string[];
  cover_i?: number;
  subject?: string[];
  language?: string[];
}

export interface OpenLibraryWork {
  description?: string | { value?: string };
  subjects?: string[];
  first_publish_date?: string;
}

function pickIsbn(isbns: string[] | undefined): string | null {
  if (!isbns?.length) return null;
  return isbns.find((value) => value.length === 13) ?? isbns.find((value) => value.length === 10) ?? null;
}

export function parseSearchDoc(doc: OpenLibrarySearchDoc): ExternalBook | null {
  if (!doc.key?.startsWith("/works/") || !doc.title) return null;

  return {
    source: "openlibrary",
    externalId: doc.key.replace("/works/", ""),
    title: doc.title,
    authors: doc.author_name?.length ? doc.author_name : ["Unknown author"],
    description: null,
    isbn: pickIsbn(doc.isbn),
    coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null,
    publishedAt: doc.first_publish_year ? String(doc.first_publish_year) : null,
    genres: cleanGenres(doc.subject),
    language: detectLanguage(doc.title, doc.language),
  };
}

export function parseWorkDescription(work: OpenLibraryWork | null): string | null {
  if (!work?.description) return null;
  const text = typeof work.description === "string" ? work.description : work.description.value;
  if (!text) return null;
  // Open Library descriptions often end with a "----------" separator followed by source notes.
  return text.split(/\r?\n-{5,}/)[0].trim() || null;
}

export class OpenLibraryProvider implements BooksProvider {
  readonly name = "openlibrary" as const;

  constructor(private readonly base: string = DEFAULT_BASE) {}

  async search(query: string, limit = 20): Promise<ExternalBook[]> {
    const url = `${this.base}/search.json?q=${encodeURIComponent(query)}&limit=${limit}&fields=${FIELDS}`;
    const data = await fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(url);
    return (data?.docs ?? []).map(parseSearchDoc).filter((book): book is ExternalBook => book !== null);
  }

  async getById(externalId: string): Promise<ExternalBook | null> {
    if (!/^OL\d+W$/.test(externalId)) return null;

    const [search, work] = await Promise.all([
      fetchJson<{ docs?: OpenLibrarySearchDoc[] }>(
        `${this.base}/search.json?q=${encodeURIComponent(`key:/works/${externalId}`)}&limit=1&fields=${FIELDS}`,
      ),
      fetchJson<OpenLibraryWork>(`${this.base}/works/${externalId}.json`),
    ]);

    const base = search?.docs?.[0] ? parseSearchDoc(search.docs[0]) : null;
    if (!base) return null;

    return {
      ...base,
      description: parseWorkDescription(work),
      genres: base.genres.length ? base.genres : cleanGenres(work?.subjects),
    };
  }
}
