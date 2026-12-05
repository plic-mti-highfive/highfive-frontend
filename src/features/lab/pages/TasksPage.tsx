import { useState } from "react";
import { Plus } from "lucide-react";
import { Button, ErrorState, Input, Skeleton } from "@shared/ui";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import {
  useColumns,
  useCreateColumn,
  useCreateTask,
  useDeleteColumn,
  useDeleteTask,
  useMoveTask,
  useTasks,
  useUpdateTask,
} from "@/api/queries/tasks";
import { useLabContext } from "../lib/context";
import { hasAtLeastRole } from "../lib/roles";
import { TaskMatrix } from "../components/TaskMatrix";
import { TaskPanel } from "../components/TaskPanel";
import { DeleteColumnDialog } from "../components/DeleteColumnDialog";

const MAX_COLUMNS = 6;

/**
 * Étapes (`/projets/:slug/lab/etapes`, doc 04 §11) : répartition « qui fait
 * quoi » (une ligne par membre, colonnes de 1 à 6 : R-K2), suppression de
 * colonne avec choix de destination (R-K3). Glisser une étape change sa
 * colonne et sa personne ; le panneau latéral en est l'alternative clavier.
 * Vocabulaire du doc 03 uniquement (étape, colonne, Fait) — pas de
 * vocabulaire emprunté aux outils de support/suivi logiciel, ni de niveau
 * d'urgence.
 */
export default function TasksPage() {
  const { slug, project, myRole, readOnly, members } = useLabContext();
  useDocumentTitle(`Étapes · ${project.title}`);

  const columnsQuery = useColumns(slug);
  const tasksQuery = useTasks(slug);
  const createColumn = useCreateColumn(slug);
  const deleteColumn = useDeleteColumn(slug);
  const createTask = useCreateTask(slug);
  const updateTask = useUpdateTask(slug);
  const moveTask = useMoveTask(slug);
  const deleteTask = useDeleteTask(slug);

  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [deletingColumnId, setDeletingColumnId] = useState<string | null>(null);
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColumnLabel, setNewColumnLabel] = useState("");

  const canManageColumns = !readOnly && hasAtLeastRole(myRole, "co_owner");

  if (columnsQuery.isLoading || tasksQuery.isLoading) {
    return (
      <div className="flex flex-col gap-6 px-8 pt-8">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (columnsQuery.isError || tasksQuery.isError || !columnsQuery.data) {
    return (
      <div className="flex h-full items-center justify-center">
        <ErrorState
          message="Impossible de charger les Étapes pour le moment."
          onRetry={() => {
            columnsQuery.refetch();
            tasksQuery.refetch();
          }}
        />
      </div>
    );
  }

  const columns = [...columnsQuery.data].sort((a, b) => a.order - b.order);
  const tasks = tasksQuery.data ?? [];
  const openTask = tasks.find((t) => t.id === openTaskId) ?? null;
  const deletingColumn = columns.find((c) => c.id === deletingColumnId) ?? null;
  const deletionDestinations = columns.filter((c) => c.id !== deletingColumnId);

  function tasksInColumn(columnId: string) {
    return tasks
      .filter((t) => t.columnId === columnId)
      .sort((a, b) => a.order - b.order);
  }

  function submitNewColumn() {
    const label = newColumnLabel.trim();
    if (label) createColumn.mutate({ label });
    setNewColumnLabel("");
    setAddingColumn(false);
  }

  function moveTo(taskId: string, columnId: string) {
    const order = tasksInColumn(columnId).filter((t) => t.id !== taskId).length;
    moveTask.mutate({ taskId, input: { columnId, order } });
  }

  /** Glisser-deposer : colonne, puis personne (`""` = Personne). */
  function dropTask(
    taskId: string,
    columnId: string,
    from: string,
    to: string,
  ) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (task.columnId !== columnId) moveTo(taskId, columnId);
    if (from === to) return;
    const others = task.assigneeIds.filter((id) => id !== from);
    const assigneeIds = to
      ? others.includes(to)
        ? others
        : [...others, to]
      : [];
    updateTask.mutate({ taskId, input: { assigneeIds } });
  }

  const canAddColumn = canManageColumns && columns.length < MAX_COLUMNS;

  function cancelNewColumn() {
    setAddingColumn(false);
    setNewColumnLabel("");
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="flex flex-col gap-6 px-8 pt-8 pb-6">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <h1 className="text-display-lg font-semibold tracking-tight text-foreground">
            Étapes
          </h1>
          {canAddColumn &&
            (addingColumn ? (
              <div className="flex items-center gap-2">
                <Input
                  autoFocus
                  value={newColumnLabel}
                  maxLength={24}
                  onChange={(e) => setNewColumnLabel(e.target.value)}
                  placeholder="Nom de la colonne…"
                  aria-label="Nom de la nouvelle colonne"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitNewColumn();
                    if (e.key === "Escape") cancelNewColumn();
                  }}
                />
                <Button
                  size="sm"
                  onClick={submitNewColumn}
                  disabled={!newColumnLabel.trim()}
                >
                  Ajouter
                </Button>
                <Button size="sm" variant="ghost" onClick={cancelNewColumn}>
                  Annuler
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddingColumn(true)}
              >
                <Plus size={14} />
                Nouvelle colonne
              </Button>
            ))}
        </header>

        <div
          className={
            openTask
              ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22.5rem]"
              : "grid"
          }
        >
          <div className="flex min-w-0 flex-col gap-3">
            <TaskMatrix
              columns={columns}
              tasks={tasks}
              members={members}
              readOnly={readOnly}
              canManageColumns={canManageColumns}
              openTaskId={openTask?.id ?? null}
              onOpenTask={setOpenTaskId}
              onAddTask={(columnId, title, assigneeId) =>
                createTask.mutate({
                  columnId,
                  title,
                  ...(assigneeId ? { assigneeIds: [assigneeId] } : {}),
                })
              }
              onDropTask={dropTask}
              onRequestDeleteColumn={setDeletingColumnId}
            />
            {!readOnly && (
              <div className="flex flex-col gap-1 text-body-sm text-muted-foreground">
                <p>
                  Bord en tirets : étape partagée, elle apparaît sur chaque
                  ligne concernée.
                </p>
                <p>Glisse une étape vers « Personne » pour la libérer.</p>
              </div>
            )}
          </div>

          {openTask && (
            <TaskPanel
              slug={slug}
              task={openTask}
              columns={columns}
              members={members}
              readOnly={readOnly}
              onClose={() => setOpenTaskId(null)}
              onUpdate={(input) =>
                updateTask.mutate({ taskId: openTask.id, input })
              }
              onMove={(columnId) => moveTo(openTask.id, columnId)}
              onDelete={() => {
                deleteTask.mutate(openTask.id);
                setOpenTaskId(null);
              }}
            />
          )}
        </div>
      </div>

      <DeleteColumnDialog
        column={deletingColumn}
        destinations={deletionDestinations}
        pending={deleteColumn.isPending}
        onClose={() => setDeletingColumnId(null)}
        onConfirm={(moveTo) => {
          if (!deletingColumnId) return;
          deleteColumn.mutate(
            { columnId: deletingColumnId, moveTo },
            { onSuccess: () => setDeletingColumnId(null) },
          );
        }}
      />
    </div>
  );
}
