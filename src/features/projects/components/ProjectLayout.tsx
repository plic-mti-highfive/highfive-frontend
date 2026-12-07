import { Outlet, useNavigate, useParams } from "react-router-dom";
import { Lock } from "lucide-react";

import { Button, ErrorState, Skeleton, TabLink } from "@shared/ui";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useProject } from "@/api/queries/projects";
import { useMembers } from "@/api/queries/memberships";
import { useProjectHighfivers } from "@/api/queries/highfives";
import { ApiError } from "@/api/client";
import { cn } from "@shared/lib/cn";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { getMembershipRole, getProjectCapabilities } from "../lib/capabilities";
import { projectThemeAttributes } from "@shared/lib/projectTheme";
import { useShellProjectTheme } from "@shared/contexts/ShellThemeContext";
import { ProjectFicheHeader } from "./ProjectFicheHeader";
import { DraftBanner } from "./DraftBanner";

export interface ProjectOutletContext {
  project: NonNullable<ReturnType<typeof useProject>["data"]>;
  members: NonNullable<ReturnType<typeof useMembers>["data"]>;
  capabilities: ReturnType<typeof getProjectCapabilities>;
}

function ProjectDetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <div className="flex gap-2">
        <Skeleton className="h-6 w-20 rounded-pill" />
        <Skeleton className="h-6 w-24 rounded-pill" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-9 w-32" />
      </div>
      <Skeleton className="h-9 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

/**
 * Coquille de la fiche projet (mission item 1) : recupere le projet une
 * seule fois pour les trois onglets-routes (Apercu/Annonces/Equipe, R-R3),
 * affiche l'en-tete commun et les cinq etats (chargement/vide n.a./erreur/
 * permission/succes, doc 16). Les pages enfants recoivent le contexte via
 * `useOutletContext<ProjectOutletContext>()`.
 */
export function ProjectLayout() {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useCurrentUser();

  const projectQuery = useProject(slug);
  const membersQuery = useMembers(slug);
  const highfiversQuery = useProjectHighfivers(slug);

  useDocumentTitle(projectQuery.data?.title);
  useShellProjectTheme(projectQuery.data?.customization?.theme);

  if (projectQuery.isLoading || membersQuery.isLoading) {
    return (
      <div className="mx-auto max-w-content px-8 py-10">
        <ProjectDetailSkeleton />
      </div>
    );
  }

  const error = projectQuery.error;
  if (error instanceof ApiError && error.status === 403) {
    return (
      <div className="mx-auto max-w-content px-6 py-20">
        <ErrorState message="Ce projet est privé. Il faut une invitation pour le voir." />
        <div className="mt-2 flex justify-center">
          <Button variant="outline" onClick={() => navigate("/")}>
            Retour à Découvrir
          </Button>
        </div>
      </div>
    );
  }
  if (
    (error instanceof ApiError && error.status === 404) ||
    !projectQuery.data
  ) {
    return (
      <div className="mx-auto max-w-content px-6 py-20">
        <ErrorState message="Cette page n'existe pas. Le lien est peut-être ancien, ou le projet a été supprimé." />
        <div className="mt-2 flex justify-center gap-2">
          <Button variant="outline" onClick={() => navigate("/")}>
            Retour à Découvrir
          </Button>
          <Button variant="outline" onClick={() => navigate("/recherche")}>
            Rechercher
          </Button>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="mx-auto max-w-content px-6 py-20">
        <ErrorState
          message="Le projet n'a pas pu être chargé."
          onRetry={() => projectQuery.refetch()}
        />
      </div>
    );
  }

  const project = projectQuery.data;
  const members = membersQuery.data ?? [];
  const owner = members.find((member) => member.role === "owner")?.user;
  const role = getMembershipRole(members, user?.id);
  const capabilities = getProjectCapabilities(role, isAuthenticated);
  const highfiveGiven = Boolean(
    user && highfiversQuery.data?.items.some((person) => person.id === user.id),
  );

  // Theme choisi par le porteur : la fiche entiere (fond plein cadre, blocs,
  // texte, liens, boutons) prend sa palette via `data-project-theme` ; les
  // variables `--accent-*` en descendent. Sans theme, aucun attribut ni fond :
  // la fiche reste identique a celle d'origine.
  const theme = project.customization?.theme;
  const themed = theme !== undefined;
  // `border-[var(--accent-base)]` n'est valide que sous un theme : on ne le
  // passe qu'avec un theme, sinon l'onglet garde `border-foreground`.
  // Onglets a 18 px, comme ceux de l'accueil.
  const tabClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "text-heading-md font-semibold",
      themed && isActive && "border-[var(--accent-base)]",
    );

  return (
    <div
      {...projectThemeAttributes(theme)}
      // Le fond du thème descend derrière la barre d'onglets mobile.
      className={cn(themed && "max-sm:-mb-14 max-sm:pb-14")}
    >
      <div className="mx-auto max-w-content px-8 pt-10">
        <ProjectFicheHeader
          project={project}
          owner={owner}
          isAuthenticated={isAuthenticated}
          isMember={capabilities.isMember}
          canEdit={capabilities.canEdit}
          highfiveGiven={highfiveGiven}
        >
          {project.state === "draft" && (
            <DraftBanner slug={slug} canPublish={capabilities.canPublish} />
          )}
          {project.state === "done" && (
            <div className="rounded-lg bg-info-bg px-4 py-3 text-body-sm text-info-fg">
              Ce projet est terminé. Le Lab est en lecture seule, les
              commentaires restent ouverts.
            </div>
          )}
          {project.state === "archived" && (
            <div className="rounded-lg bg-muted px-4 py-3 text-body-sm text-muted-foreground">
              <Lock size={14} className="mr-1.5 inline align-text-bottom" />
              Ce projet est archivé.
            </div>
          )}

          <nav
            className="border-b border-border"
            aria-label="Sections du projet"
          >
            <div className="flex gap-7">
              <TabLink to={`/projets/${slug}`} end className={tabClass}>
                Aperçu
              </TabLink>
              <TabLink to={`/projets/${slug}/annonces`} className={tabClass}>
                Annonces
              </TabLink>
              <TabLink to={`/projets/${slug}/equipe`} className={tabClass}>
                <span className="flex items-center gap-1.5">
                  Équipe
                  <span className="text-body-md font-normal text-muted-foreground">
                    {members.length}
                  </span>
                </span>
              </TabLink>
            </div>
          </nav>

          <Outlet
            context={
              { project, members, capabilities } satisfies ProjectOutletContext
            }
          />
        </ProjectFicheHeader>
      </div>
    </div>
  );
}
