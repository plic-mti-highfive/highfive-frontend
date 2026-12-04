import type { ConversationSummary } from "@/domain";
import { cn } from "@shared/lib/cn";
import { formatShortDate, formatExactDateTime } from "@shared/lib/dates";
import { getConversationDisplay } from "../lib/conversationDisplay";
import { ConversationAvatar } from "./ConversationAvatar";

export interface ConversationListItemProps {
  conversation: ConversationSummary;
  currentUserId: string;
  active: boolean;
  onSelect: () => void;
}

/**
 * Ligne de la liste : vignette 44 px, titre + date courte, aperçu du dernier
 * message. Non lu : titre en gras, aperçu en couleur pleine et compteur ;
 * ouverte : fond atténué, sans filet.
 */
export function ConversationListItem({
  conversation,
  currentUserId,
  active,
  onSelect,
}: ConversationListItemProps) {
  const { title, avatarPeople } = getConversationDisplay(
    conversation,
    currentUserId,
  );
  const { lastMessage, unreadCount } = conversation;
  const unread = unreadCount > 0;
  const isOwnLastMessage = lastMessage?.authorId === currentUserId;
  const preview = !lastMessage
    ? "Aucun message pour l'instant"
    : lastMessage.deleted
      ? "Message supprimé"
      : `${isOwnLastMessage ? "Toi : " : ""}${lastMessage.body || (lastMessage.attachmentKind ? "Pièce jointe" : "")}`;

  return (
    <button
      type="button"
      data-slot="list-item"
      aria-current={active ? "true" : undefined}
      onClick={onSelect}
      className={cn(
        "grid w-full cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-md p-2.5 text-left outline-none transition-colors duration-fast hover:bg-muted focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring",
        active && "bg-muted",
      )}
    >
      <span className="row-span-2">
        <ConversationAvatar
          title={title}
          people={avatarPeople}
          project={
            conversation.type === "channel" && conversation.projectId
              ? {
                  id: conversation.projectId,
                  accent: conversation.projectAccent,
                }
              : undefined
          }
          className="size-11"
        />
      </span>
      <span
        className={cn(
          "truncate text-body-md text-foreground",
          unread ? "font-bold" : "font-medium",
        )}
      >
        {title}
      </span>
      {lastMessage ? (
        <time
          dateTime={lastMessage.sentAt}
          className="text-body-sm text-muted-foreground"
          title={formatExactDateTime(lastMessage.sentAt)}
        >
          {formatShortDate(lastMessage.sentAt)}
        </time>
      ) : (
        <span />
      )}
      <span
        className={cn(
          "truncate text-body-sm",
          unread ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {preview}
      </span>
      {unread ? (
        <span className="flex h-5 min-w-5 items-center justify-center justify-self-end rounded-full bg-brand px-1.5 text-label font-bold text-brand-foreground">
          {unreadCount}
          <span className="sr-only"> non lus</span>
        </span>
      ) : (
        <span />
      )}
    </button>
  );
}
