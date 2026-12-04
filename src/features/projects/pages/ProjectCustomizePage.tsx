import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Lock,
  Palette,
  Image as ImageIcon,
  LayoutList,
  Pencil,
} from "lucide-react";

import {
  Button,
  EmptyState,
  ErrorState,
  Section,
  Spinner,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  sideTabClass,
} from "@shared/ui";
import { cn } from "@shared/lib/cn";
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
import type { Project, ProjectCustomization } from "@/domain";
import { BannerEditor } from "../components/customize/BannerEditor";
import { CustomizePreview } from "../components/customize/CustomizePreview";
import { GalleryEditor } from "../components/customize/GalleryEditor";
import { InfoEditor } from "../components/customize/InfoEditor";
import { SectionsEditor } from "../components/customize/SectionsEditor";
import { ThemeEditor } from "../components/customize/ThemeEditor";
import type { UploadImage } from "../components/customize/types";
import { getMembershipRole, getProjectCapabilities } from "../lib/capabilities";
import { getDraftIssues, isDraftDirty, toDraft } from "../lib/customization";
import { compressImage } from "../lib/imageCompression";
import {
  applyInfoDraft,
  getInfoIssues,
  isInfoDirty,
  toInfoDraft,
  toUpdateInput,
} from "../lib/projectInfo";
import { useUnsavedChangesGuard } from "../lib/useUnsavedChangesGuard";

type EditorTab = "infos" | "images" | "sections" | "colors";

const EDITOR_TABS: {
  value: EditorTab;
  label: string;
  icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
}[] = [
  { value: "infos", label: "Infos", icon: Pencil },
  { value: "images", label: "Images", icon: ImageIcon },
  { value: "sections", label: "Sections", icon: LayoutList },
  { value: "colors", label: "Couleurs", icon: Palette },
];

type PreviewMode = "carte" | "fiche";

const PREVIEW_MODES: { value: PreviewMode; label: string }[] = [
  { value: "carte", label: "Carte" },
  { value: "fiche", label: "Fiche" },
];

/** Bascule Carte / Fiche : segment actif sur fond carte, dans un rail `bg-muted`. */
function previewModeCls(active: boolean) {
  return cn(
    "rounded-md px-3 py-1.5 text-body-md font-medium transition-colors duration-fast outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring/50",
    active
      ? "bg-card text-foreground shadow-rest"
      : "text-muted-foreground hover:text-foreground",
  );
}

