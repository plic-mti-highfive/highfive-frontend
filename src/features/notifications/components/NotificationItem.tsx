import {
  AtSign,
  Bell,
  Heart,
  MessageCircle,
  Megaphone,
  ShieldAlert,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { NotificationSummary } from "@/domain";
import { Avatar } from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { formatExactDateTime, formatTime } from "@shared/lib/dates";
import {
  actionPhrase,
  formatActors,
  targetHref,
  targetLabel,
} from "../lib/notificationText";

const ICON_BY_TYPE: Record<NotificationSummary["type"], LucideIcon> = {
  highfive_received: Heart,
  comment_on_project: MessageCircle,
  reply_to_comment: MessageCircle,
  join_request_received: UserPlus,
  join_request_accepted: UserPlus,
  join_request_rejected: UserPlus,
  invitation_received: UserPlus,
  new_member: UserPlus,
  announcement_on_followed_project: Megaphone,
  task_assigned: Bell,
  mention: AtSign,
  message_received: MessageCircle,
  admin_decision: ShieldAlert,
};

export interface NotificationItemProps {
  notification: NotificationSummary;
  compact?: boolean;
  onMarkRead: (notificationId: string) => void;
}

export function NotificationItem({
  notification,
  compact = false,
  onMarkRead,
}: NotificationItemProps) {
  const navigate = useNavigate();
  const Icon = ICON_BY_TYPE[notification.type];
  const label = targetLabel(notification.target);

  function handleActivate() {
    if (!notification.read) onMarkRead(notification.id);
    navigate(targetHref(notification.target));
  }

  // Jusqu'a trois visages : le premier acteur devant, les suivants derriere.
  const faces = notification.actors.slice(0, 3);

  return (
    <button
      type="button"
      onClick={handleActivate}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3.5 text-left transition-colors duration-fast outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring",
        compact ? "px-3 py-2" : "px-4 py-3.5",
        notification.read
          ? "hover:bg-muted"
          : "bg-brand-soft/60 hover:bg-brand-soft",
      )}
    >
      <span className="relative flex shrink-0">
        <span className="flex -space-x-2.5">
          {faces.map((actor) => (
            <Avatar
              key={actor.id}
              name={actor.displayName ?? actor.username}
              src={actor.avatar}
              size={compact ? "sm" : "lg"}
              className="shrink-0 ring-2 ring-card"
            />
          ))}
        </span>
        <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
          <Icon size={11} strokeWidth={2.5} />
        </span>
      </span>
      <span className="min-w-0 flex-1 text-body-md text-foreground">
        <span className="font-semibold">
          {formatActors(notification.actors)}
        </span>{" "}
        {actionPhrase(
          notification.type,
          notification.actors.length > 1,
          Boolean(label),
        )}
        {label && (
          <>
            {" "}
            <span className="font-semibold">{label}</span>
          </>
        )}
      </span>
      <time
        dateTime={notification.createdAt}
        title={formatExactDateTime(notification.createdAt)}
        className="shrink-0 text-body-sm text-muted-foreground"
      >
        {formatTime(notification.createdAt)}
      </time>
      {!notification.read && (
        <span className="size-2 shrink-0 rounded-full bg-brand">
          <span className="sr-only">Non lue</span>
        </span>
      )}
    </button>
  );
}
