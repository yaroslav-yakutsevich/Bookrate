import { fetchJson } from "./http";
import { cleanGenres } from "./genres";
import { detectLanguage, normalizeLanguageCode } from "@/lib/languages";
import type { BooksProvider, ExternalBook } from "./provider";

const BASE = "https://www.googleapis.com/books/v1";

export interface GoogleVolume {
  id?: string;
  volumeInfo?: {
    title?: string;
    authors?: string[];
    description?: string;
    publishedDate?: string;
    categories?: string[];
    language?: string;
    industryIdentifiers?: { type: string; identifier: string }[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
}

function stripHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function parseVolume(volume: GoogleVolume): ExternalBook | null {
  const info = volume.volumeInfo;
  if (!volume.id || !info?.title) return null;

  const ids = info.industryIdentifiers ?? [];
  const isbn =
    ids.find((item) => item.type === "ISBN_13")?.identifier ?? ids.find((item) => item.type === "ISBN_10")?.identifier ?? null;

  const thumbnail = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail;
  const coverUrl = thumbnail ? thumbnail.replace(/^http:\/\//, "https://").replace("&edge=curl", "") : null;

  const published = info.publishedDate?.match(/^\d{4}(-\d{2}-\d{2})?/)?.[0] ?? info.publishedDate?.match(/^\d{4}/)?.[0] ?? null;

  return {
    source: "google",
    externalId: volume.id,
    title: info.title,
    authors: info.authors?.length ? info.authors : ["Unknown author"],
    description: info.description ? stripHtml(info.description) : null,
    isbn,
    coverUrl,
    publishedAt: published,
    genres: cleanGenres(info.categories?.flatMap((category) => category.split("/"))),
    language: info.language ? normalizeLanguageCode(info.language) : detectLanguage(info.title),
  };
}

export class GoogleBooksProvider implements BooksProvider {
  readonly name = "google" as const;

  constructor(private readonly apiKey?: string) {}

  private withKey(url: string): string {
    return this.apiKey ? `${url}&key=${encodeURIComponent(this.apiKey)}` : url;
  }

  async search(query: string, limit = 20): Promise<ExternalBook[]> {
    const url = this.withKey(
      `${BASE}/volumes?q=${encodeURIComponent(query)}&maxResults=${Math.min(limit, 40)}&printType=books`,
    );
    const data = await fetchJson<{ items?: GoogleVolume[] }>(url);
    return (data?.items ?? []).map(parseVolume).filter((book): book is ExternalBook => book !== null);
  }

  async getById(externalId: string): Promise<ExternalBook | null> {
    if (!/^[\w-]{4,30}$/.test(externalId)) return null;
    const volume = await fetchJson<GoogleVolume>(this.withKey(`${BASE}/volumes/${externalId}?`));
    return volume ? parseVolume(volume) : null;
  }
}