/**
 * Editeur de la fiche (`/projets/:slug/modifier`) : un seul point d'entree
 * pour les infos (titre, accroche, description, themes, besoins ; porteur et
 * co-porteurs) et la personnalisation (images, sections, couleurs ; porteur
 * seul), en navigation laterale (Infos, Images, Sections, Couleurs). En-tete
 * avec retour nomme vers la fiche, puis navigation, formulaire et apercu live
 * (bascule Carte / Fiche ; la fiche prend la place du formulaire) ; onglets
 * Edition / Apercu sous `lg`. Un seul bouton Enregistrer, garde
 * « changements non sauvegardes » (voir `useUnsavedChangesGuard`).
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
}: {
  project: Project;
  members: TeamMember[];
  /** Porteur seul : sans ce droit, seul l'onglet Infos est proposé. */
  canCustomize: boolean;
}) {
  const navigate = useNavigate();
  const ficheUrl = `/projets/${project.slug}`;
  const saved = project.customization;

  const [draft, setDraft] = useState<ProjectCustomization>(() =>
    toDraft(saved),
  );
  const [info, setInfo] = useState(() => toInfoDraft(project));
  const [tab, setTab] = useState<EditorTab>("infos");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("carte");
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

  // Apercu live : la fiche telle qu'elle serait avec les infos du brouillon.
  const previewProject = useMemo(
    () => applyInfoDraft(project, info),
    [project, info],
  );
  const ficheWide = previewMode === "fiche";
  const tabs = canCustomize
    ? EDITOR_TABS
    : EDITOR_TABS.filter((item) => item.value === "infos");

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
      setView("edit");
      if (infoIssues.length > 0) {
        setTab("infos");
        setFocusTarget({ inputId: infoIssues[0].inputId });
      } else {
        setTab("images");
        setFocusTarget({ inputId: issues.items[0].inputId });
      }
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

  // Apres un enregistrement refuse : va au premier champ a corriger (une fois
  // l'onglet Edition affiche, d'ou l'effet plutot qu'un appel direct).
  useEffect(() => {
    if (!focusTarget) return;
    const field = document.getElementById(focusTarget.inputId);
    field?.scrollIntoView?.({ block: "center" });
    field?.focus();
  }, [focusTarget]);

  function focusField(inputId: string, target: EditorTab) {
    setTab(target);
    setFocusTarget({ inputId });
  }

  return (
    <div className="min-h-screen bg-background">
      {/* En-tete du site rendu par `WorkspaceShell` (routeur). Barre de travail (et onglets sous `lg`) collantes sous l'en-tete du site. */}
      <div className="sticky top-18 z-sticky bg-background">
        <header className="flex h-14 shrink-0 items-center gap-3 border-y border-border px-8">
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
            <Button variant="ghost" onClick={requestLeave}>
              Annuler
            </Button>
            <Button variant="brand" disabled={isSaving} onClick={handleSave}>
              {isSaving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </header>

        <Tabs
          value={view}
          onValueChange={(next) => setView(next as "edit" | "preview")}
          className="shrink-0 gap-0 border-b border-border px-4 lg:hidden"
        >
          <TabsList aria-label="Affichage de l'éditeur">
            <TabsTab value="edit">Édition</TabsTab>
            <TabsTab value="preview">Aperçu</TabsTab>
          </TabsList>
        </Tabs>
      </div>

      <main>
        <Tabs
          value={tab}
          onValueChange={(next) => setTab(next as EditorTab)}
          orientation="vertical"
          className={cn(
            "mx-auto grid max-w-content grid-cols-1 gap-x-12 gap-y-6 px-4 pt-6 pb-16 sm:px-8 lg:items-start lg:pt-10",
            ficheWide
              ? "lg:grid-cols-[12rem_minmax(0,1fr)]"
              : "lg:grid-cols-[12rem_minmax(0,1fr)_22rem]",
          )}
        >
          <div
            className={cn(
              "lg:sticky lg:top-36 lg:block",
              view === "edit" ? "block" : "hidden",
            )}
          >
            {tabs.length > 1 && (
              <TabsList
                aria-label="Parties de la fiche"
                className="flex w-full flex-row items-stretch gap-1 overflow-x-auto lg:flex-col lg:gap-0.5"
              >
                {tabs.map(({ value, label, icon: Icon }) => (
                  <TabsTab
                    key={value}
                    value={value}
                    className={cn(sideTabClass, "w-auto lg:w-full")}
                  >
                    <Icon size={16} aria-hidden />
                    {label}
                  </TabsTab>
                ))}
              </TabsList>
            )}
          </div>

          <div
            className={cn(
              "min-w-0 flex-col gap-8",
              view === "edit" ? "flex" : "hidden",
              ficheWide ? "lg:hidden" : "lg:flex",
            )}
          >
            {saveError && (
              <p role="alert" className="text-body-sm text-danger-fg">
                {saveError instanceof ApiError
                  ? saveError.message
                  : "L'enregistrement a échoué. Réessaie dans un instant."}
              </p>
            )}
            {submitted && infoIssues.length > 0 && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-lg border border-danger-border bg-danger-bg p-3 text-body-sm text-danger-fg"
              >
                <p>Impossible d'enregistrer : complète les infos du projet.</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {infoIssues.map((item) => (
                    <li key={item.inputId}>
                      <button
                        type="button"
                        onClick={() => focusField(item.inputId, "infos")}
                        className="font-medium underline underline-offset-2"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {submitted && canCustomize && issues.count > 0 && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-lg border border-danger-border bg-danger-bg p-3 text-body-sm text-danger-fg"
              >
                <p>
                  Impossible d'enregistrer : il manque un texte alternatif.
                  Décris chaque image pour continuer.
                </p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {issues.items.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => focusField(item.inputId, "images")}
                        className="font-medium underline underline-offset-2"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <TabsPanel value="infos">
              <InfoEditor
                value={info}
                onChange={setInfo}
                showIssues={submitted}
              />
            </TabsPanel>
            {canCustomize && (
              <>
                <TabsPanel value="images" className="flex flex-col gap-10">
                  <Section title="Bannière" titleSize="lg">
                    <BannerEditor
                      banner={draft.banner}
                      error={submitted ? issues.banner : undefined}
                      onChange={(banner) => setDraft((d) => ({ ...d, banner }))}
                      onUpload={uploadImage}
                      onDiscardImage={discardImage}
                    />
                  </Section>
                  <Section
                    title="Galerie"
                    titleSize="lg"
                    className="border-t border-border pt-10"
                  >
                    <GalleryEditor
                      gallery={draft.gallery}
                      issues={submitted ? issues.gallery : {}}
                      onChange={(gallery) =>
                        setDraft((d) => ({ ...d, gallery }))
                      }
                      onUpload={uploadImage}
                      onDiscardImage={discardImage}
                    />
                  </Section>
                </TabsPanel>
                <TabsPanel value="sections">
                  <Section title="Sections de l'Aperçu" titleSize="lg">
                    <SectionsEditor
                      sections={draft.sections}
                      onChange={(sections) =>
                        setDraft((d) => ({ ...d, sections }))
                      }
                    />
                  </Section>
                </TabsPanel>
                <TabsPanel value="colors">
                  <Section title="Couleurs de la fiche" titleSize="lg">
                    <ThemeEditor
                      value={draft.theme}
                      onChange={(theme) => setDraft((d) => ({ ...d, theme }))}
                    />
                  </Section>
                </TabsPanel>
              </>
            )}
          </div>

          <div
            className={cn(
              "min-w-0 lg:block",
              view === "preview" ? "block" : "hidden",
            )}
          >
            {/* Colle sous l'en-tete et defile a l'interieur sans etre coupe par le
                bas de la fenetre ; aucun cadre : l'apercu se suffit. */}
            <div className="lg:sticky lg:top-36 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto">
              <div
                role="group"
                aria-label="Aperçu à afficher"
                className="mb-4 inline-flex gap-1 rounded-lg bg-muted p-1"
              >
                {PREVIEW_MODES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={previewMode === value}
                    onClick={() => setPreviewMode(value)}
                    className={previewModeCls(previewMode === value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <CustomizePreview
                project={previewProject}
                members={members}
                draft={draft}
                show={previewMode}
              />
              <p className="mt-4 text-body-sm text-muted-foreground">
                L'aperçu suit tes modifications. Rien n'est publié avant «
                Enregistrer ».
              </p>
            </div>
          </div>
        </Tabs>
      </main>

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
