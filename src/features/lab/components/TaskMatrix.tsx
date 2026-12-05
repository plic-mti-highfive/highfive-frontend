import { useState, type CSSProperties } from "react";
import { Plus, Trash2 } from "lucide-react";

import type { Column, Task } from "@/domain";
import type { TeamMember } from "@/api/memberships";
import { Avatar, Button, IconButton, Input } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { formatAbsoluteDate } from "@shared/lib/dates";
import { memberName } from "../lib/members";

/** Ligne de la repartition : un membre (son id) ou `""` pour « Personne ». */
type RowKey = string;

const NOBODY: RowKey = "";
const DRAG_TYPE = "application/x-highfive-task";

/** Colonne « Fait » : ses etapes ne comptent pas dans ce qui reste a faire. */
function isDoneColumn(column: Column) {
  return column.label.trim().toLowerCase() === "fait";
}

/**
 * Repartition « qui fait quoi » des Etapes : une ligne par membre (plus
 * « Personne » pour les etapes a prendre), les colonnes en travers. Une etape
 * a plusieurs assignes apparait sur chaque ligne concernee (bord en tirets).
 * Glisser une etape vers une autre case change sa colonne et, d'une ligne a
 * l'autre, la personne assignee ; vers « Personne », elle se libere.
 * L'alternative clavier est le panneau de l'etape (colonne, assignes).
 */
