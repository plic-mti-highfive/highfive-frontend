import { useState } from "react";
import { Link } from "react-router-dom";
import { StickyNote, Trash2, X } from "lucide-react";

import type { Column, Task } from "@/domain";
import type { TeamMember } from "@/api/memberships";
import { Avatar, Button, Field, IconButton, Input, Textarea } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { formatRelativeDate } from "@shared/lib/dates";
import { memberName } from "../lib/members";

export interface TaskUpdate {
  title?: string;
  details?: string;
  assigneeIds?: string[];
  dueDate?: string | null;
}

/**
 * Panneau lateral d'une etape (doc 04 §11), a cote de la repartition : titre
 * modifiable en place, colonne, details, assignes parmi les vrais membres,
 * echeance facultative (jamais d'alerte, meme depassee : R-K6), origine Mur.
 * C'est aussi l'alternative clavier au glisser-deposer : colonne et
 * assignes se changent ici. Le formulaire est remonte a chaque etape
 * (`key`), ses brouillons repartent donc de l'etape ouverte.
 */
export function TaskPanel({
  slug,
  task,
  columns,
  members,
  readOnly,
  onClose,
  onUpdate,
  onMove,
  onDelete,
}: {
  slug: string;
  task: Task;
  columns: Column[];
  members: TeamMember[];
  readOnly: boolean;
  onClose: () => void;
  onUpdate: (input: TaskUpdate) => void;
  onMove: (columnId: string) => void;
  onDelete: () => void;
}) {
  return (
    <aside
      aria-label="Étape"
      className="flex flex-col gap-6 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto"
    >
      <TaskForm
        key={task.id}
        slug={slug}
        task={task}
        columns={columns}
        members={members}
        readOnly={readOnly}
        onClose={onClose}
        onUpdate={onUpdate}
        onMove={onMove}
        onDelete={onDelete}
      />
    </aside>
  );
}

function TaskForm({
  slug,
  task,
  columns,
  members,
  readOnly,
  onClose,
  onUpdate,
  onMove,
  onDelete,
}: Parameters<typeof TaskPanel>[0]) {
  const [title, setTitle] = useState(task.title);
  const [details, setDetails] = useState(task.details ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const author = members.find((m) => m.userId === task.createdBy);

  function toggleAssignee(userId: string) {
    const current = task.assigneeIds;
    onUpdate({
      assigneeIds: current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    });
  }

  return (
    <>
      <div className="flex items-start gap-2">
        <textarea
          rows={1}
          maxLength={120}
          value={title}
          disabled={readOnly}
          aria-label="Titre de l'étape"
          onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          onBlur={() => {
            const trimmed = title.trim();
            if (trimmed && trimmed !== task.title) onUpdate({ title: trimmed });
            else setTitle(task.title);
          }}
          className="-mx-1.5 -my-1 min-w-0 flex-1 resize-none rounded-md border border-transparent bg-transparent px-1.5 py-1 text-heading-md text-foreground outline-none field-sizing-content hover:border-dashed hover:border-input focus:border-solid focus:border-foreground disabled:hover:border-transparent"
        />
        <IconButton aria-label="Fermer l'étape" size="sm" onClick={onClose}>
          <X size={16} />
        </IconButton>
      </div>

      <Field label="Colonne">
        <div
          role="group"
          aria-label="Colonne"
          className="flex flex-wrap gap-1.5"
        >
          {columns.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={readOnly}
              aria-pressed={task.columnId === c.id}
              onClick={() => onMove(c.id)}
              className={cn(
                "h-8 cursor-pointer rounded-pill border px-3 text-body-sm font-medium transition-colors duration-fast disabled:cursor-default disabled:opacity-50",
                task.columnId === c.id
                  ? "border-foreground bg-foreground text-background"
                  : "border-input text-foreground hover:bg-muted",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Détails">
        <Textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          onBlur={() => {
            if (details !== (task.details ?? "")) onUpdate({ details });
          }}
          disabled={readOnly}
          rows={3}
          maxLength={1000}
          placeholder="Ce qu'il faut savoir pour s'y mettre"
        />
      </Field>

      <Field label="Assignés">
        {members.length === 0 ? (
          <p className="text-body-sm text-muted-foreground">
            Aucun membre dans ce projet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => {
              const active = task.assigneeIds.includes(m.userId);
              return (
                <button
                  key={m.userId}
                  type="button"
                  disabled={readOnly}
                  onClick={() => toggleAssignee(m.userId)}
                  aria-pressed={active}
                  className={cn(
                    "flex h-8 cursor-pointer items-center gap-1.5 rounded-pill border pr-3 pl-1 text-body-sm transition-colors duration-fast disabled:cursor-default disabled:opacity-50",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-input text-foreground hover:bg-muted",
                  )}
                >
                  <Avatar name={memberName(m)} src={m.user.avatar} size="xs" />
                  {memberName(m)}
                </button>
              );
            })}
          </div>
        )}
      </Field>

      <Field label="Échéance" description="Facultatif">
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dueDate}
            disabled={readOnly}
            onChange={(e) => setDueDate(e.target.value)}
            onBlur={() => {
              if (dueDate !== (task.dueDate ?? "")) {
                onUpdate({ dueDate: dueDate || null });
              }
            }}
          />
          {dueDate && !readOnly && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDueDate("");
                onUpdate({ dueDate: null });
              }}
            >
              Retirer
            </Button>
          )}
        </div>
      </Field>

      {task.wallOriginId && (
        <p className="flex items-center gap-2.5 rounded-lg bg-muted px-3 py-2.5 text-body-sm text-foreground">
          <StickyNote size={14} aria-hidden="true" />
          Née d'une idée du Mur
          <Link
            to={`/projets/${slug}/lab/mur`}
            className="ml-auto font-medium underline underline-offset-2"
          >
            Voir sur le Mur
          </Link>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-body-sm text-muted-foreground">
        <span>
          Créée {author ? `par ${memberName(author)}, ` : ""}
          {formatRelativeDate(task.createdAt)}
        </span>
        {!readOnly &&
          (confirmDelete ? (
            <span className="flex items-center gap-2">
              <Button variant="destructive" size="sm" onClick={onDelete}>
                Supprimer définitivement
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Annuler
              </Button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex cursor-pointer items-center gap-1.5 hover:text-danger-fg"
            >
              <Trash2 size={13} aria-hidden="true" />
              Supprimer l'étape
            </button>
          ))}
      </div>
    </>
  );
}
