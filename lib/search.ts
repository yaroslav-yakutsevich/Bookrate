/**
 * Case variants of a search query. PostgreSQL's case-insensitive matching (ILIKE) of non-ASCII text depends on the
 * locale the database cluster was created with, so Cyrillic queries are also tried as lower, UPPER, Capitalised
 * and Title Case, which makes search work regardless of that setting.
 */
export function searchVariants(query: string): string[] {
  const q = query.trim();
  if (!q) return [];
  const lower = q.toLowerCase();
  const capitalized = lower.charAt(0).toUpperCase() + lower.slice(1);
  const titleCase = lower.replace(/(^|[\s\-«"(])(\p{L})/gu, (_match, separator: string, letter: string) => separator + letter.toUpperCase());
  return [...new Set([q, lower, q.toUpperCase(), capitalized, titleCase])];
}
