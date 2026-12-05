import { useId, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronDown,
  FolderOpen,
  Plus,
  Tag as TagIcon,
  Users,
  X,
} from "lucide-react";

import { Avatar, Button, EmptyState, Section, TagPill } from "@shared/ui";
import { ProjectCard } from "@shared/components/projects";
import { TagSearchField } from "@shared/components/TagSearchField";
import { cn } from "@shared/lib/cn";
import { filterByLabel, NO_TAG_MATCH } from "@shared/lib/searchText";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { useSearch, useTrendingTags } from "@/api/queries/search";
import {
  getTagById,
  TAGS,
  type SearchEntityType,
  type SearchSort,
} from "@/domain";
import { SearchResultsSkeleton } from "../components/SearchResultsSkeleton";

/**
 * `/recherche` (doc 12 E-02, R-R4) : filtres dans la query string —
 * `q`, `type` (projets/personnes/tags, francais cote URL par mission), `tags`
 * (liste, comme le reste de R-R4), `tri`. Traduits ici vers les enums anglais
 * du domaine (`SearchEntityType`, `SearchSort`) au moment de l'appel API.
 */

type UrlType = "projets" | "personnes" | "tags";
type UrlSort = "recents" | "populaires" | "actifs";

const TYPE_TO_DOMAIN: Record<UrlType, SearchEntityType> = {
  projets: "projects",
  personnes: "users",
  tags: "tags",
};

const SORT_TO_DOMAIN: Record<UrlSort, SearchSort> = {
  recents: "recent",
  populaires: "popular",
  actifs: "active",
};

const TABS: { value: UrlType; label: string; icon: typeof FolderOpen }[] = [
  { value: "projets", label: "Projets", icon: FolderOpen },
  { value: "personnes", label: "Personnes", icon: Users },
  { value: "tags", label: "Thèmes", icon: TagIcon },
];

const SORTS: { value: UrlSort; label: string }[] = [
  { value: "recents", label: "Les plus récents" },
  { value: "populaires", label: "Les plus highfivés" },
  { value: "actifs", label: "Les plus actifs" },
];

/** Tri : segment actif sur fond carte, dans un rail `bg-muted`. */
function toggleCls(active: boolean) {
  return cn(
    "shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-body-md font-medium transition-colors duration-fast outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50",
    active
      ? "bg-card text-foreground shadow-rest"
      : "text-muted-foreground hover:text-foreground",
  );
}

