import { useState } from "react";
import { Search } from "lucide-react";
import { EmptyState, Input, Spinner, TagPill } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { useTags } from "@/api/queries/tags";

/**
 * Selection de tags dans la liste fermee (R-T1/R-T2, doc 04 §7) : jamais de
 * saisie libre. Reutilise a la creation et a l'edition en place.
 * `chips` : gros boutons a bascule avec la pastille de couleur du theme
 * (creation de projet) ; `pills` : pastilles compactes (edition).
 */
export function TagPicker({
  selected,
  onChange,
  max = 5,
  searchable = false,
  variant = "pills",
}: {
  selected: string[];
  onChange: (tags: string[]) => void;
  max?: number;
  searchable?: boolean;
  variant?: "pills" | "chips";
}) {
  const [query, setQuery] = useState("");
  const { data: tags, isLoading } = useTags();

  if (isLoading) {
    return <Spinner size="sm" />;
  }
  if (!tags || tags.length === 0) {
    return <EmptyState title="Aucun thème disponible pour l'instant." />;
  }

  const visible =
    searchable && query.trim()
      ? tags.filter((t) =>
          t.label.toLowerCase().includes(query.trim().toLowerCase()),
        )
      : tags;

  function toggle(tagId: string) {
    if (selected.includes(tagId)) {
      onChange(selected.filter((id) => id !== tagId));
    } else if (selected.length < max) {
      onChange([...selected, tagId]);
    }
  }

  return (
    <div
      className={cn("flex flex-col", variant === "chips" ? "gap-4" : "gap-2")}
    >
      {searchable && (
        <div className="relative">
          <Search
            size={16}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Rechercher un thème"
            placeholder="Rechercher un thème"
            value={query}
            className="pl-9"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}
      {visible.length === 0 && (
        <p className="text-body-md text-muted-foreground">
          Aucun thème pour « {query.trim()} ».
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {visible.map((tag) => {
          const active = selected.includes(tag.id);
          if (variant === "chips") {
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                disabled={!active && selected.length >= max}
                onClick={() => toggle(tag.id)}
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-body-md font-medium transition-colors duration-fast outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-input text-foreground hover:bg-muted",
                )}
              >
                <span
                  aria-hidden
                  data-accent={tag.accent}
                  className="size-2.5 rounded-xs bg-[var(--accent-base)]"
                />
                {tag.label}
              </button>
            );
          }
          return (
            <TagPill
              key={tag.id}
              label={tag.label}
              accent={tag.accent}
              onClick={() => toggle(tag.id)}
              className={active ? "ring-1 ring-current" : "opacity-60"}
            />
          );
        })}
      </div>
      <p className="text-body-sm text-muted-foreground">
        {variant === "chips"
          ? `${selected.length} sur ${max}`
          : `${selected.length} / ${max} thèmes sélectionnés`}
      </p>
    </div>
  );
}
