import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { cn } from "@shared/lib/cn";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useTrendingTags } from "@/api/queries/search";
import { getTagById, type Tag } from "@/domain";

function useScrollDirection() {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      if (y < 10) {
        setHidden(false);
      } else if (y > lastY.current + 4) {
        setHidden(true);
      } else if (y < lastY.current - 4) {
        setHidden(false);
      }
      lastY.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return hidden;
}

const linkBase =
  "shrink-0 whitespace-nowrap rounded-sm px-1 text-body-lg font-medium transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

/** Tient sans defilement horizontal (V2, retour utilisateur "sous-barre de tags"). */
const DESKTOP_LIMIT = 8;
const MOBILE_LIMIT = 4;

/**
 * Sous-barre de themes (doc 12 E-01, V2 item 3) : ne filtre plus Decouvrir
 * sur place — un clic navigue vers `/recherche?type=projets&tags=<id>`. Pas
 * d'etat "actif" (il n'y a plus de filtre ici). Themes affiches : les
 * interets de la personne connectee en priorite, completes par les themes
 * tendance (`GET /feed/tags-trending`, deja limite a 5 cote serveur) ;
 * repli sur la tendance seule pour un visiteur. Capage cote front
 * (`hidden sm:inline-flex` au-dela de `MOBILE_LIMIT`) plutot qu'une
 * detection JS de la largeur d'ecran.
 */
export function TagFilterBar() {
  const hidden = useScrollDirection();
  const { user } = useCurrentUser();
  const trendingQuery = useTrendingTags();

  const interestTags = (user?.interests ?? [])
    .map((id) => getTagById(id))
    .filter((t): t is Tag => Boolean(t));
  const trendingTags = (trendingQuery.data ?? []).map((row) => row.tag);

  const seen = new Set<string>();
  const tags: Tag[] = [];
  for (const tag of [...interestTags, ...trendingTags]) {
    if (seen.has(tag.id) || tags.length >= DESKTOP_LIMIT) continue;
    seen.add(tag.id);
    tags.push(tag);
  }

  return (
    <nav
      aria-label="Parcourir les thèmes"
      className={cn(
        "sticky top-18 z-sticky border-b border-border bg-background",
        "transition-transform duration-300 ease-in-out",
        hidden && "-translate-y-full",
      )}
    >
      {/* `safe` : trop larges pour l'ecran, les themes partent du bord gauche
          et defilent, au lieu de deborder des deux cotes hors d'atteinte. */}
      <div className="mx-auto flex h-12 max-w-content items-center justify-center-safe gap-4 overflow-x-auto px-4 [scrollbar-width:none] sm:gap-6 sm:px-8 [&::-webkit-scrollbar]:hidden">
        {tags.map((tag, index) => (
          <Link
            key={tag.id}
            to={`/recherche?type=projets&tags=${encodeURIComponent(tag.id)}`}
            className={cn(
              linkBase,
              "text-foreground hover:text-muted-foreground",
              index >= MOBILE_LIMIT && "hidden sm:inline-flex",
            )}
          >
            {tag.label}
          </Link>
        ))}
        <span aria-hidden className="h-5 w-px shrink-0 bg-border" />
        <Link
          to="/recherche?type=projets"
          className={cn(
            linkBase,
            "text-muted-foreground hover:text-foreground",
          )}
        >
          Tous les thèmes
        </Link>
      </div>
    </nav>
  );
}
