import type { NotificationSummary, NotificationType } from "@/domain";
import { formatDayLabel } from "@shared/lib/dates";

/**
 * Categories de filtre de la page notifications : regroupent les 13 types
 * techniques en quelques familles lisibles (pilules "Demande", "Mention"...).
 */
export type NotificationCategory =
  | "request"
  | "mention"
  | "comment"
  | "highfive"
  | "task"
  | "announcement"
  | "message";

const CATEGORY_BY_TYPE: Record<NotificationType, NotificationCategory> = {
  highfive_received: "highfive",
  comment_on_project: "comment",
  reply_to_comment: "comment",
  join_request_received: "request",
  join_request_accepted: "request",
  join_request_rejected: "request",
  invitation_received: "request",
  new_member: "request",
  announcement_on_followed_project: "announcement",
  task_assigned: "task",
  mention: "mention",
  message_received: "message",
  admin_decision: "announcement",
};

/** Ordre d'affichage des pilules de filtre. */
export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  "request",
  "mention",
  "comment",
  "highfive",
  "task",
  "announcement",
  "message",
];

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  request: "Demandes",
  mention: "Mentions",
  comment: "Commentaires",
  highfive: "Highfives",
  task: "Étapes",
  announcement: "Annonces",
  message: "Messages",
};

export function notificationCategory(
  type: NotificationType,
): NotificationCategory {
  return CATEGORY_BY_TYPE[type];
}

export function categoryLabel(category: NotificationCategory): string {
  return CATEGORY_LABEL[category];
}

/** Sections temporelles de la liste (doc 17 : regroupement par date). */
export interface NotificationDateGroup {
  key: string;
  label: string;
  items: NotificationSummary[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

function dayLabel(iso: string, now: Date): string {
  const diffDays = Math.round(
    (startOfDay(now) - startOfDay(new Date(iso))) / DAY_MS,
  );
  if (diffDays <= 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  return formatDayLabel(iso, now);
}

/**
 * Repartit les notifications (les plus recentes d'abord) par jour :
 * « Aujourd'hui », « Hier », puis « Jeudi 10 septembre ».
 */
export function groupNotificationsByDate(
  notifications: NotificationSummary[],
  now: Date = new Date(),
): NotificationDateGroup[] {
  const sorted = [...notifications].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const groups: NotificationDateGroup[] = [];
  for (const notification of sorted) {
    const key = String(startOfDay(new Date(notification.createdAt)));
    const last = groups.at(-1);
    if (last?.key === key) last.items.push(notification);
    else
      groups.push({
        key,
        label: dayLabel(notification.createdAt, now),
        items: [notification],
      });
  }
  return groups;
}
