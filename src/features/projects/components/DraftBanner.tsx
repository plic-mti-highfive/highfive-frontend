import { Button } from "@shared/ui";
import { ApiError } from "@/api/client";
import { useTransitionProject } from "@/api/queries/projects";

/** Bandeau d'un brouillon. R-PR3 : publier revient au porteur. */
export function DraftBanner({
  slug,
  canPublish,
}: {
  slug: string;
  canPublish: boolean;
}) {
  const transition = useTransitionProject(slug);

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-info-bg px-4 py-3 text-body-sm text-info-fg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>Ce projet est un brouillon, il n'est pas encore publié.</p>
        {canPublish && (
          <Button
            variant="brand"
            size="sm"
            loading={transition.isPending}
            onClick={() => transition.mutate("publish")}
          >
            Publier le projet
          </Button>
        )}
      </div>
      {transition.error && (
        <p role="alert" className="text-danger-fg">
          {transition.error instanceof ApiError
            ? transition.error.message
            : "La publication a échoué. Réessaie dans un instant."}
        </p>
      )}
    </div>
  );
}
