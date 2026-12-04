import { Skeleton } from "@shared/ui";

/**
 * Squelette de la grille de resultats (doc 12 E-02), a la forme des cartes
 * projet (ratio 4/3, coins arrondis). Aucun balayage anime.
 */
export function SearchResultsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="aspect-4/3 rounded-lg" />
      ))}
    </div>
  );
}
