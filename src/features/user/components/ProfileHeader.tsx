import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useTags } from "@/api/queries/tags";
import type { User } from "@/domain";
import { Avatar, Button, Stat, TagPill } from "@shared/ui";
import { formatAbsoluteDate, formatExactDateTime } from "@shared/lib/dates";
import { SendMessageDialog } from "@features/messages/components/SendMessageDialog";

export interface ProfileHeaderProps {
  user: User;
  isOwnProfile: boolean;
  isSuspended: boolean;
  /** Visiteur connecté sur le profil de quelqu'un d'autre. */
  canMessage?: boolean;
  createdCount: number;
  joinedCount: number;
  privateCount: number;
  onEdit: () => void;
}

/**
 * Bloc d'identité du profil (doc 12 E-04) : avatar, nom affiché ou pseudo à
 * défaut, `@pseudo`, bio, centres d'intérêt, chiffres fournis par le serveur
 * (R-X2), date d'arrivée (R-X1). Aucune bannière ni photo de fond : "le
 * profil est une feuille". Aucun identifiant technique affiché (R-X4).
 */
export function ProfileHeader({
  user,
  isOwnProfile,
  isSuspended,
  canMessage = false,
  createdCount,
  joinedCount,
  privateCount,
  onEdit,
}: ProfileHeaderProps) {
  const [messageOpen, setMessageOpen] = useState(false);
  const tags = useTags();
  const tagsById = new Map((tags.data ?? []).map((tag) => [tag.id, tag]));
  const displayName = user.displayName ?? user.username;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <Avatar
          name={displayName}
          src={user.avatar}
          size="2xl"
          className="shadow-media"
        />
        <h1 className="mt-4 text-heading-lg text-foreground">{displayName}</h1>
        <p className="truncate text-body-md text-muted-foreground">
          @{user.username}
        </p>
      </div>

      {user.bio && (
        <p className="text-body-md whitespace-pre-wrap text-foreground">
          {user.bio}
        </p>
      )}

      {user.interests.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {user.interests.map((interestId) => {
            const tag = tagsById.get(interestId);
            return (
              <TagPill key={interestId} label={tag?.label ?? interestId} />
            );
          })}
        </div>
      )}

      {canMessage && !isOwnProfile && (
        <>
          <Button onClick={() => setMessageOpen(true)}>
            <MessageCircle size={16} />
            Envoyer un message
          </Button>
          <SendMessageDialog
            open={messageOpen}
            onOpenChange={setMessageOpen}
            recipient={user}
          />
        </>
      )}

      {isOwnProfile &&
        (isSuspended ? (
          <p className="text-body-sm text-muted-foreground">
            Ton compte est suspendu. Modification du profil indisponible.
          </p>
        ) : (
          <Button variant="outline" onClick={onEdit}>
            Modifier mon profil
          </Button>
        ))}
      <div className="flex items-center gap-7 border-t border-border pt-4">
        <Stat value={createdCount} label="Projets créés" />
        <Stat value={joinedCount} label="Projets rejoints" />
      </div>

      {privateCount > 0 && (
        <p className="text-body-sm text-muted-foreground">
          +{privateCount}{" "}
          {privateCount === 1 ? "projet privé" : "projets privés"}
        </p>
      )}

      <p
        className="text-body-sm text-muted-foreground"
        title={formatExactDateTime(user.createdAt)}
      >
        Membre depuis {formatAbsoluteDate(user.createdAt)}
      </p>
    </div>
  );
}
