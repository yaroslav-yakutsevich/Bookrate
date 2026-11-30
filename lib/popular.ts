/** "Popular" shelves favour Russian-language books and authors, but are not Russian-only. */
export const POPULAR_LANGUAGE = "ru";
export const POPULAR_LANGUAGE_SHARE = 0.8;

/**
 * Picks `limit` items from a list that is already ranked by popularity so that roughly `share` of them
 * are preferred (Russian-language). If there are not enough preferred items the rest is filled with
 * others, and if there are not enough others the leftover preferred items fill the gap.
 * The result keeps the original popularity order.
 */
export function selectWithLanguageShare<T>(
  ranked: readonly T[],
  limit: number,
  isPreferred: (item: T) => boolean,
  share: number = POPULAR_LANGUAGE_SHARE,
): T[] {
  const preferred = ranked.filter(isPreferred);
  const others = ranked.filter((item) => !isPreferred(item));
  const quota = Math.min(limit, Math.ceil(limit * share));

  const fromPreferred = preferred.slice(0, quota);
  const fromOthers = others.slice(0, limit - fromPreferred.length);
  const missing = limit - fromPreferred.length - fromOthers.length;
  const backfill = missing > 0 ? preferred.slice(fromPreferred.length, fromPreferred.length + missing) : [];

  const rank = new Map(ranked.map((item, index) => [item, index]));
  return [...fromPreferred, ...fromOthers, ...backfill].sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0));
}
