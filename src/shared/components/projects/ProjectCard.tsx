import { useState, type CSSProperties } from "react";
import { Hand } from "lucide-react";
import { Link } from "react-router-dom";

import { Avatar, TagPill, cardVariants } from "@shared/ui";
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

/**
 * Projet sans bannière : un aplat dans l'accent du projet, à la place de
 * l'image. Rien n'est écrit dessus en propre : thèmes et textes sont posés
 * par la carte, au même endroit qu'avec une image.
 */
function CardPoster({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-slot="project-poster"
      className={cn("bg-[var(--accent-base)]", className)}
    />
  );
}

/** État annoncé sur la carte ; un projet actif n'en porte pas. */
const STATE_LABELS: Partial<Record<ProjectSummary["state"], string>> = {
  draft: "Brouillon",
  done: "Terminé",
  archived: "Archivé",
};

/** Thèmes du projet, en pastilles posées en haut à gauche de l'image. */
function MediaTags({ tags, status }: { tags: string[]; status?: string }) {
  if (tags.length === 0 && !status) return null;
  return (
    <ul className="absolute top-3 left-3 flex flex-wrap gap-1">
      {status && (
        <li className="rounded-full bg-card px-2 py-0.5 text-body-sm font-medium text-foreground">
          {status}
        </li>
      )}
      {tags.map((label) => (
        <li
          key={label}
          className="rounded-full bg-black/55 px-2 py-0.5 text-body-sm font-medium text-white backdrop-blur-sm"
        >
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Titre souligné au survol de la carte (toutes variantes à image). */
const TITLE_HOVER =
  "underline decoration-transparent decoration-1 underline-offset-3 transition-colors group-hover:decoration-current";
/** L'image ou l'aplat remplit la carte (immobile au survol). */
const MEDIA_FILL = "absolute inset-0";

export interface ProjectCardProps {
  project: ProjectSummary;
  /**
   * `hero` : "Le projet du moment", une par page. `card` : grille (défaut).
   * `tile` : tuile de mosaïque qui remplit sa cellule (image ou affiche,
   * titre posé dessus). `list` : ligne compacte (ex. "Nouveaux projets").
   * `top` : ligne classée, requiert `rank`.
   */
  variant?: "card" | "hero" | "tile" | "list" | "top";
  /** Position 1-indexée, affichée en grand chiffre pour `variant="top"`. */
  rank?: number;
  /** `variant="tile"` : grande tuile (titre et accroche plus grands). */
  featured?: boolean;
  className?: string;
}

/**
 * Composant le plus important du produit (doc 11 C1) : porte le moment
 * "wow" (doc 01 §5). Un seul lien : la carte entiere (R-NAV5). Refonte :
 * une seule forme partout (accueil, recherche, profil, 404, projets proches,
 * apercus) : l'image ou l'aplat de l'accent remplit la carte, deux themes en
 * pastilles en haut, titre, porteur et premier profil recherche en bas.
 */
export function ProjectCard({
  project,
  variant = "card",
  rank,
  featured = false,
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
  const shownTags = tags.slice(0, 2);

  const large = featured || hero;
  const firstNeed = unmetNeeds[0]?.label;
  // Une seule forme de carte : `tile` remplit sa cellule de grille, `card` et
  // `hero` tiennent leur propre ratio.
  const sizing =
    variant === "tile" ? "min-h-40" : hero ? "aspect-16/9" : "aspect-4/3";

  return (
    <article
      {...accent}
      className={cn(
        cardVariants({ variant: "media" }),
        "group min-w-0",
        sizing,
        className,
      )}
    >
      <Link
        to={href}
        aria-label={project.title}
        onMouseEnter={preloadFiche}
        onFocus={preloadFiche}
        className="absolute inset-0 z-10 rounded-lg outline-none"
      />
      {cover ? (
        <CardCover
          banner={cover}
          eager={large}
          onError={() => setFailedCoverUrl(cover.url)}
          className={MEDIA_FILL}
        />
      ) : (
        <CardPoster className={MEDIA_FILL} />
      )}
      <MediaTags tags={shownTags} status={STATE_LABELS[project.state]} />
      {/* Même bloc texte sur image et sur aplat : titre, porteur, besoin. */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-black/75 to-transparent px-4 pt-14 pb-4 text-white">
        <h3
          className={cn(
            "text-balance",
            TITLE_HOVER,
            large ? "text-heading-lg" : "text-heading-md",
          )}
        >
          {project.title}
        </h3>
        {large && (
          <p className="line-clamp-2 text-body-md opacity-85">
            {project.tagline}
          </p>
        )}
        <p className="mt-1 flex items-center gap-2 text-body-sm opacity-85">
          <Avatar name={owner} src={project.owner.avatar} size="sm" />
          <span className="truncate">
            {owner}
            {firstNeed && ` · cherche ${firstNeed.toLowerCase()}`}
          </span>
        </p>
      </div>
    </article>
  );
}
