import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Share2 } from "lucide-react";

import {
  Avatar,
  Button,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuPopup,
  DropdownMenuPortal,
  DropdownMenuPositioner,
  DropdownMenuTrigger,
  IconButton,
  TagPill,
} from "@shared/ui";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { ShareProjectDialog } from "@features/messages/components/ShareProjectDialog";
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
  const [sendOpen, setSendOpen] = useState(false);
  const { user } = useCurrentUser();
  // R-P1 : un compte suspendu perd toute capacite d'ecriture.
  const canSend = user && user.accountStatus !== "suspended";

  async function handleCopy() {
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

      <h1 className="mt-4 text-heading-lg text-foreground">{project.title}</h1>

      <p className="mt-2 text-body-lg text-foreground">{project.tagline}</p>

      {project.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tags.map((tag) => (
            <TagPill key={tag} label={getTagById(tag)?.label ?? tag} />
          ))}
        </div>
      )}

      <p className="mt-4 flex items-center gap-2 text-body-md text-muted-foreground">
        <span aria-hidden className="size-2 rounded-full bg-foreground" />
        <span className="font-medium text-foreground">
          {STATE_LABEL[project.state]}
        </span>
        · {PARTICIPATION_LABEL[project.participation].toLowerCase()}
      </p>

      <div className="mt-6 flex flex-col gap-2">
        <JoinAction
          slug={project.slug}
          projectTitle={project.title}
          participation={project.participation}
          isAuthenticated={isAuthenticated}
          isMember={isMember}
          className="h-12 w-full text-body-lg"
        />
        {canEdit && (
          <Button
            variant="outline"
            size="lg"
            className="w-full"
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
        <div className="flex gap-2">
          <HighfiveButton
            slug={project.slug}
            ownerId={project.ownerId}
            given={highfiveGiven}
            count={project.highfiveCount}
            className="h-10 flex-1"
          />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <IconButton
                  aria-label="Partager"
                  size="lg"
                  className="shrink-0 border border-input bg-card"
                />
              }
            >
              <Share2 size={16} />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuPositioner>
                <DropdownMenuPopup>
                  <DropdownMenuItem onClick={handleCopy}>
                    Copier le lien
                  </DropdownMenuItem>
                  {canSend && (
                    <DropdownMenuItem onClick={() => setSendOpen(true)}>
                      Envoyer à quelqu'un
                    </DropdownMenuItem>
                  )}
                </DropdownMenuPopup>
              </DropdownMenuPositioner>
            </DropdownMenuPortal>
          </DropdownMenu>
          {canSend && (
            <ShareProjectDialog
              open={sendOpen}
              onOpenChange={setSendOpen}
              projectId={project.id}
              currentUserId={user.id}
            />
          )}
        </div>
        {copied && (
          <span role="status" className="text-body-sm text-muted-foreground">
            Lien copié
          </span>
        )}
      </div>

      <p className="mt-6 border-t border-border pt-4 text-body-sm text-muted-foreground">
        Créé le{" "}
        <time
          dateTime={project.createdAt}
          title={formatExactDateTime(project.createdAt)}
        >
          {formatAbsoluteDate(project.createdAt)}
        </time>
        <br />
        Actif{" "}
        <time
          dateTime={project.lastActivityAt}
          title={formatExactDateTime(project.lastActivityAt)}
        >
          {formatRelativeDate(project.lastActivityAt)}
        </time>
      </p>
    </header>
  );
}
