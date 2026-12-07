import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";

import { Button, EmptyState, ErrorState, Spinner } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { projectThemeAttributes } from "@shared/lib/projectTheme";
import {
  matchPreset,
  PROJECT_THEME_PRESETS,
} from "@shared/lib/projectThemePresets";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { ConfirmActionDialog } from "@features/admin/components/ConfirmActionDialog";
import { ApiError } from "@/api/client";
import type { TeamMember } from "@/api/memberships";
import { useMembers } from "@/api/queries/memberships";
import { useProject, useUpdateProject } from "@/api/queries/projects";
import {
  useDeleteCustomizationImage,
  useUpdateCustomization,
  useUploadCustomizationImage,
} from "@/api/queries/customization";
import type { Project, ProjectCustomization, ProjectTheme } from "@/domain";
import { ProjectBanner } from "../components/ProjectBanner";
import { BannerEditor } from "../components/customize/BannerEditor";
import { DeleteProjectSection } from "../components/DeleteProjectSection";
import { ProjectClosingSection } from "../components/ProjectClosingSection";
import { EditableOverview } from "../components/customize/EditableOverview";
import { FicheIdentityEditor } from "../components/customize/FicheIdentityEditor";
import { ThemeEditor } from "../components/customize/ThemeEditor";
import type { UploadImage } from "../components/customize/types";
import { getMembershipRole, getProjectCapabilities } from "../lib/capabilities";
import { getDraftIssues, isDraftDirty, toDraft } from "../lib/customization";
import { compressImage } from "../lib/imageCompression";
import {
  getInfoIssues,
  isInfoDirty,
  toInfoDraft,
  toUpdateInput,
} from "../lib/projectInfo";
import { useUnsavedChangesGuard } from "../lib/useUnsavedChangesGuard";

/**
 * Editeur de la fiche (`/projets/:slug/modifier`) : la fiche elle-meme,
 * modifiable en place. Titre, accroche et themes dans la colonne d'identite,
 * banniere, puis les sections de l'Apercu dans leur ordre, chacune avec son
 * contenu editable et, pour le porteur, ses reglages (monter, descendre,
 * masquer). Les couleurs se choisissent dans un panneau lateral : la fiche se
 * resserre a cote et prend chaque palette survolee a l'essai. Les infos sont
 * ouvertes au porteur et aux co-porteurs, la personnalisation (banniere,
 * galerie, sections, couleurs) au porteur seul. Un seul bouton Enregistrer,
 * garde « changements non sauvegardes » (voir `useUnsavedChangesGuard`).
 */
export function ProjectCustomizePage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { user, isAuthenticated, isLoading: isUserLoading } = useCurrentUser();
  const projectQuery = useProject(slug);
  const membersQuery = useMembers(slug);

  useDocumentTitle(
    projectQuery.data ? `Modifier ${projectQuery.data.title}` : undefined,
  );

  if (projectQuery.isLoading || membersQuery.isLoading || isUserLoading) {
    return (
      <Shell>
        <div className="flex h-full items-center justify-center">
          <Spinner size="lg" />
        </div>
      </Shell>
    );
  }

  const error = projectQuery.error;
  if (
    error instanceof ApiError &&
    (error.status === 404 || error.status === 403)
  ) {
    return (
      <Shell>
        <div className="flex h-full items-center justify-center">
          <EmptyState
            icon={Lock}
            title={
              error.status === 404
                ? "Ce projet n'existe pas."
                : "Ce projet est privé."
            }
            action={
              <Button render={<Link to="/" />}>Retour à Découvrir</Button>
            }
          />
        </div>
      </Shell>
    );
  }
  if (projectQuery.isError || membersQuery.isError || !projectQuery.data) {
    return (
      <Shell>
        <div className="flex h-full items-center justify-center">
          <ErrorState
            message="Impossible de charger la personnalisation pour le moment."
            onRetry={() => {
              void projectQuery.refetch();
              void membersQuery.refetch();
            }}
          />
        </div>
      </Shell>
    );
  }

  const project = projectQuery.data;
  const members = membersQuery.data ?? [];
  const capabilities = getProjectCapabilities(
    getMembershipRole(members, user?.id),
    isAuthenticated,
  );

  if (!capabilities.canEdit) {
    return (
      <Shell>
        <div className="flex h-full items-center justify-center">
          <EmptyState
            icon={Lock}
            title="Seuls le porteur et les co-porteurs peuvent modifier la fiche"
            description="Les infos du projet sont modifiables par l'équipe porteuse, la personnalisation (images, sections, couleurs) par le porteur seul."
            action={
              <Button render={<Link to={`/projets/${slug}`} />}>
                Voir la fiche du projet
              </Button>
            }
          />
        </div>
      </Shell>
    );
  }

  return (
    <CustomizeEditor
      project={project}
      members={members}
      canCustomize={capabilities.canCustomize}
      canDelete={capabilities.canDelete}
      canComplete={capabilities.canCompleteOrReopen}
      canArchive={capabilities.canArchive}
    />
  );
}

