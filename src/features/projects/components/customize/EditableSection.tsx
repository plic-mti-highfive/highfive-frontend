import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff } from "lucide-react";

import { Button, IconButton } from "@shared/ui";
import { cn } from "@shared/lib/cn";

/**
 * Section de la fiche dans l'editeur : son titre et son contenu a leur place,
 * avec, si `controls` est fourni, ses reglages dans la ligne de titre
 * (monter, descendre, masquer). Les reglages se montrent au survol ou au
 * clavier, et restent visibles sur ecran tactile. Une section masquee reste
 * modifiable, attenuee et marquee « masquee sur la fiche ».
 */
export function EditableSection({
  title,
  count,
  visible = true,
  controls,
  children,
}: {
  title: string;
  count?: number;
  visible?: boolean;
  controls?: {
    canMoveUp: boolean;
    canMoveDown: boolean;
    onMove: (direction: -1 | 1) => void;
    onToggle: () => void;
  };
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "group -mx-4 flex flex-col gap-4 rounded-xl p-4 transition-shadow duration-fast hover:ring-1 hover:ring-border focus-within:ring-1 focus-within:ring-border",
        !visible && "border border-dashed border-input",
      )}
    >
      <div className="flex min-h-9 items-center gap-2">
        <h2
          className={cn(
            "text-heading-md text-foreground",
            !visible && "text-muted-foreground",
          )}
        >
          {title}
        </h2>
        {count !== undefined && (
          <span className="text-body-md text-muted-foreground">{count}</span>
        )}
        {!visible && (
          <span className="text-body-sm text-muted-foreground">
            · masquée sur la fiche
          </span>
        )}
        {controls && (
          <div
            className={cn(
              "ml-auto flex items-center gap-0.5 transition-opacity duration-fast",
              visible &&
                "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100",
            )}
          >
            <IconButton
              aria-label={`Monter « ${title} »`}
              size="sm"
              focusableWhenDisabled
              disabled={!controls.canMoveUp}
              onClick={() => controls.onMove(-1)}
            >
              <ArrowUp size={16} />
            </IconButton>
            <IconButton
              aria-label={`Descendre « ${title} »`}
              size="sm"
              focusableWhenDisabled
              disabled={!controls.canMoveDown}
              onClick={() => controls.onMove(1)}
            >
              <ArrowDown size={16} />
            </IconButton>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`${visible ? "Masquer" : "Afficher"} « ${title} »`}
              onClick={controls.onToggle}
            >
              {visible ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
              {visible ? "Masquer" : "Afficher"}
            </Button>
          </div>
        )}
      </div>
      <div className={cn(!visible && "opacity-60")}>{children}</div>
    </section>
  );
}
