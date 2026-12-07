import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import {
  Button,
  Input,
  Radio,
  RadioGroup,
  Textarea,
  cardVariants,
} from "@shared/ui";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { useCreateProject } from "@/api/queries/projects";
import { queryKeys } from "@/api/queries/keys";
import { transitionProject } from "@/api/projects";
import type { Participation, ProjectSummary, Visibility } from "@/domain";
import { useTags } from "@/api/queries/tags";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { cn } from "@shared/lib/cn";
import { ProjectCard } from "@shared/components/projects/ProjectCard";
import { TagPicker } from "../components/TagPicker";

type Access = "open" | "on_request" | "on_invite" | "private";
type Step = 0 | 1 | 2 | 3;
const LAST_STEP: Step = 3;

/**
 * Une question par écran, sans jauge ni phrase d'accompagnement : le nom du
 * champ, et pour le titre et l'accroche de vrais exemples de projets.
 */
const QUESTIONS: Record<Step, { title: string; example?: string }> = {
  0: {
    title: "Le nom du projet",
    example:
      "Comme « Verger conservatoire » ou « Chorale improvisée du mardi ».",
  },
  1: {
    title: "L'accroche",
    example:
      "Comme « Six bacs, vingt familles, et un composteur qui fonctionne enfin. »",
  },
  2: { title: "Les thèmes" },
  3: { title: "Qui peut venir" },
};

const ACCESS_OPTIONS: {
  value: Access;
  label: string;
  description: string;
}[] = [
  {
    value: "open",
    label: "Ouvert à tous",
    description: "On peut rejoindre sans te demander",
  },
  {
    value: "on_request",
    label: "Sur demande",
    description: "Tu acceptes ou non chaque personne",
  },
  {
    value: "on_invite",
    label: "Sur invitation",
    description: "Visible, mais on n'entre que si tu invites",
  },
  {
    value: "private",
    label: "Privé",
    description: "Personne ne le voit à part les invités",
  },
];

function accessToFields(access: Access): {
  visibility: Visibility;
  participation: Participation;
} {
  if (access === "private") {
    return { visibility: "private", participation: "on_invite" };
  }
  return { visibility: "public", participation: access };
}

