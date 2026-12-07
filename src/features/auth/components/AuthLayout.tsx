import { NavLink, useLocation } from "react-router-dom";
import { Logo } from "@/app/layouts/Logo";
import { cn } from "@shared/lib/cn";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  imageUrl?: string;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

const AUTH_TABS = [
  { label: "Se connecter", href: "/connexion" },
  { label: "Créer un compte", href: "/inscription" },
];

export function AuthLayout({
  title,
  description,
  children,
  imageUrl = "https://images.unsplash.com/photo-1552664730-d307ca884978",
  onSubmit,
}: AuthLayoutProps) {
  // R-NAV6 : la destination (`?suite=`) suit d'un onglet a l'autre.
  const { search } = useLocation();
  useDocumentTitle(title);

  return (
    <div className="flex min-h-screen gap-4 bg-background p-4">
      {/* Gauche : formulaire */}
      <div className="flex w-full flex-col px-4 py-4 sm:px-8 md:w-1/2">
        <Logo className="justify-self-start self-start text-3xl" />

        {/* Formulaire centré verticalement */}
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <h1 className="mb-2 text-display-lg font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="text-body-lg text-muted-foreground">{description}</p>
          </div>

          <nav
            aria-label="Connexion ou inscription"
            className="mb-8 flex gap-1 rounded-lg bg-muted p-1"
          >
            {AUTH_TABS.map(({ label, href }) => (
              <NavLink
                key={href}
                to={{ pathname: href, search }}
                className={({ isActive }) =>
                  cn(
                    "flex-1 rounded-md px-3 py-1.5 text-center text-body-md font-medium transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    isActive
                      ? "bg-card text-foreground shadow-rest"
                      : "text-muted-foreground hover:text-foreground",
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <form onSubmit={onSubmit} noValidate className="space-y-5">
            {children}
          </form>
        </div>
      </div>

      {/* Droite : image */}
      <div className="relative hidden w-1/2 overflow-hidden rounded-2xl bg-muted md:block">
        <img
          src={imageUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    </div>
  );
}
