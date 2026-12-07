import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  Button,
  ErrorState,
  Section,
  Skeleton,
  Textarea,
  cardVariants,
} from "@shared/ui";
import { cn } from "@shared/lib/cn";
import {
  useComments,
  useCreateComment,
  useHideComment,
} from "@/api/queries/comments";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { commentAnchor } from "../lib/commentAnchor";
import { CommentThread } from "./CommentThread";

/**
 * Commentaires en bas de l'apercu (mission item 1). R-C1/R-V5 : suivent la
 * visibilite de la fiche (deja gere par le handler). R-C4 : un seul niveau
 * de reponse — les reponses sont groupees sous leur commentaire racine.
 */
export function CommentsSection({
  slug,
  isAuthenticated,
  canModerate,
}: {
  slug: string;
  isAuthenticated: boolean;
  canModerate: boolean;
}) {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const { user } = useCurrentUser();
  const [body, setBody] = useState("");
  const [postedId, setPostedId] = useState<string>();
  const commentsQuery = useComments(slug);
  const createComment = useCreateComment(slug);
  const hideComment = useHideComment(slug);

  const comments = commentsQuery.data ?? [];
  const roots = comments.filter((comment) => !comment.parentId);
  const repliesByParent = new Map<string, typeof comments>();
  for (const comment of comments) {
    if (!comment.parentId) continue;
    const list = repliesByParent.get(comment.parentId) ?? [];
    list.push(comment);
    repliesByParent.set(comment.parentId, list);
  }
  // Une reponse dont le commentaire racine est masque n'est plus affichee : on ne la compte pas.
  const visibleCount = roots.reduce(
    (total, root) => total + 1 + (repliesByParent.get(root.id)?.length ?? 0),
    0,
  );
  const targetPrefix = `#${commentAnchor("")}`;
  const linkedId = hash.startsWith(targetPrefix)
    ? hash.slice(targetPrefix.length)
    : undefined;
  // La liste va du plus ancien au plus recent : on amene a ce qui vient d'etre publie.
  const targetId = postedId ?? linkedId;

  function submitRoot() {
    const value = body.trim();
    if (!value) return;
    createComment.mutate(
      { body: value },
      {
        onSuccess: (comment) => {
          setBody("");
          setPostedId(comment.id);
        },
      },
    );
  }

  return (
    <Section title="Commentaires" titleSize="lg" count={visibleCount}>
      {isAuthenticated ? (
        <div
          className={cn(cardVariants(), "flex flex-col gap-2 p-3 shadow-media")}
        >
          <Textarea
            value={body}
            maxLength={1000}
            rows={2}
            aria-label="Écrire un commentaire"
            className="bg-background"
            placeholder="Écrire un commentaire"
            onChange={(event) => setBody(event.target.value)}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={!body.trim() || createComment.isPending}
              onClick={submitRoot}
            >
              Publier
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          onClick={() =>
            navigate(
              `/connexion?suite=${encodeURIComponent(`/projets/${slug}`)}`,
            )
          }
        >
          Se connecter pour commenter
        </Button>
      )}

      {commentsQuery.isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : commentsQuery.error ? (
        <ErrorState
          message="Les commentaires n'ont pas pu être chargés."
          onRetry={() => commentsQuery.refetch()}
        />
      ) : roots.length === 0 ? (
        <p className="text-body-sm text-muted-foreground">
          Personne n'a encore réagi.
        </p>
      ) : (
        <ul className="flex flex-col gap-6">
          {roots.map((comment) => (
            <li key={comment.id}>
              <CommentThread
                root={comment}
                replies={repliesByParent.get(comment.id) ?? []}
                currentUserId={user?.id}
                canReply={isAuthenticated}
                canModerate={canModerate}
                targetId={targetId}
                onReply={(parentId, replyBody) =>
                  createComment.mutate(
                    { body: replyBody, parentId },
                    { onSuccess: (reply) => setPostedId(reply.id) },
                  )
                }
                onHide={(commentId) => hideComment.mutate(commentId)}
                isSubmittingReply={createComment.isPending}
              />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
