import { useState } from "react";

import { Button } from "@shared/ui";
import { ConfirmActionDialog } from "@features/admin/components/ConfirmActionDialog";
import { ApiError } from "@/api/client";
import { useTransitionProject } from "@/api/queries/projects";
import type { ProjectState } from "@/domain";

const ACTIONS = {
  complete: {
    label: "Terminer le projet",
    title: "Terminer ce projet ?",
    description:
      "Le Lab passe en lecture seule, les commentaires restent ouverts. Tu pourras le rouvrir.",
    confirm: "Terminer",
  },
  archive: {
    label: "Archiver le projet",
    title: "Archiver ce projet ?",
    description:
      "Il n'apparaîtra plus dans les listes ni sur les profils. Tu le retrouveras sur ton profil, dans « Brouillons et archives », pour le réactiver.",
    confirm: "Archiver",
  },
};

/** R-PR4/R-PR5 : terminer revient au porteur et au co-porteur, archiver au porteur. */
export function ProjectClosingSection({
  slug,
  state,
  canComplete,
  canArchive,
  onDone,
}: {
  slug: string;
  state: ProjectState;
  canComplete: boolean;
  canArchive: boolean;
  onDone: () => void;
}) {
  const transition = useTransitionProject(slug);
  const [pending, setPending] = useState<keyof typeof ACTIONS | null>(null);

  const available = [
    canComplete && state === "active" && ("complete" as const),
    canArchive && state !== "archived" && ("archive" as const),
  ].filter((action) => action !== false);
  if (available.length === 0) return null;

  const action = pending ? ACTIONS[pending] : null;

  return (
    <div className="mt-12 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
      {available.map((key) => (
        <Button
          key={key}
          variant="outline"
          onClick={() => {
            transition.reset();
            setPending(key);
          }}
        >
          {ACTIONS[key].label}
        </Button>
      ))}
      {transition.error && (
        <p role="alert" className="w-full text-body-sm text-danger-fg">
          {transition.error instanceof ApiError
            ? transition.error.message
            : "L'action a échoué. Réessaie dans un instant."}
        </p>
      )}
      <ConfirmActionDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={action?.title ?? ""}
        description={action?.description}
        confirmLabel={action?.confirm ?? ""}
        onConfirm={() => {
          if (!pending) return;
          transition.mutate(pending, { onSuccess: onDone });
          setPending(null);
        }}
      />
    </div>
  );
}