/** Type de résultat : onglet souligné, comme les onglets de la fiche. */
function typeTabCls(active: boolean) {
  return cn(
    "-mb-px flex items-center gap-1.5 border-b-2 py-3 text-body-lg font-medium transition-colors duration-fast outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50",
    active
      ? "border-foreground text-foreground"
      : "border-transparent text-muted-foreground hover:text-foreground",
  );
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [tagQuery, setTagQuery] = useState("");
  const tagListId = useId();

  const q = searchParams.get("q") ?? "";
  const typeParam = searchParams.get("type");
  const activeType: UrlType =
    typeParam === "personnes" || typeParam === "tags" ? typeParam : "projets";
  const activeTags = (searchParams.get("tags") ?? "")
    .split(",")
    .filter(Boolean);
  const sortParam = searchParams.get("tri");
  const activeSort: UrlSort =
    sortParam === "populaires" || sortParam === "actifs"
      ? sortParam
      : "recents";

  const hasQuery =
    Boolean(q.trim()) || activeTags.length > 0 || typeParam !== null;

  useDocumentTitle(q ? `Résultats pour « ${q} »` : "Recherche");

  const [extraPages, setExtraPages] = useState(0);
  const limit = Math.min(20 + extraPages * 20, 100);

  const results = useSearch(
    {
      limit: extraPages > 0 ? limit : undefined,
      q: q || undefined,
      types: [TYPE_TO_DOMAIN[activeType]],
      tags:
        activeType === "projets" && activeTags.length ? activeTags : undefined,
      sort: SORT_TO_DOMAIN[activeSort],
    },
    { enabled: hasQuery },
  );

  // R-R2 : recherche vide -> les themes les plus actifs plutot qu'un ecran blanc.
  const trendingTags = useTrendingTags();

  function updateParams(patch: Record<string, string | null>) {
    setExtraPages(0);
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function setTags(next: string[], extra: Record<string, string | null> = {}) {
    updateParams({
      tags: next.length ? next.join(",") : null,
      ...extra,
    });
  }

  function addTag(tagId: string, extra: Record<string, string | null> = {}) {
    if (activeTags.includes(tagId)) {
      if (Object.keys(extra).length) updateParams(extra);
      return;
    }
    setTags([...activeTags, tagId], extra);
  }

  function removeTag(tagId: string) {
    setTags(activeTags.filter((id) => id !== tagId));
  }

  function clearFilters() {
    updateParams({ tags: null });
  }

  const availableTags = TAGS.filter((tag) => !activeTags.includes(tag.id));
  const visibleTags = filterByLabel(availableTags, tagQuery, (t) => t.label);

  function addFirstVisibleTag() {
    const first = visibleTags[0];
    if (!first) return;
    addTag(first.id);
    setTagQuery("");
  }

  const projectItems = results.data?.projects?.items ?? [];
  const userItems = results.data?.users?.items ?? [];
  const tagItems = results.data?.tags?.items ?? [];
  const resultsCount =
    activeType === "projets"
      ? (results.data?.projects?.total ?? 0)
      : activeType === "personnes"
        ? (results.data?.users?.total ?? 0)
        : (results.data?.tags?.total ?? 0);

  return (
    <div className="mx-auto max-w-content px-8 pt-10">
      <div className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-1">
        <h1 className="text-display-lg font-semibold tracking-tight text-foreground">
          {q ? (
            <>
              Résultats pour{" "}
              <span className="text-muted-foreground">« {q} »</span>
            </>
          ) : (
            "Recherche"
          )}
        </h1>
        {hasQuery && (
          <p aria-live="polite" className="text-body-md text-muted-foreground">
            {resultsCount} résultat{resultsCount > 1 ? "s" : ""}
          </p>
        )}
      </div>

      <div className="mb-8 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-6 border-b border-border">
          {TABS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={activeType === value}
              onClick={() => updateParams({ type: value })}
              className={typeTabCls(activeType === value)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}

          {activeType === "projets" && (
            <div className="ml-auto mb-1.5 flex flex-wrap items-center gap-0.5 rounded-lg bg-muted p-0.5">
              {SORTS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={activeSort === value}
                  onClick={() =>
                    updateParams({ tri: value === "recents" ? null : value })
                  }
                  className={toggleCls(activeSort === value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeType === "projets" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-body-md text-muted-foreground">
              Thèmes
            </span>
            {activeTags.map((tagId) => {
              const tag = getTagById(tagId);
              const label = tag?.label ?? tagId;
              return (
                <button
                  key={tagId}
                  type="button"
                  aria-label={`Retirer le thème ${label}`}
                  onClick={() => removeTag(tagId)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-pill bg-foreground pl-3.5 pr-2.5 text-body-md text-background transition-opacity duration-fast hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {label}
                  <X aria-hidden size={14} />
                </button>
              );
            })}
            {availableTags.length > 0 && (
              <button
                type="button"
                aria-expanded={tagPickerOpen}
                onClick={() => setTagPickerOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-pill border border-dashed border-input px-3.5 text-body-md text-muted-foreground transition-colors duration-fast hover:border-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <Plus size={14} />
                Ajouter un thème
                <ChevronDown
                  size={12}
                  className={cn(
                    "transition-transform duration-fast",
                    tagPickerOpen && "rotate-180",
                  )}
                />
              </button>
            )}
            {activeTags.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Effacer
              </Button>
            )}
          </div>
        )}

        {activeType === "projets" &&
          tagPickerOpen &&
          availableTags.length > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3">
              <TagSearchField
                value={tagQuery}
                onValueChange={setTagQuery}
                controls={tagListId}
                resultCount={visibleTags.length}
                onSubmitFirst={addFirstVisibleTag}
                className="max-w-sm"
              />
              {visibleTags.length === 0 && (
                <p className="text-body-md text-muted-foreground">
                  {NO_TAG_MATCH}
                </p>
              )}
              <div id={tagListId} className="flex flex-wrap gap-1.5">
                {visibleTags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => addTag(tag.id)}
                    className="transition-transform duration-fast hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-pill"
                  >
                    <TagPill label={tag.label} size="sm" />
                  </button>
                ))}
              </div>
            </div>
          )}
      </div>

      {!hasQuery ? (
        <Section title="Thèmes les plus actifs">
          {trendingTags.isLoading ? (
            <SearchResultsSkeleton />
          ) : (
            <div className="flex flex-wrap gap-2">
              {(trendingTags.data ?? []).map(({ tag, projectsCount }) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => addTag(tag.id, { type: "projets" })}
                  className="flex items-center gap-2 rounded-pill border border-input bg-card px-3.5 py-1.5 text-body-md text-foreground transition-colors duration-fast hover:border-foreground"
                >
                  <span className="font-medium">{tag.label}</span>
                  <span className="text-body-sm text-muted-foreground">
                    {projectsCount} projet{projectsCount > 1 ? "s" : ""}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Section>
      ) : results.isLoading ? (
        <SearchResultsSkeleton />
      ) : results.isError ? (
        <EmptyState
          title="Impossible de charger les résultats"
          description="Vérifie ta connexion et réessaie."
          action={
            <Button variant="outline" onClick={() => results.refetch()}>
              Réessayer
            </Button>
          }
        />
      ) : (
        <>
          {activeType === "projets" &&
            (projectItems.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {projectItems.map((project) => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </div>
                {results.data?.projects?.nextCursor && limit < 100 && (
                  <div className="mt-10 flex justify-center">
                    <Button
                      variant="outline"
                      onClick={() => setExtraPages((n) => n + 1)}
                      disabled={results.isFetching}
                    >
                      Afficher plus de projets
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                title="Aucun projet trouvé"
                description={
                  q
                    ? `Rien ne correspond à « ${q} » pour l'instant.`
                    : undefined
                }
                action={
                  <div className="flex gap-2">
                    {activeTags.length > 0 && (
                      <Button variant="outline" onClick={clearFilters}>
                        Élargir la recherche
                      </Button>
                    )}
                    <Button onClick={() => navigate("/projets/nouveau")}>
                      Créer un projet sur ce sujet
                    </Button>
                  </div>
                }
              />
            ))}

          {activeType === "personnes" &&
            (userItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {userItems.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => navigate(`/u/${user.username}`)}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors duration-fast hover:bg-muted"
                  >
                    <Avatar
                      name={user.displayName ?? user.username}
                      src={user.avatar}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-body-lg font-semibold text-foreground">
                        {user.displayName ?? user.username}
                      </p>
                      <p className="truncate text-body-md text-muted-foreground">
                        @{user.username}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucune personne trouvée" />
            ))}

          {activeType === "tags" &&
            (tagItems.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tagItems.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => addTag(tag.id, { type: "projets" })}
                  >
                    <span className="inline-flex h-8 items-center rounded-pill border border-input bg-card px-3.5 text-body-md font-medium text-foreground transition-colors duration-fast hover:border-foreground">
                      {tag.label}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState title="Aucun thème trouvé" />
            ))}
        </>
      )}
    </div>
  );
}
