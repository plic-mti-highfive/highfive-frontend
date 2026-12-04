import { useNavigate } from "react-router-dom";

import { Button } from "@shared/ui";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { SiteHeader } from "../layouts/SiteHeader";

/**
 * Page introuvable (route `*`), migree depuis src/pages/NotFoundPage.tsx —
 * primitives seules, vocabulaire doc 17 (pas de « Oups », tutoiement, casse
 * de phrase). Montee hors coquille site (elle sert autant sous `/lab` que
 * sous une route classique), mais avec l'en-tete commun (refonte).
 */
export default function NotFoundPage() {
  const navigate = useNavigate();
  useDocumentTitle("Page introuvable");

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-3 border-t border-border px-8 pb-24 text-center">
        <h1 className="text-display-lg font-semibold tracking-tight text-foreground">
          Cette page n'existe pas
        </h1>
        <p className="text-body-lg text-muted-foreground">
          Elle a peut-être été déplacée ou supprimée.
        </p>
        <Button
          variant="brand"
          size="lg"
          className="mt-4 h-12 px-6 text-body-lg"
          onClick={() => navigate("/")}
        >
          Retour à Découvrir
        </Button>
      </main>
    </div>
  );
}
