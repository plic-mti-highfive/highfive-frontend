import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Share2 } from "lucide-react";

import { Avatar, Button, IconButton, TagPill } from "@shared/ui";
import { HighfiveButton } from "@shared/components/projects";
import {
  formatAbsoluteDate,
  formatExactDateTime,
  formatRelativeDate,
} from "@shared/lib/dates";
import { preloadCustomizeProject } from "@/app/preload";
import { getTagById, type Project, type UserSummary } from "@/domain";
import { PARTICIPATION_LABEL, STATE_LABEL } from "../lib/labels";
import { JoinAction } from "./JoinAction";

/**
 * Colonne d'identite de la fiche (refonte, d'apres « Fiche · Equipe ») :
 * porteur, grand titre, accroche, themes, etat et dates, puis l'action
 * principale en pleine largeur et la rangee highfive / modifier / partager.
 * Collee en haut pendant la lecture du contenu a droite.
 *
 * `Project` (GET /projects/:slug) ne porte que `ownerId` : le porteur vient
 * du `TeamMember` de role "owner", passe en prop par `ProjectLayout`.
 */
export function ProjectHeader({
  project,
  owner,
  isAuthenticated,
  isMember,
  canEdit,
  highfiveGiven,
}: {
  project: Project;
  owner?: UserSummary;
  isAuthenticated: boolean;
  isMember: boolean;
  /** Porteur ou co-porteur : affiche le lien vers l'editeur de la fiche. */
  canEdit: boolean;
  highfiveGiven: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Presse-papiers indisponible : l'action reste silencieuse.
    }
  }

  return (
    <header className="flex flex-col">
      {owner && (
        <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
          <Avatar
            name={owner.displayName ?? owner.username}
            src={owner.avatar}
            size="sm"
          />
          <span>
            <Link
              to={`/u/${owner.username}`}
              className="font-medium text-foreground hover:underline"
            >
              {owner.displayName ?? owner.username}
            </Link>{" "}
            · porteur
          </span>
        </p>
      )}

      <h1 className="mt-4 text-display-lg font-semibold tracking-tight text-foreground">
        {project.title}
      </h1>

      <p className="mt-3 text-body-lg text-muted-foreground">
        {project.tagline}
      </p>

      {project.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <TagPill key={tag} label={getTagById(tag)?.label ?? tag} />
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-1 text-body-sm text-muted-foreground">
        <p className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full bg-foreground" />
          <span className="font-medium text-foreground">
            {STATE_LABEL[project.state]}
          </span>
          · {PARTICIPATION_LABEL[project.participation].toLowerCase()}
        </p>
        <p>
          Créé le{" "}
          <time
            dateTime={project.createdAt}
            title={formatExactDateTime(project.createdAt)}
          >
            {formatAbsoluteDate(project.createdAt)}
          </time>{" "}
          · actif{" "}
          <time
            dateTime={project.lastActivityAt}
            title={formatExactDateTime(project.lastActivityAt)}
          >
            {formatRelativeDate(project.lastActivityAt)}
          </time>
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <JoinAction
          slug={project.slug}
          projectTitle={project.title}
          participation={project.participation}
          isAuthenticated={isAuthenticated}
          isMember={isMember}
          className="h-12 w-full text-body-lg"
        />
        <div className="flex gap-2">
          {canEdit && (
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              render={
                <Link
                  to={`/projets/${project.slug}/modifier`}
                  onMouseEnter={() => void preloadCustomizeProject()}
                  onFocus={() => void preloadCustomizeProject()}
                />
              }
            >
              <Pencil aria-hidden="true" />
              Modifier la fiche
            </Button>
          )}
          <HighfiveButton
            slug={project.slug}
            ownerId={project.ownerId}
            given={highfiveGiven}
            count={project.highfiveCount}
            className={canEdit ? "h-10" : "h-10 flex-1"}
          />
          <IconButton
            aria-label={copied ? "Lien copié" : "Partager"}
            onClick={handleShare}
            size="lg"
            className="border border-input bg-card"
          >
            <Share2 size={16} />
          </IconButton>
        </div>
        {copied && (
          <span role="status" className="text-body-sm text-muted-foreground">
            Lien copié
          </span>
        )}
      </div>
    </header>
  );
}
