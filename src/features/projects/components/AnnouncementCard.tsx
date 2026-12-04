import { Avatar, IconButton, cardVariants } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuPortal,
  DropdownMenuPositioner,
  DropdownMenuPopup,
  DropdownMenuItem,
} from "@shared/ui";
import { formatExactDateTime, formatRelativeDate } from "@shared/lib/dates";
import { MoreHorizontal, Pin } from "lucide-react";
import type { AnnouncementWithAuthor } from "@/api/announcements";

const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric" });
const MONTH = new Intl.DateTimeFormat("fr-FR", { month: "short" });

/** Pastille « Épinglée », commune à la liste des annonces et à son rappel. */
export function PinnedPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-body-sm font-medium text-muted-foreground">
      <Pin aria-hidden className="size-3" />
      Épinglée
    </span>
  );
}

/**
 * Une annonce (doc 13 E-11) : la date en colonne, titre, corps, auteur,
 * actions du porteur+. Même cadre que les autres cartes du site.
 */
export function AnnouncementCard({
  announcement,
  canManage,
  onPin,
  onDelete,
  isPinning,
  isDeleting,
}: {
  announcement: AnnouncementWithAuthor;
  canManage: boolean;
  onPin?: () => void;
  onDelete?: () => void;
  isPinning?: boolean;
  isDeleting?: boolean;
}) {
  const hasActions = canManage && (onPin || onDelete);

  const published = new Date(announcement.publishedAt);
  const author =
    announcement.author.displayName ?? announcement.author.username;

  return (
    <article
      className={cn(
        cardVariants(),
        "grid grid-cols-[4.5rem_minmax(0,1fr)_auto] gap-x-6 p-5",
      )}
    >
      <time
        dateTime={announcement.publishedAt}
        title={formatExactDateTime(announcement.publishedAt)}
        className="pt-0.5 text-body-sm leading-tight text-muted-foreground"
      >
        <span className="block text-heading-lg font-semibold text-foreground">
          {DAY.format(published)}
        </span>
        {MONTH.format(published)}
      </time>

      <div className="min-w-0">
        <h3 className="flex flex-wrap items-center gap-2 text-heading-md font-semibold text-foreground">
          {announcement.title}
          {announcement.pinned && <PinnedPill />}
        </h3>
        <p className="mt-1.5 max-w-prose whitespace-pre-wrap text-body-md text-foreground">
          {announcement.body}
        </p>
        <p className="mt-3 flex items-center gap-2 text-body-sm text-muted-foreground">
          <Avatar name={author} src={announcement.author.avatar} size="xs" />
          {author} · {formatRelativeDate(announcement.publishedAt)}
        </p>
      </div>

      <div>
        {hasActions && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <IconButton
                  aria-label="Actions sur l'annonce"
                  size="sm"
                  className="shrink-0"
                />
              }
            >
              <MoreHorizontal size={16} />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuPositioner>
                <DropdownMenuPopup>
                  {!announcement.pinned && onPin && (
                    <DropdownMenuItem disabled={isPinning} onClick={onPin}>
                      Épingler
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <DropdownMenuItem
                      disabled={isDeleting}
                      className="text-destructive data-[highlighted]:bg-destructive/10"
                      onClick={onDelete}
                    >
                      Supprimer
                    </DropdownMenuItem>
                  )}
                </DropdownMenuPopup>
              </DropdownMenuPositioner>
            </DropdownMenuPortal>
          </DropdownMenu>
        )}
      </div>
    </article>
  );
}
