import { useState, type CSSProperties } from "react";
import { Hand } from "lucide-react";
import { Link } from "react-router-dom";

import { Avatar, TagPill } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { getAccent } from "@shared/lib/accent";
import { accentAttributes } from "@shared/lib/accentColor";
import { getTagById, type ProjectBanner, type ProjectSummary } from "@/domain";
import { preloadProjectDetail, preloadProjectFiche } from "@/app/preload";

function preloadFiche() {
  void preloadProjectFiche();
  void preloadProjectDetail();
}

/** Compteur non interactif (V2 : le highfive se donne sur la fiche projet
 * via `HighfiveButton`, plus depuis la carte — évite le double sens
 * "cliquable" sur un élément qui recouvre déjà tout le lien de la carte). */
function HighfiveCount({ count }: { count: number }) {
  return (
    <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 text-body-sm font-medium text-foreground">
      <Hand className="size-3.5" />
      <span className="tabular-nums">{count}</span>
    </span>
  );
}

const PARTICIPATION_LABEL: Record<ProjectSummary["participation"], string> = {
  open: "Ouvert à tous",
  on_request: "Sur demande",
  on_invite: "Sur invitation",
};

function participationLabel(project: ProjectSummary): string {
  return project.visibility === "private"
    ? "Privé"
    : PARTICIPATION_LABEL[project.participation];
}

/**
 * Bannière du projet, recadrée autour de son point focal. Décorative (`alt=""`,
 * masquée aux lecteurs d'écran) : le lien de la carte porte déjà le titre du
 * projet. Ratio réservé par le parent (pas de décalage au chargement), fond
 * `bg-muted` le temps du chargement. Seule l'accroche peut passer dessus, au survol.
 */
function CardCover({
  banner,
  eager,
  onError,
  className,
}: {
  banner: ProjectBanner;
  /** `hero` : image probablement visible dès l'arrivée, chargée sans attendre. */
  eager: boolean;
  onError: () => void;
  className?: string;
}) {
  // Variable CSS dynamique uniquement (V2-2) ; construite hors JSX comme dans
  // `ProjectBanner` pour passer `check-tokens` après prettier.
  const focalStyle = {
    "--focal": `${banner.focal.x}% ${banner.focal.y}%`,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      className={cn("relative shrink-0 overflow-hidden bg-muted", className)}
    >
      <img
        src={banner.url}
        alt=""
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
        style={focalStyle}
        onError={onError}
        className="absolute inset-0 size-full object-cover object-[position:var(--focal)]"
      />
    </div>
  );
}

export interface ProjectCardProps {
  project: ProjectSummary;
  /**
   * `hero` : "Le projet du moment", une par page. `card` : grille (défaut).
   * `list` : ligne compacte (ex. "Nouveaux projets"). `top` : ligne classée,
   * requiert `rank`.
   */
  variant?: "card" | "hero" | "list" | "top";
  /** Position 1-indexée, affichée en grand chiffre pour `variant="top"`. */
  rank?: number;
  className?: string;
}

/**
 * Composant le plus important du produit (doc 11 C1) : porte le moment
 * "wow" (doc 01 §5). Un seul lien : la carte entiere (R-NAV5). Refonte :
 * pas de conteneur, l'image (ou l'accroche en citation) porte la carte, puis
 * porteur, compteurs, profils recherches et deux themes.
 */
