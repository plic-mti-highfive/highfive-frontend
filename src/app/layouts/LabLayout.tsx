import { ArrowLeft, Lock, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { LayoutGrid, StickyNote } from "lucide-react";

import { Button, EmptyState, ErrorState, Spinner } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { SiteHeader } from "./SiteHeader";
import { useProject } from "@/api/queries/projects";
import { useMembers } from "@/api/queries/memberships";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { InviteMemberDialog } from "../../features/lab/components/InviteMemberDialog";
import { hasAtLeastRole } from "../../features/lab/lib/roles";
import type { LabContext } from "../../features/lab/lib/context";

/**
 * Coquille atelier (doc 06 §4, V2 item 3) : hauteur d'écran fixe, aucun
 * défilement de page — seul l'espace de travail (Outlet) défile selon ses
 * propres règles. Refonte : en-tête du site commun, puis barre de travail
 * 56px — retour nommé vers la fiche (R-NAV2), Mur / Étapes en segments au
 * centre, Inviter (porteur/co-porteur) à droite.
 *
 * Accès : sans appartenance -> état permission (l'atelier est un espace
 * d'équipe, doc 06 §4) ; observateur -> lecture seule (R-W1) ; projet
 * `done` -> lecture seule (R-PR4). Ces deux derniers cas sont transmis aux
 * onglets via `<Outlet context>` (voir `features/lab/lib/context.ts`)
 * plutôt que recalculés par chaque page.
 *
 * Pas d'avatars de présence ici : ils supposeraient l'awareness Yjs du Mur,
 * qui n'existe qu'une fois l'éditeur monté (et qu'aucune configuration
 * WebSocket n'active dans ce lot, voir WallPage) — les afficher à partir de
 * la liste des membres du projet ferait passer une appartenance pour une
 * présence en ligne, ce que la mission interdit explicitement.
 */
export function LabLayout() {
  const { slug = "" } = useParams<{ slug: string }>();
  const {
    data: project,
    isLoading: isProjectLoading,
    isError: isProjectError,
    refetch: refetchProject,
  } = useProject(slug);
  const {
    data: members,
    isLoading: isMembersLoading,
    isError: isMembersError,
    refetch: refetchMembers,
  } = useMembers(slug);
  const { user: currentUser } = useCurrentUser();
  const [inviteOpen, setInviteOpen] = useState(false);

  const isLoading = isProjectLoading || isMembersLoading;
  const isError = isProjectError || isMembersError;

  const myMembership = members?.find((m) => m.userId === currentUser?.id);
  const isMember = Boolean(myMembership);
  const canInvite = hasAtLeastRole(myMembership?.role, "co_owner");
  const readOnly =
    myMembership?.role === "observer" || project?.state === "done";

  const segmentCls = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex h-8 items-center gap-1.5 rounded-md px-3 text-body-md font-medium outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-ring/50",
      isActive
        ? "bg-card text-foreground shadow-rest"
        : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="flex h-screen flex-col bg-background">
      <SiteHeader />
      <div className="grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 border-y border-border px-8">
        <Link
          to={`/projets/${slug}`}
          className="flex min-w-0 items-center gap-2 text-body-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={18} className="shrink-0" />
          {isProjectLoading ? (
            <Spinner size="sm" />
          ) : (
            <span className="truncate">
              <span className="font-semibold text-foreground">
                {project?.title ?? "Projet"}
              </span>{" "}
              · Le Lab
            </span>
          )}
        </Link>

        {isMember ? (
          <nav
            className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5"
            aria-label="Le Lab"
          >
            <NavLink to="mur" className={segmentCls}>
              <StickyNote size={16} aria-hidden />
              Mur
            </NavLink>
            <NavLink to="etapes" className={segmentCls}>
              <LayoutGrid size={16} aria-hidden />
              Étapes
            </NavLink>
          </nav>
        ) : (
          <span />
        )}

        <div className="flex justify-end">
          {canInvite && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => setInviteOpen(true)}
            >
              <UserPlus size={14} />
              Inviter
            </Button>
          )}
        </div>
      </div>

      <main className="min-h-0 flex-1">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : isError || !project || !members ? (
          <div className="flex h-full items-center justify-center">
            <ErrorState
              message="Impossible de charger cet atelier pour le moment."
              onRetry={() => {
                refetchProject();
                refetchMembers();
              }}
            />
          </div>
        ) : !isMember ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={Lock}
              title="L'atelier est réservé à l'équipe"
              description="Le Mur et les Étapes ne sont visibles que par les membres de ce projet. Rejoins l'équipe depuis la fiche du projet pour y accéder."
              action={
                <Button render={<Link to={`/projets/${slug}`} />}>
                  Voir la fiche du projet
                </Button>
              }
            />
          </div>
        ) : (
          <Outlet
            context={
              {
                slug,
                project,
                myRole: myMembership!.role,
                readOnly,
                members,
              } satisfies LabContext
            }
          />
        )}
      </main>

      <InviteMemberDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        slug={slug}
      />
    </div>
  );
}
