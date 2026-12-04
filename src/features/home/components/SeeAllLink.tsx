import { Link } from "react-router-dom";

/** Lien « Tout voir » commun aux blocs de Découvrir. */
export function SeeAllLink({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="shrink-0 rounded-full border border-input px-3.5 py-1.5 text-body-sm font-semibold text-foreground outline-none transition-colors duration-fast hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      Tout voir
    </Link>
  );
}
