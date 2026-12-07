import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PackageOpen, UserX } from "lucide-react";
import { ApiError } from "@/api/client";
import { useMyProjects } from "@/api/queries/projects";
import { useUser, useUserProjects } from "@/api/queries/users";
import { useAuth } from "@shared/contexts";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import type { ProjectSummary } from "@/domain";
import { Button, EmptyState, ErrorState, Skeleton } from "@shared/ui";
import { ProjectCard } from "@shared/components/projects";
import { EditProfileDialog } from "../components/EditProfileDialog";
import { ProfileHeader } from "../components/ProfileHeader";

const PROFILE_LAYOUT =
  "mx-auto grid max-w-content gap-12 px-4 pt-10 pb-16 sm:px-8 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start";
const PROJECT_GRID = "grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3";

function ProjectListSkeleton() {
  return (
    <div className={PROJECT_GRID}>
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="aspect-4/3 rounded-lg" />
      ))}
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className={PROFILE_LAYOUT}>
      <div className="flex flex-col gap-4">
        <Skeleton className="size-28 rounded-full" />
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-full rounded-full" />
      </div>
      <div className="flex flex-col gap-3.5">
        <Skeleton className="h-6 w-32" />
        <ProjectListSkeleton />
      </div>
    </div>
  );
}

/**
 * Une liste de projets du profil : titre, nombre, grille de cartes ou état
 * vide. Les deux listes s'affichent l'une sous l'autre, sans onglets.
 */
function ProjectSection({
  title,
  note,
  projects,
  isLoading,
  isError,
  onRetry,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  note?: string;
  projects: ProjectSummary[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  return (
    <section className="flex flex-col gap-3.5">
      <h2 className="flex items-baseline gap-2.5 text-heading-md font-semibold text-foreground">
        {title}
        {!isLoading && !isError && (
          <span className="text-body-md font-normal text-muted-foreground">
            {projects.length}
          </span>
        )}
      </h2>
      {note && <p className="text-body-sm text-muted-foreground">{note}</p>}
      {isLoading ? (
        <ProjectListSkeleton />
      ) : isError ? (
        <ErrorState
          message="Les projets n'ont pas pu être chargés."
          onRetry={onRetry}
        />
      ) : projects.length === 0 && emptyTitle ? (
        <EmptyState
          icon={PackageOpen}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <div className={PROJECT_GRID}>
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Brouillons et archives du porteur : absents des listes publiques (R-V4), ils
 * ne seraient sinon retrouvables que par leur adresse. Rendu sur son propre
 * profil seulement, et masqué quand il n'y a rien à retrouver.
 */
function HiddenProjectsSection({ userId }: { userId: string }) {
  const mine = useMyProjects();
  const hidden = (mine.data ?? []).filter(
    (project) =>
      project.owner.id === userId &&
      (project.state === "draft" || project.state === "archived"),
  );

  if (!mine.isError && hidden.length === 0) return null;

  return (
    <ProjectSection
      title="Brouillons et archives"
      note="Visibles par toi seul·e."
      projects={hidden}
      isLoading={false}
      isError={mine.isError}
      onRetry={() => void mine.refetch()}
    />
  );
}

/**
 * Profil public d'une personne (doc 12 E-04, `/u/:pseudo`). Route/param
 * "pseudo" — R-P3. Aucune bannière, aucun compteur d'abonnés (le graphe
 * social de la v1 est supprimé, doc 12 E-04 : "aucun compteur d'abonnés ni
 * d'abonnements" ; le domaine v2, doc 04 §2, ne modélise d'ailleurs aucun
 * suivi de personnes).
 */
export default function UserProfilePage() {
  const { pseudo } = useParams<{ pseudo: string }>();
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  const profile = useUser(pseudo ?? "");
  const projects = useUserProjects(pseudo ?? "");

  const displayName =
    profile.data?.displayName ?? profile.data?.username ?? pseudo ?? "";
  useDocumentTitle(profile.data ? displayName : undefined);

  const isOwnProfile = Boolean(
    isAuthenticated && currentUser?.username === pseudo,
  );

  if (profile.isLoading) {
    return <ProfileSkeleton />;
  }

  if (profile.isError || !profile.data) {
    const notFound =
      profile.error instanceof ApiError && profile.error.status === 404;

    if (notFound) {
      return (
        <main className="mx-auto max-w-content px-6 py-16">
          <EmptyState
            icon={UserX}
            title="Profil introuvable"
            description="Cette personne n'existe pas ou a supprimé son compte."
            action={
              <Button onClick={() => navigate("/")}>Retour à Découvrir</Button>
            }
          />
        </main>
      );
    }

    return (
      <main className="mx-auto max-w-content px-6 py-16">
        <ErrorState
          message="Ce profil n'a pas pu être chargé."
          onRetry={() => profile.refetch()}
        />
      </main>
    );
  }

  const user = profile.data;
  const created = projects.data?.created ?? [];
  const joined = projects.data?.collaborations ?? [];
  const privateCount = projects.data?.privateProjectsCount ?? 0;

  return (
    <main className="bg-background">
      <div className={PROFILE_LAYOUT}>
        <div className="lg:sticky lg:top-36">
          <ProfileHeader
            user={user}
            isOwnProfile={isOwnProfile}
            isSuspended={Boolean(
              isOwnProfile && currentUser?.accountStatus === "suspended",
            )}
            canMessage={
              isAuthenticated && currentUser?.accountStatus !== "suspended"
            }
            createdCount={created.length}
            joinedCount={joined.length}
            privateCount={privateCount}
            onEdit={() => setEditOpen(true)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-10">
          <ProjectSection
            title={isOwnProfile ? "Tes projets" : "Ses projets"}
            projects={created}
            isLoading={projects.isLoading}
            isError={projects.isError}
            onRetry={() => void projects.refetch()}
            emptyTitle="Aucun projet public"
            emptyDescription={
              isOwnProfile
                ? "Tu n'as pas encore de projet public."
                : `${displayName} n'a pas encore de projet public.`
            }
          />
          <ProjectSection
            title={isOwnProfile ? "Tu participes à" : "Participe à"}
            projects={joined}
            isLoading={projects.isLoading}
            isError={projects.isError}
            onRetry={() => void projects.refetch()}
            emptyTitle="Aucun projet rejoint"
            emptyDescription={
              isOwnProfile
                ? "Tu n'as pas encore rejoint de projet public."
                : `${displayName} n'a pas encore rejoint de projet public.`
            }
          />
          {isOwnProfile && <HiddenProjectsSection userId={user.id} />}
        </div>
      </div>

      {isOwnProfile && currentUser && (
        <EditProfileDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          user={currentUser}
        />
      )}
    </main>
  );
}