export function TaskMatrix({
  columns,
  tasks,
  members,
  readOnly,
  canManageColumns,
  openTaskId,
  onOpenTask,
  onAddTask,
  onDropTask,
  onRequestDeleteColumn,
}: {
  columns: Column[];
  tasks: Task[];
  members: TeamMember[];
  readOnly: boolean;
  canManageColumns: boolean;
  openTaskId: string | null;
  onOpenTask: (taskId: string) => void;
  onAddTask: (columnId: string, title: string, assigneeId?: string) => void;
  onDropTask: (
    taskId: string,
    columnId: string,
    from: RowKey,
    to: RowKey,
  ) => void;
  onRequestDeleteColumn: (columnId: string) => void;
}) {
  const rows: { key: RowKey; member?: TeamMember }[] = [
    { key: NOBODY },
    ...members.map((member) => ({ key: member.userId, member })),
  ];
  const done = new Set(columns.filter(isDoneColumn).map((c) => c.id));

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <div
        role="table"
        aria-label="Qui fait quoi"
        style={{ "--cols": columns.length } as CSSProperties}
        className="grid min-w-max grid-cols-[12rem_repeat(var(--cols),minmax(10.5rem,1fr))]"
      >
        <div role="row" className="contents">
          <div
            role="columnheader"
            className="sticky left-0 z-base bg-card"
            aria-label="Membre"
          />
          {columns.map((column) => (
            <div
              key={column.id}
              role="columnheader"
              data-accent={column.color}
              className="group/col flex items-center gap-2 border-l border-border px-3 py-3 font-semibold text-foreground"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2.5 shrink-0 rounded-sm",
                  column.color ? "bg-[var(--accent-base)]" : "bg-input",
                )}
              />
              <span className="truncate">{column.label}</span>
              <span className="text-body-md font-normal text-muted-foreground tabular-nums">
                {tasks.filter((t) => t.columnId === column.id).length}
              </span>
              {canManageColumns && columns.length > 1 && (
                <IconButton
                  aria-label={`Supprimer la colonne ${column.label}`}
                  size="xs"
                  className="ml-auto opacity-0 transition-opacity group-focus-within/col:opacity-100 group-hover/col:opacity-100 pointer-coarse:opacity-100"
                  onClick={() => onRequestDeleteColumn(column.id)}
                >
                  <Trash2 size={14} />
                </IconButton>
              )}
            </div>
          ))}
        </div>

        {rows.map(({ key, member }) => {
          const mine = tasks.filter((t) =>
            member ? t.assigneeIds.includes(key) : t.assigneeIds.length === 0,
          );
          const pending = mine.filter((t) => !done.has(t.columnId)).length;
          const name = member ? memberName(member) : "Personne";
          return (
            <div
              key={key || "nobody"}
              role="row"
              className="group/row contents"
            >
              <div
                role="rowheader"
                className="sticky left-0 z-base flex items-center gap-2.5 border-t border-border bg-card px-3 py-3"
              >
                {member && (
                  <Avatar name={name} src={member.user.avatar} size="sm" />
                )}
                <span className="flex min-w-0 flex-col">
                  <span
                    className={cn(
                      "truncate font-semibold",
                      member ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {name}
                  </span>
                  <span className="text-body-sm text-muted-foreground">
                    {member
                      ? pending > 0
                        ? `${pending} en route`
                        : "Rien en route"
                      : "À prendre"}
                  </span>
                </span>
              </div>
              {columns.map((column) => (
                <MatrixCell
                  key={column.id}
                  column={column}
                  rowKey={key}
                  rowName={member ? name : undefined}
                  tasks={mine
                    .filter((t) => t.columnId === column.id)
                    .sort((a, b) => a.order - b.order)}
                  readOnly={readOnly}
                  openTaskId={openTaskId}
                  onOpenTask={onOpenTask}
                  onAdd={(title) =>
                    onAddTask(column.id, title, member ? key : undefined)
                  }
                  onDrop={(taskId, from) =>
                    onDropTask(taskId, column.id, from, key)
                  }
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatrixCell({
  column,
  rowKey,
  rowName,
  tasks,
  readOnly,
  openTaskId,
  onOpenTask,
  onAdd,
  onDrop,
}: {
  column: Column;
  rowKey: RowKey;
  /** Nom du membre de la ligne ; absent pour « Personne ». */
  rowName?: string;
  tasks: Task[];
  readOnly: boolean;
  openTaskId: string | null;
  onOpenTask: (taskId: string) => void;
  onAdd: (title: string) => void;
  onDrop: (taskId: string, from: RowKey) => void;
}) {
  const [over, setOver] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const addLabel = rowName
    ? `Ajouter une étape pour ${rowName} dans ${column.label}`
    : `Ajouter une étape dans ${column.label}`;

  function submit() {
    if (draft.trim()) onAdd(draft.trim());
    setDraft("");
    setAdding(false);
  }

  return (
    <div
      role="cell"
      data-accent={column.color}
      onDragOver={(e) => {
        if (readOnly || !e.dataTransfer.types.includes(DRAG_TYPE)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        if (readOnly) return;
        e.preventDefault();
        setOver(false);
        const raw = e.dataTransfer.getData(DRAG_TYPE);
        if (!raw) return;
        const { taskId, from } = JSON.parse(raw) as {
          taskId: string;
          from: RowKey;
        };
        onDrop(taskId, from);
      }}
      className={cn(
        "group/cell relative flex min-h-14 flex-col gap-1.5 border-t border-l border-border p-2 transition-colors duration-fast",
        column.color &&
          "bg-[color-mix(in_srgb,var(--accent-light)_40%,var(--card))]",
        over && "bg-brand-soft",
      )}
    >
      {tasks.map((task) => (
        <button
          key={task.id}
          type="button"
          draggable={!readOnly}
          aria-current={openTaskId === task.id ? "true" : undefined}
          onClick={() => onOpenTask(task.id)}
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData(
              DRAG_TYPE,
              JSON.stringify({ taskId: task.id, from: rowKey }),
            );
          }}
          className={cn(
            "w-full cursor-pointer rounded-md border border-border bg-background px-2.5 py-2 text-left text-body-sm leading-snug text-foreground transition-colors duration-fast outline-none hover:border-input focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current]:border-foreground aria-[current]:shadow-[inset_0_0_0_1px_var(--foreground)]",
            !readOnly && "active:cursor-grabbing",
            task.assigneeIds.length > 1 && "border-dashed",
          )}
        >
          {task.title}
          {(task.dueDate || task.wallOriginId) && (
            <span className="mt-0.5 block text-body-sm text-muted-foreground">
              {[
                task.dueDate ? formatAbsoluteDate(task.dueDate) : null,
                task.wallOriginId ? "Mur" : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </button>
      ))}

      {!readOnly &&
        (adding ? (
          <div className="flex flex-col gap-2">
            <Input
              autoFocus
              value={draft}
              maxLength={120}
              aria-label={addLabel}
              placeholder="Titre de l'étape…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
                if (e.key === "Escape") {
                  setAdding(false);
                  setDraft("");
                }
              }}
            />
            <div className="flex gap-1.5">
              <Button size="sm" onClick={submit} disabled={!draft.trim()}>
                Ajouter
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
              >
                Annuler
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            aria-label={addLabel}
            onClick={() => setAdding(true)}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 self-start rounded-md px-1.5 py-1 text-body-sm text-muted-foreground transition-[color,opacity] duration-fast outline-none hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring",
              rowName &&
                "absolute right-1.5 bottom-1.5 bg-card px-1 opacity-0 group-hover/cell:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
            )}
          >
            <Plus size={14} aria-hidden="true" />
            {!rowName && "Ajouter une étape"}
          </button>
        ))}
    </div>
  );
}