/** Coquille a hauteur d'ecran des etats de chargement/erreur/permission. */
function Shell({ children }: { children: React.ReactNode }) {
  return <main className="h-screen bg-background">{children}</main>;
}

function CustomizeEditor({
  project,
  members,
  canCustomize,
  canDelete,
  canComplete,
  canArchive,
}: {
  project: Project;
  members: TeamMember[];
  /** Porteur seul : banniere, galerie, sections et couleurs. */
  canCustomize: boolean;
  canDelete: boolean;
  canComplete: boolean;
  canArchive: boolean;
}) {
  const navigate = useNavigate();
  const ficheUrl = `/projets/${project.slug}`;
  const saved = project.customization;
  const owner = members.find((member) => member.role === "owner")?.user;

  const [draft, setDraft] = useState<ProjectCustomization>(() =>
    toDraft(saved),
  );
  const [info, setInfo] = useState(() => toInfoDraft(project));
  const [colorsOpen, setColorsOpen] = useState(false);
  /** Palette survolee dans le panneau, essayee sur la fiche sans etre choisie. */
  const [trial, setTrial] = useState<{
    theme: ProjectTheme | undefined;
  } | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  /** Champ a focaliser apres un enregistrement refuse (objet neuf a chaque tentative). */
  const [focusTarget, setFocusTarget] = useState<{ inputId: string } | null>(
    null,
  );
  /** Images televersees pendant cette session d'edition (a nettoyer si abandonnees). */
  const uploadedIds = useRef(new Set<string>());

  const updateProject = useUpdateProject(project.slug);
  const updateCustomization = useUpdateCustomization(project.slug);
  const uploadImageMutation = useUploadCustomizationImage(project.slug);
  const deleteImageMutation = useDeleteCustomizationImage(project.slug);

  const infoDirty = isInfoDirty(info, project);
  const customizationDirty = canCustomize && isDraftDirty(draft, saved);
  const dirty = infoDirty || customizationDirty;
  const infoIssues = getInfoIssues(info);
  const issues = getDraftIssues(draft);
  useUnsavedChangesGuard(dirty);

  const shownTheme = trial ? trial.theme : draft.theme;
  const paletteName = useMemo(() => {
    if (!draft.theme) return "Par défaut";
    const preset = matchPreset(draft.theme);
    return (
      PROJECT_THEME_PRESETS.find((item) => item.id === preset)?.label ??
      "Personnalisée"
    );
  }, [draft.theme]);

  const uploadImage: UploadImage = async (file, maxWidth) => {
    const compressed = await compressImage(file, { maxWidth });
    const uploaded = await uploadImageMutation.mutateAsync(compressed);
    uploadedIds.current.add(uploaded.id);
    return uploaded;
  };

  /** Retire du serveur une image televersee ici et jamais enregistree (au mieux, sans bloquer). */
  function discardImage(imageId: string) {
    if (uploadedIds.current.delete(imageId)) {
      deleteImageMutation.mutate(imageId);
    }
  }

  function leave() {
    const referenced = new Set([
      ...(saved?.banner ? [saved.banner.id] : []),
      ...(saved?.gallery.map((item) => item.id) ?? []),
    ]);
    for (const imageId of uploadedIds.current) {
      if (!referenced.has(imageId)) deleteImageMutation.mutate(imageId);
    }
    navigate(ficheUrl);
  }

  function requestLeave() {
    if (dirty) setConfirmLeave(true);
    else navigate(ficheUrl);
  }

  function handleSave() {
    if (infoIssues.length > 0 || (canCustomize && issues.count > 0)) {
      setSubmitted(true);
      setFocusTarget({
        inputId:
          infoIssues.length > 0
            ? infoIssues[0].inputId
            : issues.items[0].inputId,
      });
      return;
    }
    const saveCustomization = () => {
      if (customizationDirty) {
        updateCustomization.mutate(draft, {
          onSuccess: () => navigate(ficheUrl),
        });
      } else {
        navigate(ficheUrl);
      }
    };
    if (infoDirty) {
      updateProject.mutate(toUpdateInput(info), {
        onSuccess: saveCustomization,
      });
    } else {
      saveCustomization();
    }
  }

  const isSaving = updateProject.isPending || updateCustomization.isPending;
  const saveError = updateProject.error ?? updateCustomization.error;

  // Apres un enregistrement refuse, ou un clic dans le resume : va au champ a corriger.
  useEffect(() => {
    if (!focusTarget) return;
    const field = document.getElementById(focusTarget.inputId);
    field?.scrollIntoView?.({ block: "center" });
    field?.focus();
  }, [focusTarget]);

  const swatch = (
    draft.theme
      ? {
          "--sw-bg": draft.theme.background,
          "--sw-panel": draft.theme.panel,
          "--sw-accent": draft.theme.accent,
        }
      : {}
  ) as CSSProperties;

  return (
    <div className="min-h-screen bg-background">
      {/* En-tete du site rendu par `WorkspaceShell` (routeur). Barre de travail collante sous l'en-tete du site. */}
      <header className="sticky top-18 z-sticky flex h-14 items-center gap-3 border-y border-border bg-background px-4 sm:px-8">
        <Link
          to={ficheUrl}
          onClick={(event) => {
            if (dirty) {
              event.preventDefault();
              setConfirmLeave(true);
            }
          }}
          className="flex min-w-0 items-center gap-2 text-body-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={18} className="shrink-0" />
          <span className="truncate">
            <span className="font-semibold text-foreground">
              {project.title}
            </span>{" "}
            · Modifier la fiche
          </span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {dirty && (
            <span
              role="status"
              className="hidden items-center gap-1.5 text-body-sm text-muted-foreground md:inline-flex"
            >
              <span aria-hidden className="size-2 rounded-full bg-brand" />
              Modifications non enregistrées
            </span>
          )}
          {canCustomize && (
            <button
              type="button"
              aria-expanded={colorsOpen}
              aria-controls="fiche-colors"
              onClick={() => setColorsOpen((open) => !open)}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-2 rounded-pill border border-input py-0 pr-4 pl-1.5 text-body-md font-semibold text-foreground transition-colors duration-fast outline-none hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring",
                colorsOpen &&
                  "border-foreground bg-foreground text-background hover:bg-foreground",
              )}
            >
              <span
                aria-hidden="true"
                style={swatch}
                className="flex h-7 w-11 overflow-hidden rounded-pill ring-1 ring-border ring-inset"
              >
                <span
                  className={cn(
                    "flex-1",
                    draft.theme ? "bg-[var(--sw-bg)]" : "bg-background",
                  )}
                />
                <span
                  className={cn(
                    "flex-1",
                    draft.theme ? "bg-[var(--sw-panel)]" : "bg-card",
                  )}
                />
                <span
                  className={cn(
                    "flex-1",
                    draft.theme ? "bg-[var(--sw-accent)]" : "bg-brand",
                  )}
                />
              </span>
              Couleurs
              <span className="hidden font-normal opacity-75 sm:inline">
                · {paletteName}
              </span>
            </button>
          )}
          <Button variant="ghost" onClick={requestLeave}>
            Annuler
          </Button>
          <Button variant="brand" disabled={isSaving} onClick={handleSave}>
            {isSaving ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </div>
      </header>

      <div
        className={cn(
          "grid grid-cols-1",
          colorsOpen && canCustomize && "lg:grid-cols-[minmax(0,1fr)_22rem]",
        )}
      >
        {colorsOpen && canCustomize && (
          <aside
            id="fiche-colors"
            aria-label="Couleurs de la fiche"
            className="flex flex-col gap-6 border-b border-border bg-card p-6 lg:sticky lg:top-32 lg:order-last lg:h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:border-b-0 lg:border-l"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-heading-md text-foreground">Couleurs</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setColorsOpen(false);
                  setTrial(null);
                }}
              >
                Fermer
              </Button>
            </div>
            <ThemeEditor
              value={draft.theme}
              onChange={(theme) => {
                setDraft((d) => ({ ...d, theme }));
                setTrial(null);
              }}
              onPreview={(theme) => setTrial(theme === null ? null : { theme })}
            />
          </aside>
        )}

        <main
          {...projectThemeAttributes(shownTheme)}
          data-testid="fiche"
          className="min-w-0 transition-colors duration-base"
        >
          <div className="mx-auto max-w-content px-4 pt-10 pb-16 sm:px-8">
            {(saveError ||
              (submitted && infoIssues.length > 0) ||
              (submitted && canCustomize && issues.count > 0)) && (
              <div className="mb-8 flex flex-col gap-3">
                {saveError && (
                  <p role="alert" className="text-body-sm text-danger-fg">
                    {saveError instanceof ApiError
                      ? saveError.message
                      : "L'enregistrement a échoué. Réessaie dans un instant."}
                  </p>
                )}
                {submitted && infoIssues.length > 0 && (
                  <IssueSummary
                    message="Impossible d'enregistrer : complète les infos du projet."
                    items={infoIssues.map((item) => ({
                      key: item.inputId,
                      label: item.label,
                      inputId: item.inputId,
                    }))}
                    onPick={(inputId) => setFocusTarget({ inputId })}
                  />
                )}
                {submitted && canCustomize && issues.count > 0 && (
                  <IssueSummary
                    message="Impossible d'enregistrer : il manque un texte alternatif. Décris chaque image pour continuer."
                    items={issues.items}
                    onPick={(inputId) => setFocusTarget({ inputId })}
                  />
                )}
              </div>
            )}

            <div className="@container">
              <div className="grid grid-cols-1 gap-10 @4xl:grid-cols-[19rem_minmax(0,1fr)] @4xl:gap-12">
                <aside className="@4xl:sticky @4xl:top-40 @4xl:self-start">
                  <FicheIdentityEditor
                    project={project}
                    owner={owner}
                    value={info}
                    onChange={setInfo}
                    issues={submitted ? infoIssues : []}
                  />
                </aside>
                <div className="flex min-w-0 flex-col gap-8">
                  {canCustomize ? (
                    <section aria-label="Bannière">
                      <BannerEditor
                        banner={draft.banner}
                        error={submitted ? issues.banner : undefined}
                        onChange={(banner) =>
                          setDraft((d) => ({ ...d, banner }))
                        }
                        onUpload={uploadImage}
                        onDiscardImage={discardImage}
                      />
                    </section>
                  ) : (
                    <ProjectBanner
                      banner={draft.banner}
                      projectTitle={project.title}
                    />
                  )}
                  <EditableOverview
                    project={project}
                    info={info}
                    onInfoChange={setInfo}
                    draft={draft}
                    onDraftChange={setDraft}
                    canCustomize={canCustomize}
                    galleryIssues={submitted ? issues.gallery : {}}
                    onUpload={uploadImage}
                    onDiscardImage={discardImage}
                  />
                </div>
              </div>
            </div>
            <ProjectClosingSection
              slug={project.slug}
              state={project.state}
              canComplete={canComplete}
              canArchive={canArchive}
              // Des modifications en cours : on reste, pour ne pas les perdre.
              onDone={() => !dirty && navigate(ficheUrl)}
            />
            {canDelete && (
              <DeleteProjectSection slug={project.slug} title={project.title} />
            )}
          </div>
        </main>
      </div>

      <ConfirmActionDialog
        open={confirmLeave}
        onOpenChange={setConfirmLeave}
        title="Quitter sans enregistrer ?"
        description="Tes modifications de la fiche seront perdues."
        confirmLabel="Quitter sans enregistrer"
        cancelLabel="Continuer à modifier"
        destructive
        onConfirm={leave}
      />
    </div>
  );
}

/** Resume des champs a corriger apres un enregistrement refuse : chaque nom mene au champ. */
function IssueSummary({
  message,
  items,
  onPick,
}: {
  message: string;
  items: { key: string; label: string; inputId: string }[];
  onPick: (inputId: string) => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-lg border border-danger-border bg-danger-bg p-3 text-body-sm text-danger-fg"
    >
      <p>{message}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map((item) => (
          <li key={item.key}>
            <button
              type="button"
              onClick={() => onPick(item.inputId)}
              className="font-medium underline underline-offset-2"
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
