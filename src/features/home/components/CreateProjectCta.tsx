import { useNavigate } from "react-router-dom";

import { Button } from "@shared/ui";

/**
 * Clôture du feed Découvrir (V2, "donner envie de naviguer plutôt que de
 * scroller jusqu'au vide") : relance vers la création, dans une bande à
 * l'encre qui ferme la page (seul aplat sombre du mode clair).
 */
export function CreateProjectCta() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl bg-foreground px-8 py-7 text-background sm:flex-row sm:items-center">
      <h2 className="text-heading-md">Une idée de projet ?</h2>
      <Button
        variant="brand"
        size="lg"
        className="shrink-0 rounded-full px-5"
        onClick={() => navigate("/projets/nouveau")}
      >
        Lancer un projet
      </Button>
    </div>
  );
}
