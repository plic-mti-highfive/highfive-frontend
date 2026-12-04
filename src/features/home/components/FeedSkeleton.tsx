import { Skeleton } from "@shared/ui";

const TILE_SPANS = [
  "sm:col-span-2 sm:row-span-2",
  "",
  "",
  "sm:col-span-2",
  "",
  "",
  "sm:col-span-2",
];

/**
 * Squelettes à la forme exacte de Découvrir : mosaïque (grande tuile + six
 * tuiles), puis rangée de quatre tuiles. Aucun balayage animé (le
 * `Skeleton` primitif pulse).
 */
export function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-14">
      <div className="grid auto-rows-tile grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {TILE_SPANS.map((span, i) => (
          <Skeleton key={i} className={`rounded-lg ${span}`} />
        ))}
      </div>
      <div className="grid auto-rows-tile grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="rounded-lg" />
        ))}
      </div>
    </div>
  );
}
