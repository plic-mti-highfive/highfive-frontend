export const NO_TAG_MATCH = "Aucun thème ne correspond.";

/** Minuscules sans diacritiques : « Événement » et « evenement » se valent. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .trim();
}

/** Filtre une liste sur un libellé, insensible à la casse et aux accents. */
export function filterByLabel<T>(
  items: readonly T[],
  query: string,
  getLabel: (item: T) => string,
): T[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [...items];
  return items.filter((item) =>
    normalizeSearchText(getLabel(item)).includes(needle),
  );
}
