import { useState } from "react";
import { Bell, LogOut, MessageSquare, Search, Shield } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Menu } from "@base-ui/react/menu";

import { useAuth } from "@shared/contexts";
import { Avatar, Button, IconButton } from "@shared/ui";
import { cn } from "@shared/lib/cn";
// Import direct (pas via le barrel @features/search) : le barrel reexporte
// aussi SearchPage, ce qui annulait son lazy loading dans le routeur
// (avertissement rollup INEFFECTIVE_DYNAMIC_IMPORT).
import { SearchBar } from "@features/search/components/SearchBar";
import { useUnreadNotificationsCount } from "@/api/queries/notifications";
import { useConversations } from "@/api/queries/conversations";
import {
  preloadCreateProject,
  preloadMessages,
  preloadNotifications,
  preloadUserProfile,
} from "../preload";
import { Logo } from "./Logo";
import { ThemeSwitcher } from "./SiteFooter";

const popupCls =
  "z-dropdown w-72 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1.5 shadow-overlay transition-[transform,opacity] data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0";
const itemCls =
  "flex w-full cursor-pointer select-none items-center gap-3 rounded-lg px-3 py-2 text-body-md text-foreground outline-none transition-colors hover:bg-muted";
const separatorCls = "my-1.5 border-t border-border";
const countCls =
  "flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-label text-brand-foreground tabular-nums";

/**
 * Compteur de messages non lus pour le menu du compte : derive de
 * `useConversations` (deja utilise par la messagerie, `unreadCount` par
 * conversation), pas d'un hook dedie qui n'existe pas encore — reste dans
 * le perimetre "en-tete" plutot que de toucher `src/api/queries/**`.
 */
function useUnreadMessagesCount(): number {
  const { data } = useConversations();
  return (data ?? []).reduce((sum, c) => sum + c.unreadCount, 0);
}

/**
 * Menu du compte (doc 06 §3.4) : en-tete nom + @pseudo (lien profil, evite
 * la redondance "Mon profil"/"Mes projets" qui menaient toutes deux a
 * `/u/:pseudo`), Messages et Notifications (compteurs non lus), puis
 * Administration si admin. Refonte : plus de cloche dans l'en-tete, un point
 * rose sur l'avatar signale le non-lu. Pas de "Reglages" (aucune page).
 */
