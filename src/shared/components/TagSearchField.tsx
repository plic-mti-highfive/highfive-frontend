import type { KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { Input } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { NO_TAG_MATCH } from "@shared/lib/searchText";

function countMessage(count: number) {
  if (count === 0) return NO_TAG_MATCH;
  return `${count} thème${count > 1 ? "s" : ""}`;
}

/**
 * Champ de filtre d'une liste de thèmes. Le parent filtre (voir
 * `filterByLabel`) et fournit le nombre de résultats, annoncé aux lecteurs
 * d'écran. Entrée choisit le premier résultat, Échap vide le champ.
 */
export function TagSearchField({
  value,
  onValueChange,
  controls,
  resultCount,
  onSubmitFirst,
  label = "Rechercher un thème",
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  /** `id` de la liste filtrée. */
  controls: string;
  resultCount: number;
  onSubmitFirst?: () => void;
  label?: string;
  className?: string;
}) {
  const active = value.trim().length > 0;

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      // Jamais de soumission du formulaire parent depuis ce champ.
      e.preventDefault();
      if (active && resultCount > 0) onSubmitFirst?.();
    } else if (e.key === "Escape" && value) {
      // Vide le champ sans fermer la boite de dialogue englobante.
      e.preventDefault();
      e.stopPropagation();
      onValueChange("");
    }
  }

  return (
    <div className={cn("relative", className)}>
      <Search
        size={16}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={label}
        aria-controls={controls}
        placeholder={label}
        autoComplete="off"
        value={value}
        className="pl-9"
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
      <span role="status" aria-live="polite" className="sr-only">
        {active ? countMessage(resultCount) : ""}
      </span>
    </div>
  );
}
