import * as React from "react";

import { cn } from "@shared/lib/cn";
import { type AccentName } from "@shared/lib/accent";

export interface TagPillProps extends Omit<
  React.ComponentProps<"span">,
  "onClick"
> {
  label: string;
  /** Accent explicite ; sans accent, la pastille reste neutre (refonte : la couleur vient du contenu). */
  accent?: AccentName;
  size?: "xs" | "sm";
  onClick?: () => void;
}

function TagPill({
  label,
  accent,
  size = "sm",
  onClick,
  className,
  ...props
}: TagPillProps) {
  return (
    <span
      data-slot="tag-pill"
      data-accent={accent}
      onClick={
        onClick &&
        ((e: React.MouseEvent) => {
          e.stopPropagation();
          onClick();
        })
      }
      className={cn(
        "inline-flex items-center rounded-pill tracking-normal whitespace-nowrap transition-opacity",
        accent
          ? "bg-[var(--accent-light)] text-[var(--accent-dark)] font-medium"
          : "bg-muted text-muted-foreground",
        size === "xs" ? "text-label px-1.5 py-0.5" : "text-body-sm px-2 py-0.5",
        onClick && "cursor-pointer hover:opacity-75",
        className,
      )}
      {...props}
    >
      {label}
    </span>
  );
}

export { TagPill };
