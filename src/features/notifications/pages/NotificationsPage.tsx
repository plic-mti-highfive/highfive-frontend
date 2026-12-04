import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { ApiError } from "@/api/client";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsInfinite,
} from "@/api/queries/notifications";
import {
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  Spinner,
} from "@shared/ui";
import { NotificationItem } from "../components/NotificationItem";
import {
  categoryLabel,
  groupNotificationsByDate,
  notificationCategory,
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
} from "../lib/notificationGroups";

export function NotificationsPage() {
  const [category, setCategory] = useState<NotificationCategory | "all">("all");
  const notifications = useNotificationsInfinite();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const allItems =
    notifications.data?.pages.flatMap((page) => page.items) ?? [];
  const items =
    category === "all"
      ? allItems
      : allItems.filter((n) => notificationCategory(n.type) === category);
  const groups = groupNotificationsByDate(items);
  const unreadCount = allItems.filter((n) => !n.read).length;

  // Seules les familles reellement presentes meritent une pilule de filtre.
  const availableCategories = NOTIFICATION_CATEGORIES.filter((c) =>
    allItems.some((n) => notificationCategory(n.type) === c),
  );

  return (
    <main className="bg-background">
      <div className="mx-auto max-w-3xl px-8 pt-10">
        <PageHeader
          title="Notifications"
          actions={
            unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
              >
                <CheckCheck size={16} />
                Tout marquer comme lu
              </Button>
            )
          }
        />

        {availableCategories.length > 0 && (
          <div className="mt-4 -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <FilterPill
              active={category === "all"}
              onClick={() => setCategory("all")}
            >
              Tout
            </FilterPill>
            {availableCategories.map((c) => (
              <FilterPill
                key={c}
                active={category === c}
                onClick={() => setCategory(c)}
              >
                {categoryLabel(c)}
              </FilterPill>
            ))}
          </div>
        )}

        <div className="mt-4">
          {notifications.isLoading ? (
            <div className="flex flex-col gap-3 py-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : notifications.isError ? (
            <ErrorState
              message={
                notifications.error instanceof ApiError
                  ? notifications.error.message
                  : "Impossible de charger tes notifications."
              }
              onRetry={() => notifications.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={
                category === "all"
                  ? "Aucune notification pour l'instant"
                  : "Aucune notification dans ce filtre"
              }
              description="Les highfives, commentaires et invitations que tu reçois apparaîtront ici."
            />
          ) : (
            <div className="flex flex-col gap-6">
              {groups.map((group) => (
                <section key={group.key} className="flex flex-col gap-1">
                  <div className="flex items-center gap-3 px-2">
                    <p className="text-body-sm font-semibold text-muted-foreground">
                      {group.label}
                    </p>
                  </div>
                  {group.items.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onMarkRead={(id) => markRead.mutate(id)}
                    />
                  ))}
                </section>
              ))}
            </div>
          )}
          {notifications.hasNextPage && (
            <div className="flex justify-center py-6">
              <Button
                variant="outline"
                onClick={() => void notifications.fetchNextPage()}
                disabled={notifications.isFetchingNextPage}
              >
                {notifications.isFetchingNextPage && <Spinner size="sm" />}
                Charger la suite
              </Button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant={active ? "default" : "outline"}
      size="sm"
      aria-pressed={active}
      onClick={onClick}
      className="h-8 shrink-0 rounded-full px-3.5 text-body-md font-normal"
    >
      {children}
    </Button>
  );
}
