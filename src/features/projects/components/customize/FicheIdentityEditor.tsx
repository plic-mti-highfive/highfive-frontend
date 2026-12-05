import { useState } from "react";
import { Pencil } from "lucide-react";

import { Avatar, Button, TagPill } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { getTagById, type Project, type UserSummary } from "@/domain";
import { PARTICIPATION_LABEL, STATE_LABEL } from "../../lib/labels";
import {
  INFO_FIELD_IDS,
  type InfoIssue,
  type ProjectInfoDraft,
} from "../../lib/projectInfo";
import { TagPicker } from "../TagPicker";

/**
 * Champ ecrit a sa place dans la fiche : il a l'allure du texte qu'il
 * remplace, un contour en pointilles au survol et un vrai cadre au focus.
 */
const inlineFieldClass =
  "-mx-2 block w-[calc(100%+1rem)] resize-none rounded-md border border-transparent bg-transparent px-2 py-1 text-foreground transition-colors duration-fast outline-none field-sizing-content placeholder:text-muted-foreground hover:border-dashed hover:border-input focus:border-solid focus:border-foreground focus:bg-card aria-invalid:border-solid aria-invalid:border-danger-border";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-body-sm text-danger-fg">
      {message}
    </p>
  );
}

/**
 * Colonne d'identite de la fiche, modifiable en place : titre, accroche et
 * themes s'editent la ou ils s'affichent (memes tailles que `ProjectHeader`).
 * Porteur, etat et participation restent en lecture : ils se reglent
 * ailleurs.
 */
export function FicheIdentityEditor({
  project,
  owner,
  value,
  onChange,
  issues,
}: {
  project: Project;
  owner?: UserSummary;
  value: ProjectInfoDraft;
  onChange: (next: ProjectInfoDraft) => void;
  /** Problemes a signaler (apres une tentative d'enregistrement). */
  issues: InfoIssue[];
}) {
  const [pickingTags, setPickingTags] = useState(false);
  const issueFor = (inputId: string) =>
    issues.find((issue) => issue.inputId === inputId)?.message;
  const titleError = issueFor(INFO_FIELD_IDS.title);
  const taglineError = issueFor(INFO_FIELD_IDS.tagline);
  const tagsError = issueFor(INFO_FIELD_IDS.tags);

  return (
    <div className="flex flex-col">
      {owner && (
        <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
          <Avatar
            name={owner.displayName ?? owner.username}
            src={owner.avatar}
            size="sm"
          />
          <span>
            <span className="font-medium text-foreground">
              {owner.displayName ?? owner.username}
            </span>{" "}
            · porteur
          </span>
        </p>
      )}

      <label htmlFor={INFO_FIELD_IDS.title} className="sr-only">
        Titre
      </label>
      <textarea
        id={INFO_FIELD_IDS.title}
        rows={1}
        maxLength={70}
        value={value.title}
        aria-invalid={Boolean(titleError)}
        aria-describedby={
          titleError ? `${INFO_FIELD_IDS.title}-error` : undefined
        }
        placeholder="Le nom du projet"
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        onChange={(event) =>
          onChange({ ...value, title: event.target.value.replace(/\n/g, " ") })
        }
        className={cn(inlineFieldClass, "mt-3 text-heading-lg")}
      />
      <FieldError id={`${INFO_FIELD_IDS.title}-error`} message={titleError} />

      <label htmlFor={INFO_FIELD_IDS.tagline} className="sr-only">
        Accroche
      </label>
      <textarea
        id={INFO_FIELD_IDS.tagline}
        rows={2}
        maxLength={140}
        value={value.tagline}
        aria-invalid={Boolean(taglineError)}
        aria-describedby={
          taglineError ? `${INFO_FIELD_IDS.tagline}-error` : undefined
        }
        placeholder="L'accroche, en une phrase"
        onChange={(event) =>
          onChange({ ...value, tagline: event.target.value })
        }
        className={cn(inlineFieldClass, "mt-1 text-body-lg")}
      />
      <FieldError
        id={`${INFO_FIELD_IDS.tagline}-error`}
        message={taglineError}
      />

      {/* Cible du focus apres un enregistrement refuse (pas de champ unique a focaliser). */}
      <div
        id={INFO_FIELD_IDS.tags}
        role="group"
        aria-label="Thèmes"
        tabIndex={-1}
        className="mt-4 flex flex-col gap-3 outline-none"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {value.tags.map((tag) => (
            <TagPill key={tag} label={getTagById(tag)?.label ?? tag} />
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={pickingTags || Boolean(tagsError)}
            onClick={() => setPickingTags((open) => !open)}
          >
            <Pencil size={14} aria-hidden="true" />
            {pickingTags ? "Fermer" : "Thèmes"}
          </Button>
        </div>
        {(pickingTags || tagsError) && (
          <div className="rounded-lg border border-border bg-card p-3">
            <TagPicker
              selected={value.tags}
              onChange={(tags) => onChange({ ...value, tags })}
            />
          </div>
        )}
        <FieldError id={`${INFO_FIELD_IDS.tags}-error`} message={tagsError} />
      </div>

      <p className="mt-4 flex items-center gap-2 text-body-md text-muted-foreground">
        <span aria-hidden className="size-2 rounded-full bg-foreground" />
        <span className="font-medium text-foreground">
          {STATE_LABEL[project.state]}
        </span>
        · {PARTICIPATION_LABEL[project.participation].toLowerCase()}
      </p>
    </div>
  );
}