export default function CreateProjectPage() {
  useDocumentTitle("Nouveau projet");
  const navigate = useNavigate();
  const { user } = useCurrentUser();

  const [step, setStep] = useState<Step>(0);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [access, setAccess] = useState<Access>("open");

  const titleId = useId();
  const taglineId = useId();
  const headingId = useId();
  const tagsQuery = useTags();
  const tagLabel = (id: string) =>
    tagsQuery.data?.find((tag) => tag.id === id)?.label ?? id;

  const queryClient = useQueryClient();
  const createProject = useCreateProject();
  const publishProject = useMutation({
    mutationFn: (slug: string) => transitionProject(slug, "publish"),
    onSuccess: (published) => {
      queryClient.setQueryData(
        queryKeys.projects.detail(published.slug),
        published,
      );
    },
  });

  const canGoNext =
    step === 0
      ? title.trim().length >= 3
      : step === 1
        ? tagline.trim().length > 0
        : step === 2
          ? tags.length >= 1
          : true;

  function goNext() {
    if (canGoNext && step < LAST_STEP) setStep((s) => (s + 1) as Step);
  }

  // Réponses déjà données, en pastilles : un clic ramène à la question.
  const answers = [
    title.trim(),
    tagline.trim(),
    tags.map(tagLabel).join(", "),
  ].slice(0, step);

  const canPublish =
    title.trim().length >= 3 && tagline.trim().length > 0 && tags.length > 0;

  function buildInput() {
    const { visibility, participation } = accessToFields(access);
    return {
      title: title.trim(),
      tagline: tagline.trim(),
      tags,
      visibility,
      participation,
    };
  }

  function handleSaveDraft() {
    if (title.trim().length < 3) return;
    createProject.mutate(buildInput(), {
      onSuccess: (project) => navigate(`/projets/${project.slug}`),
    });
  }

  function handlePublish() {
    if (!canPublish) return;
    createProject.mutate(buildInput(), {
      onSuccess: (project) => {
        publishProject.mutate(project.slug, {
          onSettled: () => navigate(`/projets/${project.slug}`),
        });
      },
    });
  }

  const isSubmitting = createProject.isPending || publishProject.isPending;

  const { visibility, participation } = accessToFields(access);
  const previewProject: ProjectSummary | null = user
    ? {
        id: "00000000-0000-0000-0000-000000000000",
        slug: "apercu",
        title: title.trim() || "Le nom de ton projet",
        tagline: tagline.trim() || "Ton accroche s'affichera ici.",
        tags,
        needs: [],
        visibility,
        participation,
        state: "active",
        highfiveCount: 0,
        membersCount: 1,
        teamPreview: [],
        owner: {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatar: user.avatar,
        },
      }
    : null;

  return (
    <div className="mx-auto flex max-w-2xl flex-col px-4 pt-12 pb-16 sm:px-8">
      {/* Repère de contexte : les questions seules ne disent pas qu'on crée un projet. */}
      <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1.5">
        <h1 className="text-body-md font-semibold text-muted-foreground">
          Nouveau projet
        </h1>
        <ol aria-label="Tes réponses" className="flex flex-wrap gap-1.5">
          {answers.map((answer, i) => (
            <li key={i} className="min-w-0">
              <button
                type="button"
                title="Modifier"
                onClick={() => setStep(i as Step)}
                className="h-8 max-w-60 cursor-pointer truncate rounded-full border border-border bg-card px-3 text-body-sm font-semibold text-foreground transition-colors duration-fast outline-none hover:border-input focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {answer}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <section aria-labelledby={headingId} className="mt-5">
        <h2 id={headingId} className="text-heading-lg text-foreground">
          {QUESTIONS[step].title}
        </h2>
        {QUESTIONS[step].example && (
          <p className="mt-1.5 text-body-md text-muted-foreground">
            {QUESTIONS[step].example}
          </p>
        )}

        <div className="mt-6">
          {step === 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={titleId} className="sr-only">
                Titre
              </label>
              <Input
                id={titleId}
                autoFocus
                value={title}
                maxLength={70}
                className="h-14 text-heading-md font-semibold"
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  // Sans cela, le saut de ligne atterrit dans l'accroche, qui
                  // prend le focus avant la fin de la frappe.
                  e.preventDefault();
                  goNext();
                }}
              />
              <span className="self-end text-body-sm text-muted-foreground tabular-nums">
                {title.length}/70
              </span>
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={taglineId} className="sr-only">
                Accroche
              </label>
              <Textarea
                id={taglineId}
                autoFocus
                value={tagline}
                maxLength={140}
                rows={3}
                className="min-h-24 text-body-lg"
                onChange={(e) => setTagline(e.target.value)}
              />
              <span className="self-end text-body-sm text-muted-foreground tabular-nums">
                {tagline.length}/140
              </span>
            </div>
          )}

          {step === 2 && (
            <TagPicker
              selected={tags}
              onChange={setTags}
              searchable
              variant="chips"
            />
          )}

          {step === 3 && (
            <RadioGroup
              value={access}
              onValueChange={(value) => setAccess(value as Access)}
              className="grid gap-2.5 sm:grid-cols-2"
            >
              {ACCESS_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    cardVariants(),
                    "flex cursor-pointer items-start gap-3 p-4 shadow-media transition-colors duration-fast has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                    access === option.value
                      ? "border-foreground ring-1 ring-foreground"
                      : "hover:border-input",
                  )}
                >
                  <Radio value={option.value} className="mt-0.5" />
                  <span>
                    <span className="block text-body-md font-semibold text-foreground">
                      {option.label}
                    </span>
                    <span className="block text-body-sm text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          )}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        {step > 0 ? (
          <Button
            variant="ghost"
            onClick={() => setStep((s) => (s - 1) as Step)}
          >
            Précédent
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Annuler
          </Button>
        )}

        <div className="flex flex-wrap gap-3">
          {step < LAST_STEP ? (
            <Button disabled={!canGoNext} onClick={goNext}>
              Continuer
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                disabled={title.trim().length < 3 || isSubmitting}
                onClick={handleSaveDraft}
              >
                Garder en brouillon
              </Button>
              <Button
                variant="brand"
                disabled={!canPublish || isSubmitting}
                onClick={handlePublish}
              >
                Publier le projet
              </Button>
            </>
          )}
        </div>
      </div>

      {(createProject.isError || publishProject.isError) && (
        <p className="mt-3 text-body-sm text-danger-fg" role="alert">
          Le projet n'a pas pu être enregistré. Réessaie.
        </p>
      )}

      {previewProject && (
        <div className="mt-10 flex flex-col gap-3">
          <p className="text-body-sm font-semibold text-muted-foreground">
            Ta carte, telle qu'elle apparaîtra
          </p>
          <div inert>
            <ProjectCard project={previewProject} variant="hero" />
          </div>
          <p className="text-body-sm text-muted-foreground">
            L'image, la description et ce que tu recherches s'ajoutent après la
            création, depuis « Modifier la fiche ».
          </p>
        </div>
      )}
    </div>
  );
}
