import { Link } from "react-router-dom";
import { Logo } from "@/app/layouts/Logo";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footerText: string;
  footerLink: { text: string; href: string };
  imageUrl?: string;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function AuthLayout({
  title,
  description,
  children,
  footerText,
  footerLink,
  imageUrl = "https://images.unsplash.com/photo-1552664730-d307ca884978",
  onSubmit,
}: AuthLayoutProps) {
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

          <form onSubmit={onSubmit} noValidate className="space-y-5">
            {children}
          </form>

          <p className="mt-8 text-body-md text-muted-foreground">
            {footerText}{" "}
            <Link
              to={footerLink.href}
              className="font-semibold text-foreground underline-offset-4 hover:underline"
            >
              {footerLink.text}
            </Link>
          </p>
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
