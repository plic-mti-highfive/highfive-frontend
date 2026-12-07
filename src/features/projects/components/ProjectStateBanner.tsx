import { Lock } from "lucide-react";

import { Button } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { ApiError } from "@/api/client";
import { useTransitionProject } from "@/api/queries/projects";
import type { ProjectState, ProjectTransition } from "@/domain";
import type { ProjectCapabilities } from "../lib/capabilities";

const BANNERS: Partial<
  Record<
    ProjectState,
    {
      message: string;
      transition: ProjectTransition;
      action: string;
      capability: "canPublish" | "canCompleteOrReopen" | "canArchive";
    }
  >
> = {
  draft: {
    message: "Ce projet est un brouillon, il n'est pas encore publié.",
    transition: "publish",
    action: "Publier le projet",
    capability: "canPublish",
  },
  done: {
    message:
      "Ce projet est terminé. Le Lab est en lecture seule, les commentaires restent ouverts.",
    transition: "reopen",
    action: "Rouvrir le projet",
    capability: "canCompleteOrReopen",
  },
  archived: {
    message: "Ce projet est archivé.",
    transition: "reactivate",
    action: "Réactiver le projet",
    capability: "canArchive",
  },
};

/** Etat d'une fiche non active, avec le retour permis a qui regarde (R-PR3..R-PR6). */
export function ProjectStateBanner({
  slug,
  state,
  capabilities,
}: {
  slug: string;
  state: ProjectState;
  capabilities: ProjectCapabilities;
}) {
  const transition = useTransitionProject(slug);
  const banner = BANNERS[state];
  if (!banner) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg px-4 py-3 text-body-sm",
        state === "archived"
          ? "bg-muted text-muted-foreground"
          : "bg-info-bg text-info-fg",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          {state === "archived" && (
            <Lock size={14} className="mr-1.5 inline align-text-bottom" />
          )}
          {banner.message}
        </p>
        {capabilities[banner.capability] && (
          <Button
            variant="brand"
            size="sm"
            loading={transition.isPending}
            onClick={() => transition.mutate(banner.transition)}
          >
            {banner.action}
          </Button>
        )}
      </div>
      {transition.error && (
        <p role="alert" className="text-danger-fg">
          {transition.error instanceof ApiError
            ? transition.error.message
            : "L'action a échoué. Réessaie dans un instant."}
        </p>
      )}
    </div>
  );
}
