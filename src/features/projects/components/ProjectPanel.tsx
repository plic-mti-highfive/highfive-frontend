import type { ComponentProps } from "react";

import { cn } from "@shared/lib/cn";

/**
 * Bloc de la fiche (refonte) : plus de cadre. Les sections s'enchainent a plat
 * dans la colonne de contenu, separees par l'espacement et leur titre.
 */
export function ProjectPanel({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="project-panel"
      className={cn("flex flex-col", className)}
      {...props}
    />
  );
}
