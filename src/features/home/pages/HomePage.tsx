import { useNavigate } from "react-router-dom";

import { Button, EmptyState, ErrorState, Spinner } from "@shared/ui";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useDiscoverFeed } from "@/api/queries/search";
import { FeaturedMosaic } from "../components/FeaturedMosaic";
import { MOSAIC_MAX } from "../lib/mosaic";
import { ExploreTabs } from "../components/ExploreTabs";
import { SeeAllLink } from "../components/SeeAllLink";
import { discoverSeeAllHref } from "../lib/searchHref";
import { CreateProjectCta } from "../components/CreateProjectCta";
import { FeedSkeleton } from "../components/FeedSkeleton";

/**
 * Découvrir (doc 12 E-01), refonte « deux blocs » : le projet du moment et
 * « Pour toi » en mosaïque, puis les autres sections du fil regroupées sous
 * des onglets, au lieu d'une pile de sections de même forme qui alourdissait
 * la page. `near_your_projects` reste masquée (redondante avec « Pour toi »).
 * La barre de thèmes ne filtre pas cette page (V2 item 3) : elle navigue
 * vers `/recherche`.
 */
export default function HomePage() {
  useDocumentTitle("Découvrir");
  const navigate = useNavigate();
  const { isLoading: authLoading } = useCurrentUser();
  const feed = useDiscoverFeed();

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const moment = feed.data?.moment ?? undefined;
  const sections = feed.data?.sections ?? [];
  const forYou = sections.find((section) => section.id === "for_you");
  // Visiteur (pas de « Pour toi ») : les plus aimés entourent la une.
  const companions =
    forYou?.items ??
    sections.find((section) => section.id === "trending_highfives")?.items ??
    [];
  const mosaic = (moment ? [moment] : [])
    .concat(companions)
    .slice(0, MOSAIC_MAX);
  const shownIds = new Set(mosaic.map((project) => project.id));

  const isFirstLoad = feed.isLoading;
  const showEmpty =
    !isFirstLoad && !feed.isError && !moment && sections.length === 0;

  return (
    <main className="mx-auto max-w-content px-8 pt-8 pb-4">
      {isFirstLoad ? (
        <FeedSkeleton />
      ) : feed.isError ? (
        <ErrorState
          message="Impossible de charger le fil pour l'instant."
          onRetry={() => feed.refetch()}
        />
      ) : showEmpty ? (
        <EmptyState
          title="Il n'y a encore rien ici. Tu peux être le premier."
          action={
            <Button onClick={() => navigate("/projets/nouveau")}>
              Créer un projet
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-14">
          <FeaturedMosaic
            moment={moment}
            companions={companions}
            personalized={Boolean(forYou)}
            actions={
              forYou && <SeeAllLink to={discoverSeeAllHref(forYou.seeAll)} />
            }
          />
          <ExploreTabs sections={sections} shownIds={shownIds} />
          <CreateProjectCta />
        </div>
      )}
    </main>
  );
}