export function ProjectCard({
  project,
  variant = "card",
  rank,
  className,
}: ProjectCardProps) {
  // Couleur choisie par le porteur, sinon teinte hachee depuis l'id du projet.
  const accent = accentAttributes(project.accent, getAccent(project.id));
  // Image en erreur : la carte retombe sur le rendu sans image. Mémorisée par
  // URL pour qu'un autre fichier (aperçu de l'éditeur) retente le chargement.
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const href = `/projets/${project.slug}`;
  const unmetNeeds = project.needs.filter((need) => !need.fulfilled);

  if (variant === "list") {
    return (
      <div
        {...accent}
        className={cn(
          "group relative isolate flex items-center gap-3 rounded-lg px-3 py-3 transition-[background-color,filter] duration-base -mx-3 hover:bg-muted/60 hover:brightness-95 dark:hover:brightness-110",
          className,
        )}
      >
        <Link
          to={href}
          aria-label={project.title}
          onMouseEnter={preloadFiche}
          onFocus={preloadFiche}
          className="absolute inset-0 z-10 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />

        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full bg-[var(--accent-base)]"
        />

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-body-md font-bold text-foreground">
            {project.title}
          </h3>
          <p className="line-clamp-1 text-body-sm text-muted-foreground">
            {project.tagline}
          </p>
        </div>

        <div className="hidden shrink-0 flex-wrap gap-1.5 md:flex">
          {project.tags.slice(0, 2).map((tagId) => {
            const tag = getTagById(tagId);
            return (
              <TagPill
                key={tagId}
                label={tag?.label ?? tagId}
                accent={tag?.accent}
                size="xs"
              />
            );
          })}
        </div>

        <span className="hidden shrink-0 text-body-sm text-muted-foreground sm:inline">
          {project.owner.displayName ?? project.owner.username}
        </span>

        <HighfiveCount count={project.highfiveCount} />
      </div>
    );
  }

  if (variant === "top") {
    return (
      <div
        {...accent}
        className={cn(
          "group relative isolate flex h-full flex-col gap-2 rounded-lg p-4 transition-[background-color,filter] duration-base -m-1 hover:bg-muted/60 hover:brightness-95 dark:hover:brightness-110",
          className,
        )}
      >
        <Link
          to={href}
          aria-label={project.title}
          onMouseEnter={preloadFiche}
          onFocus={preloadFiche}
          className="absolute inset-0 z-10 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />

        <div className="grid h-full grid-cols-[auto_1fr] grid-rows-[auto_1fr_auto] gap-x-3 gap-y-2">
          <span className="col-start-1 row-start-1 font-display text-display-lg leading-none text-muted-foreground/30 transition-colors duration-base group-hover:text-[var(--accent-base)]">
            {String(rank ?? 0).padStart(2, "0")}
          </span>
          <div className="col-start-2 row-start-1 min-w-0 pt-1">
            <h3 className="truncate text-heading-md font-bold text-foreground">
              {project.title}
            </h3>
            <p className="line-clamp-2 min-h-[3.1em] text-body-sm text-muted-foreground">
              {project.tagline}
            </p>
          </div>

          <div className="col-start-2 row-start-3 flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="shrink-0 text-body-sm text-muted-foreground">
                {project.owner.displayName ?? project.owner.username}
              </span>
              {project.tags.slice(0, 2).map((tagId) => {
                const tag = getTagById(tagId);
                return (
                  <TagPill
                    key={tagId}
                    label={tag?.label ?? tagId}
                    accent={tag?.accent}
                    size="xs"
                  />
                );
              })}
            </div>
            <HighfiveCount count={project.highfiveCount} />
          </div>
        </div>
      </div>
    );
  }

  const hero = variant === "hero";
  const cover =
    project.banner && project.banner.url !== failedCoverUrl
      ? project.banner
      : undefined;
  const owner = project.owner.displayName ?? project.owner.username;
  const tags = project.tags.map((tagId) => getTagById(tagId)?.label ?? tagId);
  const shownTags = hero ? tags : tags.slice(0, 2);

  return (
    <article
      {...accent}
      className={cn("group relative isolate flex min-w-0 flex-col", className)}
    >
      <Link
        to={href}
        aria-label={project.title}
        onMouseEnter={preloadFiche}
        onFocus={preloadFiche}
        className="absolute inset-0 z-10 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />

      {cover ? (
        <div className="relative aspect-16/10 overflow-hidden rounded-md bg-muted">
          <CardCover
            banner={cover}
            eager={hero}
            onError={() => setFailedCoverUrl(cover.url)}
            className="absolute inset-0 transition-transform duration-slow ease-standard group-hover:scale-103"
          />
          {/* Accroche révélée au survol : l'image reste muette au repos. */}
          <p
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 translate-y-1.5 bg-gradient-to-t from-black/75 to-transparent px-3.5 pt-12 pb-3 text-body-sm text-white opacity-0 transition-[opacity,transform] duration-base group-hover:translate-y-0 group-hover:opacity-100"
          >
            {project.tagline}
          </p>
        </div>
      ) : (
        <div className="flex aspect-16/10 items-end rounded-md bg-muted p-5">
          <q
            className={cn(
              "font-medium text-foreground",
              hero ? "text-heading-lg" : "text-heading-md line-clamp-4",
            )}
          >
            {project.tagline}
          </q>
        </div>
      )}

      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-0.5 pt-3">
        <Avatar
          name={owner}
          src={project.owner.avatar}
          size="md"
          className="row-span-3"
        />
        <h3
          className={cn(
            "font-semibold text-foreground underline decoration-transparent decoration-1 underline-offset-3 transition-colors group-hover:decoration-current",
            hero ? "text-heading-md" : "text-body-lg leading-snug",
          )}
        >
          {project.title}
        </h3>
        <p className="text-body-sm text-muted-foreground">
          {owner} · {participationLabel(project).toLowerCase()}
        </p>
        <p className="text-body-sm text-muted-foreground">
          {project.membersCount}{" "}
          {project.membersCount > 1 ? "membres" : "membre"} ·{" "}
          {project.highfiveCount} highfive
          {project.highfiveCount > 1 ? "s" : ""}
        </p>

        {hero && cover && (
          <p className="col-start-2 mt-1.5 text-body-md text-muted-foreground">
            {project.tagline}
          </p>
        )}

        {unmetNeeds.length > 0 && (
          <p className="col-start-2 mt-1.5 text-body-sm text-muted-foreground">
            On recherche{" "}
            {unmetNeeds.slice(0, hero ? 3 : 2).map((need, index, list) => (
              <span key={need.label}>
                <span className="font-medium text-foreground">
                  {need.label}
                </span>
                {index < list.length - 1 ? ", " : ""}
              </span>
            ))}
            {unmetNeeds.length > (hero ? 3 : 2) &&
              ` +${unmetNeeds.length - (hero ? 3 : 2)}`}
          </p>
        )}

        {tags.length > 0 && (
          <div className="col-start-2 mt-2 flex flex-wrap gap-1">
            {shownTags.map((label) => (
              <TagPill key={label} label={label} size="xs" />
            ))}
            {tags.length > shownTags.length && (
              <TagPill label={`+${tags.length - shownTags.length}`} size="xs" />
            )}
          </div>
        )}
      </div>
    </article>
  );
}
