import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button, Input } from "@shared/ui";
import { ConfirmActionDialog } from "@features/admin/components/ConfirmActionDialog";
import { ApiError } from "@/api/client";
import { useDeleteProject } from "@/api/queries/projects";

/** R-PR7 : suppression par le porteur, confirmee par la saisie du titre. */
export function DeleteProjectSection({
  slug,
  title,
  onDeleted,
}: {
  slug: string;
  title: string;
  /** Appele avant de quitter la page du projet supprime. */
  onDeleted?: () => void;
}) {
  const navigate = useNavigate();
  const deleteProject = useDeleteProject(slug);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setTyped("");
      deleteProject.reset();
    }
  }

  return (
    <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
      <p className="text-body-sm text-muted-foreground">
        La suppression est définitive.
      </p>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Supprimer le projet
      </Button>
      <ConfirmActionDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Supprimer ce projet ?"
        description={`Saisis « ${title} » pour confirmer. La suppression est définitive.`}
        confirmLabel="Supprimer définitivement"
        destructive
        pending={deleteProject.isPending}
        confirmDisabled={typed !== title}
        onConfirm={() =>
          deleteProject.mutate(typed, {
            onSuccess: () => {
              onDeleted?.();
              navigate("/", { replace: true });
            },
          })
        }
      >
        <Input
          aria-label="Titre du projet"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        {deleteProject.error && (
          <p role="alert" className="text-body-sm text-danger-fg">
            {deleteProject.error instanceof ApiError
              ? deleteProject.error.message
              : "La suppression a échoué. Réessaie dans un instant."}
          </p>
        )}
      </ConfirmActionDialog>
    </div>
  );
}
