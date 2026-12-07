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
  cardVariants,
} from "@shared/ui";
import { cn } from "@shared/lib/cn";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { NotificationItem } from "../components/NotificationItem";
import {
  categoryLabel,
  groupNotificationsByDate,
  notificationCategory,
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
} from "../lib/notificationGroups";

export function NotificationsPage() {
  useDocumentTitle("Notifications");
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

  const countOf = (c: NotificationCategory) =>
    allItems.filter((n) => notificationCategory(n.type) === c).length;
  // Seules les familles reellement presentes meritent un filtre.
  const filters: {
    key: NotificationCategory | "all";
    label: string;
    count: number;
  }[] =
    allItems.length > 0
      ? [
          { key: "all", label: "Tout", count: allItems.length },
          ...NOTIFICATION_CATEGORIES.filter((c) => countOf(c) > 0).map((c) => ({
            key: c,
            label: categoryLabel(c),
            count: countOf(c),
          })),
        ]
      : [];

  return (
    <main className="bg-background">
      <div className="mx-auto grid max-w-5xl gap-x-10 px-4 pt-10 pb-16 sm:px-8 md:grid-cols-[13rem_minmax(0,1fr)]">
        {filters.length > 0 && (
          <nav
            aria-label="Filtrer les notifications"
            className="sticky top-24 hidden flex-col gap-0.5 self-start md:flex"
          >
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={category === f.key}
                onClick={() => setCategory(f.key)}
                className={cn(
                  "flex h-9 cursor-pointer items-center justify-between gap-2 rounded-md px-3 text-left text-body-md transition-colors duration-fast outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  category === f.key
                    ? "bg-card font-semibold text-foreground ring-1 ring-border"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {f.label}
                <span className="text-body-sm font-normal text-muted-foreground">
                  {f.count}
                </span>
              </button>
            ))}
          </nav>
        )}
        <div className="min-w-0 md:col-start-2">
          <PageHeader
            title="Notifications"
            description={
              unreadCount > 0
                ? `${unreadCount} non lue${unreadCount > 1 ? "s" : ""}`
                : undefined
            }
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

          {filters.length > 0 && (
            <div className="mt-4 -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
              {filters.map((f) => (
                <FilterPill
                  key={f.key}
                  active={category === f.key}
                  onClick={() => setCategory(f.key)}
                >
                  {f.label}
                  <span className="ml-1.5 opacity-70">{f.count}</span>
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
                  <section key={group.key} className="flex flex-col gap-2">
                    <h2 className="text-body-sm font-semibold text-muted-foreground">
                      {group.label}
                    </h2>
                    <ul
                      className={cn(
                        cardVariants(),
                        "divide-y divide-border overflow-hidden shadow-media",
                      )}
                    >
                      {group.items.map((notification) => (
                        <li key={notification.id}>
                          <NotificationItem
                            notification={notification}
                            onMarkRead={(id) => markRead.mutate(id)}
                          />
                        </li>
                      ))}
                    </ul>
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
