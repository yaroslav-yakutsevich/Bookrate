const NOISE = [
  "accessible book",
  "protected daisy",
  "in library",
  "large type",
  "lending library",
  "internet archive",
  "open library",
  "overdrive",
  "reading level",
  "nyt:",
  "new york times",
  "bestseller",
  "juvenile",
  "specimens",
  "study guides",
  "history and criticism",
];

/** Common English subjects mapped to the Russian genre names used in BookRate, so that recommendations connect them. */
const GENRE_RU: Record<string, string> = {
  "science fiction": "Фантастика",
  "sci-fi": "Фантастика",
  dystopia: "Антиутопия",
  dystopias: "Антиутопия",
  "dystopian fiction": "Антиутопия",
  dystopian: "Антиутопия",
  fantasy: "Фэнтези",
  "fantasy fiction": "Фэнтези",
  "epic fantasy": "Фэнтези",
  classic: "Классика",
  classics: "Классика",
  "classic literature": "Классика",
  romance: "Романтика",
  "love stories": "Романтика",
  adventure: "Приключения",
  "adventure stories": "Приключения",
  drama: "Драма",
  satire: "Сатира",
  "psychological fiction": "Психологический роман",
  psychological: "Психологический роман",
  "philosophical fiction": "Философская проза",
  philosophy: "Философская проза",
  "post-apocalyptic": "Постапокалипсис",
  "apocalyptic fiction": "Постапокалипсис",
  cyberpunk: "Киберпанк",
  "magic realism": "Магический реализм",
  "magical realism": "Магический реализм",
  "historical fiction": "Историческая проза",
  mystery: "Детектив",
  detective: "Детектив",
  "detective and mystery stories": "Детектив",
  horror: "Ужасы",
  thriller: "Триллер",
  suspense: "Триллер",
  poetry: "Поэзия",
  biography: "Биография",
  history: "История",
  fiction: "Проза",
};

/**
 * External catalogs return subjects, not clean genres ("Accessible book", "Fiction, dystopian", ...).
 * Keep short, plain, human-readable ones and capitalise the first letter.
 */
export function cleanGenres(subjects: readonly string[] | undefined, limit = 5): string[] {
  if (!subjects) return [];
  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of subjects) {
    const value = raw.trim().replace(/\s+/g, " ");
    const lower = value.toLowerCase();
    if (value.length < 3 || value.length > 30) continue;
    if (/[\d:()/\\]/.test(value)) continue;
    if (value.split(" ").length > 3) continue;
    if (NOISE.some((noise) => lower.includes(noise))) continue;

    const name = GENRE_RU[lower] ?? value.charAt(0).toUpperCase() + value.slice(1);
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
    if (result.length >= limit) break;
  }
  return result;
}
