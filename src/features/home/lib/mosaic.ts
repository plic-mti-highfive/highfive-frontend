export type MosaicSpan = "big" | "wide" | "small";

/**
 * Tailles des tuiles qui suivent la grande, selon leur nombre : la mosaïque
 * (4 colonnes, 3 rangées au plus) reste pleine, sans trou, et le nombre de
 * petites tuiles est toujours pair pour que la grille à 2 colonnes le soit aussi.
 */
export const SPANS_AFTER_LEAD: MosaicSpan[][] = [
  [],
  ["big"],
  ["wide", "wide"],
  ["small", "small", "wide"],
  ["small", "small", "small", "small"],
  ["small", "small", "wide", "wide", "wide"],
  ["small", "small", "wide", "small", "small", "wide"],
];

export const MOSAIC_MAX = SPANS_AFTER_LEAD.length;