function AccountMenu({
  username,
  displayName,
  avatar,
  isAdmin,
  isLoggingOut,
  onLogout,
}: {
  username: string;
  displayName?: string;
  avatar: string;
  isAdmin: boolean;
  isLoggingOut: boolean;
  onLogout: () => void;
}) {
  const navigate = useNavigate();
  const unreadMessages = useUnreadMessagesCount();
  const unreadNotifications = useUnreadNotificationsCount();
  const hasUnread = unreadMessages + unreadNotifications > 0;

  return (
    <Menu.Root>
      <Menu.Trigger
        className="relative flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label={hasUnread ? "Mon compte, non lus" : "Mon compte"}
      >
        <Avatar name={displayName ?? username} src={avatar} size="md" />
        {hasUnread && (
          <span
            aria-hidden
            className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-background bg-brand"
          />
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          side="bottom"
          align="end"
          sideOffset={8}
          className="z-dropdown"
        >
          <Menu.Popup className={popupCls}>
            <Menu.Item
              render={<Link to={`/u/${username}`} />}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 outline-none transition-colors hover:bg-muted"
              onMouseEnter={() => void preloadUserProfile()}
              onFocus={() => void preloadUserProfile()}
            >
              <Avatar name={displayName ?? username} src={avatar} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-body-md font-semibold text-foreground">
                  {displayName ?? username}
                </p>
                <p className="truncate text-body-sm text-muted-foreground">
                  @{username}
                </p>
              </div>
            </Menu.Item>

            <div className={separatorCls} />

            <Menu.Item
              render={<Link to="/messages" />}
              className={itemCls}
              onMouseEnter={() => void preloadMessages()}
              onFocus={() => void preloadMessages()}
            >
              <MessageSquare
                size={18}
                className="shrink-0 text-muted-foreground"
              />
              <span className="flex-1">Messages</span>
              {unreadMessages > 0 && (
                <span
                  className={countCls}
                  aria-label={`${unreadMessages} message${unreadMessages > 1 ? "s" : ""} non lu${unreadMessages > 1 ? "s" : ""}`}
                >
                  {unreadMessages}
                </span>
              )}
            </Menu.Item>

            <Menu.Item
              render={<Link to="/notifications" />}
              className={itemCls}
              onMouseEnter={() => void preloadNotifications()}
              onFocus={() => void preloadNotifications()}
            >
              <Bell size={18} className="shrink-0 text-muted-foreground" />
              <span className="flex-1">Notifications</span>
              {unreadNotifications > 0 && (
                <span
                  className={countCls}
                  aria-label={`${unreadNotifications} notification${unreadNotifications > 1 ? "s" : ""} non lue${unreadNotifications > 1 ? "s" : ""}`}
                >
                  {unreadNotifications}
                </span>
              )}
            </Menu.Item>

            {isAdmin && (
              <>
                <div className={separatorCls} />
                <Menu.Item
                  className={itemCls}
                  onClick={() => navigate("/admin")}
                >
                  <Shield
                    size={18}
                    className="shrink-0 text-muted-foreground"
                  />
                  Administration
                </Menu.Item>
              </>
            )}

            <div className={separatorCls} />

            <Menu.Item
              closeOnClick={false}
              onClick={onLogout}
              render={
                <Button
                  // Menu.Item gere deja son propre role="menuitem" et son
                  // clavier (Entree/Espace, navigation flechee) : un <button>
                  // natif imbrique double ce comportement (avertissement
                  // base-ui). `render={<span/>}` fait rendre un hote non
                  // natif par la primitive (nativeButton se deduit a `false`
                  // des que `render` est fourni, voir button.tsx), sur lequel
                  // Menu.Item fusionne ses propres attributs/gestionnaires.
                  render={<span />}
                  variant="ghost"
                  loading={isLoggingOut}
                  className="w-full justify-start gap-3 rounded-lg px-3 py-2 text-body-md font-normal text-foreground hover:bg-muted"
                >
                  <LogOut size={18} className="shrink-0" />
                  Se déconnecter
                </Button>
              }
            />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/**
 * En-tete de la coquille site (refonte) : 72px, collant, fond creme. Logo a
 * gauche, recherche centree, puis theme, "Lancer un projet" et Connexion ou
 * l'avatar. Identique sur toutes les pages (la rangee de themes, quand elle
 * existe, est rendue par la page).
 */
export function SiteHeader() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  function handleLogout() {
    setIsLoggingOut(true);
    logout()
      .then(() => navigate("/"))
      .finally(() => setIsLoggingOut(false));
  }

  const signedIn = !isLoading && isAuthenticated && user;

  return (
    <header className="sticky top-0 z-[21] w-full bg-background">
      <div className="mx-auto grid h-18 max-w-content grid-cols-[minmax(0,1fr)_auto] items-center gap-6 px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,35rem)_minmax(0,1fr)]">
        <Logo className="justify-self-start text-3xl" />

        <div className="hidden md:block">
          <SearchBar navigate={navigate} />
        </div>

        <div className="flex items-center justify-end gap-2">
          <IconButton
            aria-label="Rechercher"
            size="lg"
            className="md:hidden"
            onClick={() => navigate("/recherche")}
          >
            <Search size={22} />
          </IconButton>
          <ThemeSwitcher />
          <Button
            variant="outline"
            size="lg"
            className={cn(
              "hidden px-4 sm:inline-flex",
              isLoading && "invisible",
            )}
            onClick={() =>
              navigate(signedIn ? "/projets/nouveau" : "/connexion")
            }
            onMouseEnter={() => void preloadCreateProject()}
            onFocus={() => void preloadCreateProject()}
          >
            Lancer un projet
          </Button>
          {isLoading ? null : signedIn ? (
            <AccountMenu
              username={user.username}
              displayName={user.displayName}
              avatar={user.avatar}
              isAdmin={user.platformRole === "admin"}
              isLoggingOut={isLoggingOut}
              onLogout={handleLogout}
            />
          ) : (
            <Button
              variant="ghost"
              size="lg"
              onClick={() => navigate("/connexion")}
            >
              Connexion
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
