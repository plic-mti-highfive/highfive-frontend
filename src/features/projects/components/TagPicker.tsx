import { useId, useState } from "react";
import { EmptyState, Spinner, TagPill } from "@shared/ui";
import { TagSearchField } from "@shared/components/TagSearchField";
import { cn } from "@shared/lib/cn";
import { filterByLabel, NO_TAG_MATCH } from "@shared/lib/searchText";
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
  searchable = true,
  variant = "pills",
}: {
  selected: string[];
  onChange: (tags: string[]) => void;
  max?: number;
  searchable?: boolean;
  variant?: "pills" | "chips";
}) {
  const [query, setQuery] = useState("");
  const listId = useId();
  const { data: tags, isLoading } = useTags();

  if (isLoading) {
    return <Spinner size="sm" />;
  }
  if (!tags || tags.length === 0) {
    return <EmptyState title="Aucun thème disponible pour l'instant." />;
  }

  const visible = searchable
    ? filterByLabel(tags, query, (t) => t.label)
    : tags;

  function toggle(tagId: string) {
    if (selected.includes(tagId)) {
      onChange(selected.filter((id) => id !== tagId));
    } else if (selected.length < max) {
      onChange([...selected, tagId]);
    }
  }

  function selectFirst() {
    const first = visible.find((t) => !selected.includes(t.id));
    if (!first || selected.length >= max) return;
    onChange([...selected, first.id]);
    setQuery("");
  }

  return (
    <div
      className={cn("flex flex-col", variant === "chips" ? "gap-4" : "gap-2")}
    >
      {searchable && (
        <TagSearchField
          value={query}
          onValueChange={setQuery}
          controls={listId}
          resultCount={visible.length}
          onSubmitFirst={selectFirst}
        />
      )}
      {visible.length === 0 && (
        <p className="text-body-md text-muted-foreground">{NO_TAG_MATCH}</p>
      )}
      <div id={listId} className="flex flex-wrap gap-2">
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
