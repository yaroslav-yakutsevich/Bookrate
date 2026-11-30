export const LANGUAGES = [
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
  { code: "be", label: "Беларуская" },
  { code: "uk", label: "Українська" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "pl", label: "Polski" },
  { code: "it", label: "Italiano" },
  { code: "und", label: "Не указан" },
] as const;

export function languageLabel(code: string): string {
  return LANGUAGES.find((language) => language.code === code)?.label ?? code.toUpperCase();
}

const ISO3_TO_ISO1: Record<string, string> = {
  rus: "ru",
  eng: "en",
  bel: "be",
  ukr: "uk",
  ger: "de",
  deu: "de",
  fre: "fr",
  fra: "fr",
  spa: "es",
  pol: "pl",
  ita: "it",
};

const CYRILLIC = /[\u0400-\u04FF]/;

/**
 * Language of an external catalog record. Open Library lists the languages of *all* editions of a work,
 * so the script of the title is the most reliable hint; otherwise English wins over other listed languages.
 */
export function detectLanguage(title: string, codes?: readonly string[]): string {
  if (CYRILLIC.test(title)) return "ru";
  const mapped = (codes ?? []).map((code) => ISO3_TO_ISO1[code.toLowerCase()]).filter(Boolean);
  if (mapped.includes("en")) return "en";
  return mapped[0] ?? "und";
}

/** Normalises a catalog's own language code ("ru", "en-US", "rus") to ISO 639-1, or "und". */
export function normalizeLanguageCode(code: string | undefined): string {
  if (!code) return "und";
  const lower = code.toLowerCase();
  if (ISO3_TO_ISO1[lower]) return ISO3_TO_ISO1[lower];
  const short = lower.slice(0, 2);
  return /^[a-z]{2}$/.test(short) ? short : "und";
}
