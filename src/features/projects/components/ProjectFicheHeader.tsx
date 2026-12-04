import type { ReactNode } from "react";

import type { Project, UserSummary } from "@/domain";
import { ProjectBanner } from "./ProjectBanner";
import { ProjectHeader } from "./ProjectHeader";

/**
 * Cadre de la fiche (refonte) : identite collee a gauche, banniere et contenu
 * (onglets, sections) a droite. Partage entre la fiche (`ProjectLayout`) et
 * l'apercu live de l'editeur, pour que l'apercu rende exactement la fiche.
 * Requete de conteneur : dans l'apercu etroit, les deux colonnes s'empilent.
 */
export function ProjectFicheHeader({
  project,
  owner,
  isAuthenticated,
  isMember,
  canEdit,
  highfiveGiven,
  children,
}: {
  project: Project;
  owner?: UserSummary;
  isAuthenticated: boolean;
  isMember: boolean;
  canEdit: boolean;
  highfiveGiven: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-10 @4xl:grid-cols-[23rem_minmax(0,1fr)] @4xl:gap-16">
        <aside className="@4xl:sticky @4xl:top-24 @4xl:self-start">
          <ProjectHeader
            project={project}
            owner={owner}
            isAuthenticated={isAuthenticated}
            isMember={isMember}
            canEdit={canEdit}
            highfiveGiven={highfiveGiven}
          />
        </aside>
        <div className="flex min-w-0 flex-col gap-6">
          <ProjectBanner
            banner={project.customization?.banner}
            projectTitle={project.title}
          />
          {children}
        </div>
      </div>
    </div>
  );
}
