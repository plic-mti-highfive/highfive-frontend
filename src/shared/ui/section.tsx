import * as React from "react";

import { cn } from "@shared/lib/cn";

export interface SectionProps extends React.ComponentProps<"section"> {
  title?: string;
  actions?: React.ReactNode;
  /** `lg` : titre de section de premier niveau (Découvrir). `md` (défaut) : sous-titre compact (panneaux latéraux). */
  titleSize?: "md" | "lg";
  /** Nombre d'elements, affiche en gris a cote du titre (« L'équipe 6 »). */
  count?: number;
}

function Section({
  title,
  actions,
  titleSize = "md",
  count,
  children,
  className,
  ...props
}: SectionProps) {
  return (
    <section
      data-slot="section"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    >
      {(title || actions) && (
        <div className="flex items-center gap-3">
          {title && (
            <h2
              className={cn(
                "shrink-0 font-semibold text-foreground",
                titleSize === "lg" ? "text-heading-md" : "text-body-lg",
              )}
            >
              {title}
            </h2>
          )}
          {count !== undefined && (
            <span className="-ml-0.5 text-body-md text-muted-foreground">
              {count}
            </span>
          )}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export { Section };
