import type { ReactNode } from "react";

import { SiteHeader } from "./SiteHeader";

/**
 * Coquille des pages de travail hors `SiteLayout` (editeur de la fiche) :
 * l'en-tete commun du site au-dessus, sans rangee de themes ni pied de page
 * (refonte : un seul en-tete partout).
 */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
