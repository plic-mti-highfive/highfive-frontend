import { useNavigate } from "react-router-dom";

import { Button, EmptyState, ErrorState, Section, Spinner } from "@shared/ui";
import type { ProjectSummary } from "@/domain";
import { ProjectCard } from "@shared/components/projects";
import { useDocumentTitle } from "@shared/lib/useDocumentTitle";
import { useCurrentUser } from "@features/auth/hooks/useCurrentUser";
import { useDiscoverFeed } from "@/api/queries/search";
import {
  DiscoverSectionBlock,
  SeeAllLink,
} from "../components/DiscoverSectionBlock";
import { SECTION_LABELS } from "../lib/sectionLabels";
import { discoverSeeAllHref } from "../lib/searchHref";
import { CreateProjectCta } from "../components/CreateProjectCta";
import { FeedSkeleton } from "../components/FeedSkeleton";
import type { DiscoverSection, DiscoverSectionId } from "@/domain";

/**
 * Ordre d'affichage volontairement distinct de l'ordre serveur (V2, retour
 * util. "donner du rythme") : "Pour toi" juste après le projet du moment,
 * `near_your_projects` masquée (redondante avec "Pour toi" côté Découvrir).
 */
const SECTION_DISPLAY_ORDER: DiscoverSectionId[] = [
  "for_you",
  "trending_highfives",
  "needs_help",
  "starting",
];

function orderedSections(sections: DiscoverSection[]): DiscoverSection[] {
  return SECTION_DISPLAY_ORDER.map((id) =>
    sections.find((section) => section.id === id),
  ).filter((section): section is DiscoverSection => Boolean(section));
}

/**
 * Tête de Découvrir (refonte) : le projet du moment en grand, « Pour toi » en
 * grille 2x2 à côté. Sans projet du moment, « Pour toi » reste une section
 * ordinaire (rendue par la boucle des sections).
 */
function LeadBlock({
  moment,
  sections,
}: {
  moment?: ProjectSummary;
  sections: DiscoverSection[];
}) {
  if (!moment) return null;
  const forYou = sections.find((section) => section.id === "for_you");
  const side = forYou?.items.slice(0, 4) ?? [];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_1fr]">
      <Section title="À la une" titleSize="lg">
        <ProjectCard project={moment} variant="hero" />
      </Section>
      {forYou && side.length > 0 && (
        <Section
          title={SECTION_LABELS.for_you}
          titleSize="lg"
          actions={<SeeAllLink to={discoverSeeAllHref(forYou.seeAll)} />}
        >
          <div className="grid grid-cols-2 gap-x-5 gap-y-6">
            {side.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

/**
 * Découvrir (doc 12 E-01, V2 retour utilisateur "Découvrir connecté trop
 * pauvre") : public ET connecté, contenu différent, plusieurs sections
 * distinctes et non vides plutôt qu'un unique "Pour toi" clairsemé
 * (voir `DiscoverSectionBlock`, `docs/v2/API-ROUTES.md`). "Le projet du
 * moment" hors sections. La barre de thèmes ne filtre plus cette page
 * (V2 item 3) : elle navigue vers `/recherche`.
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

  const isFirstLoad = feed.isLoading;
  const showEmpty =
    !isFirstLoad &&
    !feed.isError &&
    !feed.data?.moment &&
    (feed.data?.sections.length ?? 0) === 0;

  return (
    <>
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
            <LeadBlock
              moment={feed.data?.moment ?? undefined}
              sections={orderedSections(feed.data?.sections ?? [])}
            />

            {orderedSections(feed.data?.sections ?? [])
              .filter(
                (section) => !(feed.data?.moment && section.id === "for_you"),
              )
              .map((section) => (
                <DiscoverSectionBlock key={section.id} section={section} />
              ))}

            <CreateProjectCta />
          </div>
        )}
      </main>
    </>
  );
}
