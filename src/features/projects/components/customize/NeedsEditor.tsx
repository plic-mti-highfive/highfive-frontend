import { useState } from "react";
import { Plus, X } from "lucide-react";

import { Button, IconButton, Input } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import type { Need } from "@/domain";
import { INFO_NEED_MIN, INFO_NEEDS_MAX } from "../../lib/projectInfo";

/**
 * Profils recherches, edites a leur place dans la fiche : la liste telle
 * qu'elle s'affiche, un bouton pour retirer chaque profil, et un champ pour
 * en ajouter (Entree ou « Ajouter »), {@link INFO_NEEDS_MAX} au plus.
 */
export function NeedsEditor({
  needs,
  onChange,
}: {
  needs: Need[];
  onChange: (needs: Need[]) => void;
}) {
  const [newLabel, setNewLabel] = useState("");

  function add() {
    const label = newLabel.trim();
    if (label.length < INFO_NEED_MIN) return;
    onChange([...needs, { id: crypto.randomUUID(), label, fulfilled: false }]);
    setNewLabel("");
  }

  return (
    <div className="flex flex-col gap-3">
      {needs.length > 0 && (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {needs.map((need) => (
            <li
              key={need.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border border-border py-2 pr-2 pl-4",
                need.fulfilled ? "bg-muted" : "bg-card",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 shrink-0 rounded-sm",
                  need.fulfilled ? "bg-border" : "bg-brand",
                )}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 break-words text-body-md",
                  need.fulfilled
                    ? "text-muted-foreground line-through"
                    : "font-semibold text-foreground",
                )}
              >
                {need.label}
              </span>
              <IconButton
                aria-label={`Retirer « ${need.label} »`}
                size="sm"
                onClick={() =>
                  onChange(needs.filter((other) => other.id !== need.id))
                }
              >
                <X size={14} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      {needs.length < INFO_NEEDS_MAX && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <Input
            value={newLabel}
            maxLength={40}
            aria-label="Nouveau profil recherché"
            placeholder="quelqu'un pour…"
            onChange={(event) => setNewLabel(event.target.value)}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={newLabel.trim().length < INFO_NEED_MIN}
          >
            <Plus aria-hidden="true" />
            Ajouter
          </Button>
        </form>
      )}
    </div>
  );
}
