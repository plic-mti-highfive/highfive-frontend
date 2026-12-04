import { Skeleton } from "@shared/ui";

/**
 * Squelettes à la forme exacte des cartes de Découvrir (image 16/10, avatar,
 * trois lignes). Aucun balayage animé (le `Skeleton` primitif pulse).
 */
function ProjectCardSkeleton({ featured = false }: { featured?: boolean }) {
  return (
    <div className="flex flex-col">
      <Skeleton className="aspect-16/10 w-full rounded-md" />
      <div className="flex gap-2.5 pt-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className={featured ? "h-5 w-2/3" : "h-4 w-3/4"} />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_1fr]">
        <ProjectCardSkeleton featured />
        <div className="grid grid-cols-2 gap-x-5 gap-y-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProjectCardSkeleton key={i} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <ProjectCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
