import { useNavigate } from "react-router-dom";

import { Button } from "@shared/ui";

/**
 * Clôture du feed Découvrir (V2, "donner envie de naviguer plutôt que de
 * scroller jusqu'au vide") : relance vers la création plutôt qu'une fin de
 * liste muette.
 */
export function CreateProjectCta() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-8 sm:flex-row sm:items-center">
      <h2 className="text-heading-md font-semibold text-foreground">
        Une idée de projet ?
      </h2>
      <Button
        variant="outline"
        size="lg"
        className="shrink-0 px-4"
        onClick={() => navigate("/projets/nouveau")}
      >
        Lancer un projet
      </Button>
    </div>
  );
}
